#!/usr/bin/env bash
set -euo pipefail

ROOT="${1:-/opt/bioaiflow/containers}"
mkdir -p "$ROOT"
ROOT="$(cd "$ROOT" && pwd -P)"
STAGING="$(mktemp -d "$ROOT/.sif-build.XXXXXX")"
trap 'rm -rf "$STAGING"' EXIT

command -v apptainer >/dev/null 2>&1 || {
  echo "Apptainer is required to build the RNA-seq SIF bundle." >&2
  exit 1
}

apptainer pull "$STAGING/fastqc.sif" \
  docker://quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0
apptainer pull "$STAGING/fastp.sif" \
  docker://quay.io/biocontainers/fastp:0.23.4--h5f740d0_0
apptainer pull "$STAGING/salmon.sif" \
  docker://quay.io/biocontainers/salmon:1.10.3--h7e5ed60_0
apptainer pull "$STAGING/bioconductor.sif" \
  docker://bioconductor/bioconductor_docker:RELEASE_3_20
apptainer pull "$STAGING/multiqc.sif" \
  docker://quay.io/biocontainers/multiqc:1.21--pyhdfd78af_0

(
  cd "$STAGING"
  sha256sum fastqc.sif fastp.sif salmon.sif bioconductor.sif multiqc.sif > containers.lock.sha256
  sha256sum -c containers.lock.sha256
)

for image in fastqc.sif fastp.sif salmon.sif bioconductor.sif multiqc.sif; do
  install -m 0444 "$STAGING/$image" "$ROOT/$image"
done
install -m 0444 "$STAGING/containers.lock.sha256" "$ROOT/containers.lock.sha256"
chmod 0555 "$ROOT"

(
  cd "$ROOT"
  sha256sum -c containers.lock.sha256
)

echo "Verified immutable SIF bundle installed at $ROOT"
sha256sum "$ROOT/containers.lock.sha256"
