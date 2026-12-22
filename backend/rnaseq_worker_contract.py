"""Safe mapping from verified private FASTQ uploads to worker-local inputs.

This module deliberately contains no process execution or cloud credentials. It
turns the immutable manifest plus owner-authorized, verified upload records into
a strict filename-to-object-key mapping for a future isolated worker.
"""
from __future__ import annotations

import csv
import io
import os
import re
import uuid
from pathlib import Path, PurePosixPath

from rnaseq_storage import download_verified_object, validate_fastq_name

_SHA256_RE = re.compile(r"^[a-f0-9]{64}$")
_OBJECT_KEY_RE = re.compile(
    r"^rnaseq/v1/jobs/(?P<job>[0-9a-f-]{36})/inputs/(?P<upload>[0-9a-f-]{36})\.fastq\.gz$"
)


def required_fastq_names(manifest: dict) -> set[str]:
    if not isinstance(manifest, dict) or not isinstance(manifest.get("samples"), list):
        raise ValueError("A validated RNA-seq sample manifest is required.")
    required: set[str] = set()
    for sample in manifest["samples"]:
        if not isinstance(sample, dict):
            raise ValueError("Invalid sample manifest entry.")
        for field in ("fastq_1", "fastq_2"):
            raw = str(sample.get(field) or "").replace("\\", "/")
            name = PurePosixPath(raw).name
            try:
                name = validate_fastq_name(name)
            except ValueError:
                raise ValueError("Sample sheet FASTQ entries must resolve to safe .fastq.gz filenames.") from None
            if name in required:
                raise ValueError("Each sample must reference two unique FASTQ filenames.")
            required.add(name)
    if not required or len(required) != 2 * len(manifest["samples"]):
        raise ValueError("Each sample must reference two unique FASTQ filenames.")
    return required


def verified_input_map(job_id: str, manifest: dict, uploads: list[dict]) -> dict[str, str]:
    """Return filename -> opaque object key, requiring an exact verified set."""
    try:
        normalized_job_id = str(uuid.UUID(str(job_id)))
    except (ValueError, TypeError, AttributeError):
        raise ValueError("Invalid RNA-seq job identifier.") from None
    required = required_fastq_names(manifest)
    if not isinstance(uploads, list) or len(uploads) != len(required):
        raise ValueError("The complete set of FASTQ uploads is not available.")
    mapping: dict[str, str] = {}
    for item in uploads:
        if not isinstance(item, dict) or item.get("status") != "verified":
            raise ValueError("Every FASTQ upload must be verified before execution.")
        filename = validate_fastq_name(item.get("original_filename"))
        key = str(item.get("object_key") or "")
        match = _OBJECT_KEY_RE.fullmatch(key)
        if not match or match.group("job") != normalized_job_id:
            raise ValueError("Upload object key is not scoped to this job.")
        try:
            uuid.UUID(match.group("upload"))
        except ValueError:
            raise ValueError("Invalid upload object key.") from None
        digest = str(item.get("declared_sha256") or "")
        if not _SHA256_RE.fullmatch(digest):
            raise ValueError("Upload checksum metadata is invalid.")
        size = item.get("declared_size_bytes")
        if isinstance(size, bool) or not isinstance(size, int) or not 1 <= size <= 2 * 1024**3:
            raise ValueError("Upload size metadata is invalid.")
        if filename in mapping:
            raise ValueError("Duplicate FASTQ upload filename.")
        mapping[filename] = key
    if set(mapping) != required:
        raise ValueError("Uploaded FASTQ filenames do not exactly match the sample sheet.")
    return mapping


def worker_local_path(input_dir: str | Path, filename: str) -> Path:
    """Resolve a safe filename beneath the worker's dedicated input directory."""
    safe_name = validate_fastq_name(filename)
    root = Path(input_dir).resolve()
    unresolved = root / safe_name
    if unresolved.is_symlink():
        raise ValueError("Worker FASTQ inputs must not be symbolic links.")
    candidate = unresolved.resolve()
    if candidate.parent != root or candidate.name != safe_name:
        raise ValueError("FASTQ path escapes the isolated worker input directory.")
    return candidate


def build_worker_samplesheet(job_id: str, manifest: dict, uploads: list[dict],
                             input_dir: str | Path) -> str:
    """Render a Nextflow CSV using only downloaded, verified worker-local files."""
    verified_input_map(job_id, manifest, uploads)
    root = Path(input_dir).resolve()
    rows = []
    for sample in manifest["samples"]:
        sample_id = str(sample.get("sample") or "")
        if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,79}", sample_id):
            raise ValueError("Invalid sample identifier in worker manifest.")
        row = {"sample": sample_id, "condition": str(sample.get("condition") or "")}
        for field in ("fastq_1", "fastq_2"):
            original = str(sample.get(field) or "").replace("\\", "/")
            filename = PurePosixPath(original).name
            path = worker_local_path(root, filename)
            if not path.is_file():
                raise ValueError("A verified FASTQ input is not present in the worker workspace.")
            row[field] = str(path)
        rows.append(row)
    buffer = io.StringIO(newline="")
    writer = csv.DictWriter(buffer, fieldnames=("sample", "fastq_1", "fastq_2", "condition"))
    writer.writeheader()
    writer.writerows(rows)
    return buffer.getvalue()



def stage_verified_inputs(storage_config, job_id: str, manifest: dict,
                          uploads: list[dict], workspace: str | Path,
                          control_check=None) -> dict:
    """Download the exact verified FASTQ set and create a private local sample sheet.

    The caller must provide a newly-created per-attempt workspace. This function
    stages inputs only; it does not launch Nextflow or alter job state.
    """
    root = Path(workspace)
    if root.is_symlink() or not root.is_dir():
        raise ValueError("A fresh, existing worker attempt directory is required.")
    root = root.resolve()
    input_dir = root / "inputs"
    if input_dir.exists() or input_dir.is_symlink():
        raise ValueError("Worker input directory already exists.")
    input_dir.mkdir(mode=0o700)
    staged = []
    sample_sheet = root / "samplesheet.csv"
    try:
        mapping = verified_input_map(job_id, manifest, uploads)
        records = {row["original_filename"]: row for row in uploads}
        for filename in sorted(mapping):
            record = records[filename]
            destination = worker_local_path(input_dir, filename)
            download_args = {
                "object_key": mapping[filename],
                "destination": destination,
                "expected_size": record["declared_size_bytes"],
                "expected_sha256": record["declared_sha256"],
            }
            if control_check is not None:
                download_args["control_check"] = control_check
            result = download_verified_object(storage_config, **download_args)
            staged.append(destination)
            if result.get("path") != str(destination):
                raise ValueError("Storage adapter returned an unexpected staged path.")
        rendered = build_worker_samplesheet(job_id, manifest, uploads, input_dir)
        flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL
        fd = os.open(str(sample_sheet), flags, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8", newline="") as handle:
            handle.write(rendered)
            handle.flush()
            os.fsync(handle.fileno())
        return {
            "input_dir": str(input_dir),
            "samplesheet_path": str(sample_sheet),
            "files": [
                {"filename": name, "path": str(input_dir / name),
                 "size_bytes": records[name]["declared_size_bytes"],
                 "sha256": records[name]["declared_sha256"]}
                for name in sorted(mapping)
            ],
            "input_bytes": sum(records[name]["declared_size_bytes"] for name in mapping),
        }
    except Exception:
        for path in staged:
            path.unlink(missing_ok=True)
        sample_sheet.unlink(missing_ok=True)
        try:
            input_dir.rmdir()
        except OSError:
            pass
        raise
