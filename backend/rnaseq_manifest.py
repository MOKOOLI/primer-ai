"""Validation for paired-end RNA-seq sample sheets before workflow submission."""
from __future__ import annotations
import csv
import io
import re
from collections import Counter

_REQUIRED = {"sample", "fastq_1", "fastq_2", "condition"}
_SAMPLE_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$")
_CONDITION_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$")

def validate_rnaseq_samplesheet(text: str, control: str, treatment: str) -> dict:
    """Validate a two-condition paired-end CSV manifest; does not inspect FASTQ bytes."""
    if not isinstance(text, str) or not text.strip() or len(text.encode("utf-8")) > 250_000:
        raise ValueError("Provide a non-empty CSV sample sheet no larger than 250 KB.")
    control, treatment = str(control or "").strip(), str(treatment or "").strip()
    if (not _CONDITION_ID.fullmatch(control) or not _CONDITION_ID.fullmatch(treatment)
            or control == treatment):
        raise ValueError("Control and treatment labels must be distinct safe identifiers (1–80 letters, digits, dot, underscore or hyphen).")
    try:
        reader = csv.DictReader(io.StringIO(text))
        headers = {str(x or "").strip() for x in (reader.fieldnames or [])}
        missing = sorted(_REQUIRED - headers)
        if missing:
            raise ValueError("Missing required columns: " + ", ".join(missing))
        rows = list(reader)
    except csv.Error as exc:
        raise ValueError("The sample sheet is not valid CSV.") from exc
    if not 2 <= len(rows) <= 200:
        raise ValueError("Provide 2 to 200 paired-end samples; each group still requires at least two replicates.")
    seen_samples, seen_files, counts = set(), set(), Counter()
    normalized = []
    for line, row in enumerate(rows, start=2):
        sample = str(row.get("sample") or "").strip()
        condition = str(row.get("condition") or "").strip()
        r1, r2 = str(row.get("fastq_1") or "").strip(), str(row.get("fastq_2") or "").strip()
        if not _SAMPLE_ID.fullmatch(sample):
            raise ValueError(f"Line {line}: sample must be a unique 1–80 character identifier.")
        if sample in seen_samples:
            raise ValueError(f"Line {line}: duplicate sample identifier {sample}.")
        if condition not in (control, treatment):
            raise ValueError(f"Line {line}: condition must equal {control!r} or {treatment!r}.")
        if not r1 or not r2 or r1 == r2 or any("\n" in p or "\r" in p for p in (r1, r2)):
            raise ValueError(f"Line {line}: provide distinct FASTQ R1 and R2 paths.")
        for path in (r1, r2):
            if path in seen_files:
                raise ValueError(f"Line {line}: FASTQ path is reused: {path}.")
            seen_files.add(path)
        seen_samples.add(sample)
        counts[condition] += 1
        normalized.append({"sample": sample, "fastq_1": r1, "fastq_2": r2, "condition": condition})
    if set(counts) != {control, treatment} or counts[control] < 2 or counts[treatment] < 2:
        raise ValueError("Each condition must contain at least two independent biological replicates.")
    return {"valid": True, "design": {"control": control, "treatment": treatment, "formula": "~ condition"},
            "n_samples": len(normalized), "replicates": {control: counts[control], treatment: counts[treatment]},
            "samples": normalized, "workflow": "Nextflow DSL2 / paired-end QC + fastp + Salmon + tximport + DESeq2",
            "validation_scope": "Manifest structure only. FASTQ existence, read quality, sample identity and biological independence must be checked by the isolated workflow operator."}
