"""Concrete runtime adapters for the dedicated RNA-seq worker host.

This module is intentionally not imported by the public FastAPI service. Run it
only on a separately provisioned Linux VM with Apptainer, systemd, pinned
Nextflow, a read-only reference bundle and private S3-compatible storage.
"""
from __future__ import annotations

import base64
import hashlib
import json
import mimetypes
import os
import re
import subprocess
import time
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from rnaseq_storage import StorageConfig, _client


class SandboxTerminationError(RuntimeError):
    preserve_workspace = True


class OutputPublicationInterrupted(RuntimeError):
    def __init__(self, control_reason: str):
        super().__init__("output_publish_interrupted")
        self.control_reason = control_reason


class _OutputTransferCallback:
    def __init__(self, control_check):
        self.control_check = control_check
        self.last_check = 0.0
        self.reason = None

    def __call__(self, _bytes_amount: int = 0):
        now = time.monotonic()
        if now - self.last_check >= 5:
            self.reason = self.control_check()
            self.last_check = now
        if self.reason:
            raise OutputPublicationInterrupted(self.reason)


@dataclass(frozen=True)
class ReferenceBundle:
    root: Path
    transcriptome_index: Path
    tx2gene: Path
    bundle_sha256: str

    @classmethod
    def from_env(cls, environ: dict[str, str] | None = None) -> "ReferenceBundle":
        env = environ if environ is not None else os.environ
        raw_root = env.get("RNASEQ_REFERENCE_ROOT", "").strip()
        raw_index = env.get("RNASEQ_TRANSCRIPTOME_INDEX", "").strip()
        raw_tx2gene = env.get("RNASEQ_TX2GENE", "").strip()
        if not raw_root or not raw_index or not raw_tx2gene:
            raise RuntimeError("A pre-installed, versioned RNA-seq reference bundle is required.")
        root = Path(raw_root)
        if root.is_symlink() or not root.is_dir():
            raise RuntimeError("RNA-seq reference root must be a pre-created directory, not a symlink.")
        root = root.resolve(strict=True)
        if not re.fullmatch(r"[A-Za-z0-9_./-]+", str(root)):
            raise RuntimeError("Reference paths must use a safe absolute path without whitespace or shell metacharacters.")

        def inside(value: str, expected_dir: bool) -> Path:
            candidate = Path(value)
            if not candidate.is_absolute():
                candidate = root / candidate
            if candidate.is_symlink():
                raise RuntimeError("Reference paths cannot be symlinks.")
            resolved = candidate.resolve(strict=True)
            if not re.fullmatch(r"[A-Za-z0-9_./-]+", str(resolved)):
                raise RuntimeError("Reference paths must use safe characters only.")
            try:
                resolved.relative_to(root)
            except ValueError:
                raise RuntimeError("Reference path escapes the configured reference root.") from None
            if expected_dir and not resolved.is_dir():
                raise RuntimeError("Salmon transcriptome index must be a directory.")
            if not expected_dir and not resolved.is_file():
                raise RuntimeError("tx2gene mapping must be a regular file.")
            return resolved

        index = inside(raw_index, True)
        mapping = inside(raw_tx2gene, False)
        digest = hashlib.sha256()
        index_entries = list(index.rglob("*"))
        if any(path.is_symlink() for path in index_entries):
            raise RuntimeError("Reference bundle cannot contain symlinks.")
        files = sorted(p for p in index_entries if p.is_file()) + [mapping]
        if not files or len(files) > 100_000:
            raise RuntimeError("Reference bundle file count is outside the supported range.")
        total = 0
        for path in files:
            if path.is_symlink():
                raise RuntimeError("Reference bundle cannot contain symlinks.")
            rel = path.relative_to(root).as_posix()
            digest.update(rel.encode("utf-8") + b"\0")
            with path.open("rb") as handle:
                while True:
                    chunk = handle.read(1024 * 1024)
                    if not chunk:
                        break
                    total += len(chunk)
                    if total > 200 * 1024**3:
                        raise RuntimeError("Reference bundle exceeds the 200 GiB safety ceiling.")
                    digest.update(chunk)
        return cls(root=root, transcriptome_index=index, tx2gene=mapping,
                   bundle_sha256=digest.hexdigest())


@dataclass(frozen=True)
class ContainerBundle:
    root: Path
    bundle_sha256: str
    image_digests: dict[str, str]

    REQUIRED_IMAGES = {
        "fastqc.sif", "fastp.sif", "salmon.sif", "bioconductor.sif", "multiqc.sif",
    }

    @classmethod
    def from_env(cls, environ: dict[str, str] | None = None) -> "ContainerBundle":
        env = environ if environ is not None else os.environ
        raw_root = env.get("RNASEQ_CONTAINER_ROOT", "/opt/bioaiflow/containers").strip()
        root = Path(raw_root)
        if root.is_symlink() or not root.is_dir():
            raise RuntimeError("A pre-provisioned immutable RNA-seq SIF container directory is required.")
        root = root.resolve(strict=True)
        if not re.fullmatch(r"[A-Za-z0-9_./-]+", str(root)):
            raise RuntimeError("Container bundle path must use safe absolute characters.")
        lockfile = root / "containers.lock.sha256"
        if lockfile.is_symlink() or not lockfile.is_file():
            raise RuntimeError("The RNA-seq container checksum lockfile is missing.")
        entries: dict[str, str] = {}
        for line in lockfile.read_text(encoding="utf-8").splitlines():
            match = re.fullmatch(r"([a-f0-9]{64})  ([A-Za-z0-9._-]+\\.sif)", line.strip())
            if not match or match.group(2) in entries:
                raise RuntimeError("The RNA-seq container checksum lockfile is malformed.")
            entries[match.group(2)] = match.group(1)
        if set(entries) != cls.REQUIRED_IMAGES:
            raise RuntimeError("The RNA-seq container lockfile must list exactly the five approved SIF images.")
        bundle = hashlib.sha256()
        bundle.update(lockfile.read_bytes())
        for name in sorted(cls.REQUIRED_IMAGES):
            image = root / name
            if image.is_symlink() or not image.is_file():
                raise RuntimeError(f"Required SIF image is missing or unsafe: {name}")
            digest = hashlib.sha256()
            with image.open("rb") as handle:
                for chunk in iter(lambda: handle.read(1024 * 1024), b""):
                    digest.update(chunk)
            actual = digest.hexdigest()
            if actual != entries[name]:
                raise RuntimeError(f"RNA-seq SIF checksum mismatch: {name}")
            bundle.update(name.encode("utf-8") + b"\\0" + bytes.fromhex(actual))
        return cls(root=root, bundle_sha256=bundle.hexdigest(), image_digests=entries)


class ApptainerNextflowRunner:
    """Run the repository-pinned workflow under a dedicated systemd cgroup.

    User input is data only. The runner never accepts a shell command, image,
    profile, pipeline path or arbitrary Nextflow parameter from the client.
    """

    def __init__(self, references: ReferenceBundle, containers: ContainerBundle, *,
                 nextflow_bin: str = "nextflow", systemd_run_bin: str = "systemd-run",
                 systemctl_bin: str = "systemctl", poll_seconds: float = 5.0):
        self.references = references
        self.containers = containers
        self.nextflow_bin = nextflow_bin
        self.systemd_run_bin = systemd_run_bin
        self.systemctl_bin = systemctl_bin
        self.poll_seconds = max(1.0, min(float(poll_seconds), 15.0))

    def _stop_unit(self, unit: str, process: subprocess.Popen) -> None:
        """Stop the complete systemd service; never mistake killing the client for stopping tasks."""
        try:
            stopped = subprocess.run(
                [self.systemctl_bin, "--user", "stop", unit], check=False,
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20,
            )
        except (OSError, subprocess.TimeoutExpired) as exc:
            raise SandboxTerminationError("Could not contact the worker service manager.") from exc
        if stopped.returncode != 0:
            raise SandboxTerminationError("The transient worker service did not stop cleanly.")
        try:
            process.wait(timeout=15)
        except subprocess.TimeoutExpired:
            try:
                killed = subprocess.run(
                    [self.systemctl_bin, "--user", "kill", "--kill-who=all",
                     "--signal=KILL", unit], check=False,
                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20,
                )
            except (OSError, subprocess.TimeoutExpired) as exc:
                raise SandboxTerminationError("Could not terminate the complete worker service.") from exc
            if killed.returncode != 0:
                raise SandboxTerminationError("The worker service refused forced termination.")
            try:
                process.wait(timeout=15)
            except subprocess.TimeoutExpired as exc:
                raise SandboxTerminationError("Worker service termination could not be confirmed.") from exc

    def run(self, spec: Any, control_check) -> dict:
        workspace = Path(spec.workspace).resolve(strict=True)
        pipeline = Path(spec.pipeline_dir).resolve(strict=True)
        samplesheet = Path(spec.samplesheet_path).resolve(strict=True)
        output = Path(spec.output_dir).resolve(strict=True)
        if (pipeline.is_symlink() or not (pipeline / "main.nf").is_file()
                or not re.fullmatch(r"[A-Za-z0-9_./-]+", str(workspace))
                or not re.fullmatch(r"[A-Za-z0-9_./-]+", str(pipeline))):
            raise RuntimeError("pinned_pipeline_unavailable")
        if samplesheet.parent != workspace or output.parent != workspace:
            raise RuntimeError("worker_workspace_layout_invalid")
        if self.references.root.is_symlink():
            raise RuntimeError("reference_bundle_unavailable")

        unit = f"bioaiflow-rnaseq-{uuid.uuid4().hex[:20]}.service"
        command = [
            self.systemd_run_bin, "--user", "--quiet", "--wait", "--pipe", "--collect",
            f"--unit={unit}",
            "--property=BindsTo=bioaiflow-rnaseq-worker.service",
            "--property=After=bioaiflow-rnaseq-worker.service",
            f"--working-directory={workspace}",
            f"--property=MemoryMax={int(spec.max_memory_bytes)}",
            f"--property=CPUQuota={int(spec.max_cpus) * 100}%",
            "--property=TasksMax=4096",
            f"--property=RuntimeMaxSec={int(spec.max_runtime_seconds)}",
            "--property=KillMode=control-group",
            "--property=Type=exec",
            "--property=NoNewPrivileges=yes",
            "--property=ProtectSystem=strict",
            "--property=ProtectHome=read-only",
            "--property=PrivateTmp=yes",
            "--property=IPAddressDeny=any",
            f"--property=ReadWritePaths={workspace}",
            f"--property=ReadOnlyPaths={pipeline} {self.references.root} {self.containers.root}",
            "--",
            self.nextflow_bin, "run", str(pipeline / "main.nf"),
            "-c", str(pipeline / "nextflow.config"),
            "-profile", "apptainer",
            "--input", str(samplesheet),
            "--transcriptome_index", str(self.references.transcriptome_index),
            "--tx2gene", str(self.references.tx2gene),
            "--control", str(spec.control),
            "--treatment", str(spec.treatment),
            "--outdir", str(output),
            "-work-dir", str(workspace / "nextflow-work"),
            "-with-trace", str(workspace / "trace.txt"),
            "-with-report", str(workspace / "report.html"),
            "-with-timeline", str(workspace / "timeline.html"),
        ]
        log_path = workspace / "worker.log"
        env = {
            "PATH": "/usr/local/bin:/usr/bin:/bin",
            "HOME": str(workspace / "home"),
            "TMPDIR": str(workspace / "tmp"),
            "NXF_HOME": str(workspace / ".nextflow"),
            "NXF_APPTAINER_CACHEDIR": str(workspace / "apptainer-cache"),
            "NXF_ANSI_LOG": "false",
            "NXF_DISABLE_CHECK_LATEST": "true",
            "APPTAINER_CACHEDIR": str(workspace / "apptainer-cache"),
            "NXF_OFFLINE": "true",
            "LANG": "C.UTF-8",
        }
        for key in ("HOME", "TMPDIR", "NXF_HOME", "NXF_APPTAINER_CACHEDIR"):
            Path(env[key]).mkdir(mode=0o700, parents=True, exist_ok=True)
        separator = command.index("--")
        for key, value in env.items():
            command.insert(separator, f"--setenv={key}={value}")
            separator += 1
        started = time.monotonic()
        with log_path.open("wb") as log:
            process = subprocess.Popen(
                command, cwd=str(workspace), env=env, stdin=subprocess.DEVNULL,
                stdout=log, stderr=subprocess.STDOUT, start_new_session=True,
                close_fds=True,
            )
            while process.poll() is None:
                reason = control_check()
                if reason in {"cancel", "lease_lost"}:
                    self._stop_unit(unit, process)
                    return {"exit_code": 130, "control_reason": reason,
                            "runtime_seconds": int(time.monotonic() - started)}
                if time.monotonic() - started > int(spec.max_runtime_seconds) + 30:
                    self._stop_unit(unit, process)
                    return {"exit_code": 124, "runtime_seconds": int(time.monotonic() - started)}
                time.sleep(self.poll_seconds)
            code = int(process.returncode or 0)
        return {"exit_code": code, "runtime_seconds": int(time.monotonic() - started),
                "reference_bundle_sha256": self.references.bundle_sha256}


class S3PrivateOutputPublisher:
    """Publish a bounded allowlist of result files under a private job prefix."""

    ALLOWED_SUFFIXES = {
        ".csv", ".tsv", ".txt", ".json", ".html", ".htm", ".pdf", ".png",
        ".svg", ".zip", ".gz", ".sf", ".rds", ".yaml", ".yml", ".md", ".log",
    }

    def __init__(self, storage: StorageConfig, references: ReferenceBundle,
                 containers: ContainerBundle, *, max_files: int = 1000,
                 max_bytes: int = 5 * 1024**3):
        self.storage = storage
        self.references = references
        self.containers = containers
        self.max_files = max(1, min(int(max_files), 5000))
        self.max_bytes = max(1, min(int(max_bytes), 20 * 1024**3))
        self.client = _client(storage)

    @staticmethod
    def _safe_relative(path: Path, root: Path) -> str:
        if path.is_symlink() or not path.is_file():
            raise RuntimeError("output_contains_non_regular_file")
        relative = path.relative_to(root).as_posix()
        if (relative.startswith("/") or ".." in Path(relative).parts
                or len(relative) > 240):
            raise RuntimeError("output_path_invalid")
        return relative

    def publish(self, job: dict, workspace: Path, control_check) -> dict:
        job_id = str(uuid.UUID(str(job["id"])))
        attempt = int(job["attempt_count"])
        if attempt < 1:
            raise RuntimeError("output_attempt_invalid")
        root = (Path(workspace) / "results").resolve(strict=True)
        if root.is_symlink() or not root.is_dir():
            raise RuntimeError("output_directory_invalid")
        prefix = f"rnaseq/v1/jobs/{job_id}/outputs/attempt-{attempt}"
        log_path = Path(workspace) / "worker.log"
        publish_log = log_path.is_file() and log_path.stat().st_size <= 50 * 1024 * 1024
        manifest_files = []
        output_bytes = 0
        transfer_callback = _OutputTransferCallback(control_check)
        paths = []
        for directory, dirnames, filenames in os.walk(root, followlinks=False):
            base = Path(directory)
            if any((base / name).is_symlink() for name in dirnames):
                raise RuntimeError("output_contains_symlink")
            for filename in filenames:
                path = base / filename
                relative = self._safe_relative(path, root)
                if Path(filename).suffix.lower() not in self.ALLOWED_SUFFIXES:
                    continue
                paths.append((path, relative))
        paths.sort(key=lambda item: item[1])
        if not paths or len(paths) + int(publish_log) > self.max_files:
            raise RuntimeError("output_file_count_out_of_range")
        for path, relative in paths:
            try:
                transfer_callback(0)
            except OutputPublicationInterrupted as exc:
                return {"output_bytes": output_bytes, "control_reason": exc.control_reason}
            size = path.stat().st_size
            if size < 0 or output_bytes + size > self.max_bytes:
                raise RuntimeError("output_size_limit_exceeded")
            digest = hashlib.sha256()
            with path.open("rb") as handle:
                while True:
                    chunk = handle.read(1024 * 1024)
                    if not chunk:
                        break
                    digest.update(chunk)
                    try:
                        transfer_callback(0)
                    except OutputPublicationInterrupted as exc:
                        return {"output_bytes": output_bytes, "control_reason": exc.control_reason}
            key = f"{prefix}/{relative}"
            content_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
            try:
                self.client.upload_file(
                    str(path), self.storage.bucket, key,
                    ExtraArgs={"ContentType": content_type, "ServerSideEncryption": "AES256",
                               "Metadata": {"sha256": digest.hexdigest()},
                               "ChecksumAlgorithm": "SHA256"},
                    Callback=transfer_callback,
                )
            except Exception:
                if transfer_callback.reason:
                    return {"output_bytes": output_bytes, "control_reason": transfer_callback.reason}
                raise
            if transfer_callback.reason:
                return {"output_bytes": output_bytes, "control_reason": transfer_callback.reason}
            manifest_files.append({
                "path": relative, "object_key": key, "size_bytes": size,
                "sha256": digest.hexdigest(), "content_type": content_type,
            })
            output_bytes += size

        log_key = f"{prefix}/worker.log"
        published_log_key = None
        if publish_log:
            log_digest = hashlib.sha256()
            with log_path.open("rb") as log_handle:
                for chunk in iter(lambda: log_handle.read(1024 * 1024), b""):
                    log_digest.update(chunk)
                    try:
                        transfer_callback(0)
                    except OutputPublicationInterrupted as exc:
                        return {"output_bytes": output_bytes, "control_reason": exc.control_reason}
            log_digest = log_digest.hexdigest()
            try:
                self.client.upload_file(str(log_path), self.storage.bucket, log_key,
                                        ExtraArgs={"ServerSideEncryption": "AES256",
                                                   "Metadata": {"sha256": log_digest},
                                                   "ChecksumAlgorithm": "SHA256"},
                                        Callback=transfer_callback)
            except Exception:
                if transfer_callback.reason:
                    return {"output_bytes": output_bytes, "control_reason": transfer_callback.reason}
                raise
            if transfer_callback.reason:
                return {"output_bytes": output_bytes, "control_reason": transfer_callback.reason}
            log_size = log_path.stat().st_size
            if output_bytes + log_size > self.max_bytes:
                raise RuntimeError("output_size_limit_exceeded")
            manifest_files.append({"path": "worker.log", "object_key": log_key,
                                   "size_bytes": log_size, "sha256": log_digest,
                                   "content_type": "text/plain"})
            output_bytes += log_size
            published_log_key = log_key

        try:
            transfer_callback(0)
        except OutputPublicationInterrupted as exc:
            return {"output_bytes": output_bytes, "control_reason": exc.control_reason}

        provenance = {
            "schema_version": 1, "job_id": job_id, "attempt": attempt,
            "workflow_revision": str(job["workflow_revision"]),
            "manifest_sha256": str(job["manifest_sha256"]),
            "reference_bundle_sha256": self.references.bundle_sha256,
            "container_bundle_sha256": self.containers.bundle_sha256,
            "container_image_digests": self.containers.image_digests,
            "container_bundle_sha256": self.containers.bundle_sha256,
            "container_image_digests": self.containers.image_digests,
            "reference_index": self.references.transcriptome_index.relative_to(
                self.references.root).as_posix(),
            "tx2gene": self.references.tx2gene.relative_to(
                self.references.root).as_posix(),
            "files": manifest_files,
            "log_object_key": published_log_key,
            "output_bytes": output_bytes,
        }
        payload = json.dumps(provenance, sort_keys=True, separators=(",", ":")).encode()
        if output_bytes + len(payload) > self.max_bytes:
            raise RuntimeError("output_size_limit_exceeded")
        provenance_key = f"{prefix}/provenance.json"
        checksum = hashlib.sha256(payload).digest()
        self.client.put_object(
            Bucket=self.storage.bucket, Key=provenance_key, Body=payload,
            ContentType="application/json", ServerSideEncryption="AES256",
            Metadata={"sha256": checksum.hex()},
            ChecksumSHA256=base64.b64encode(checksum).decode("ascii"),
        )
        output_bytes += len(payload)
        return {"output_bytes": output_bytes, "log_object_key": published_log_key,
                "provenance_object_key": provenance_key}
