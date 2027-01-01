# Biomedical Evidence Record Contract

**Module:** `backend/biomedical_evidence.py`  
**Schema version:** `bioaiflow-biomedical-evidence/v1`

## Purpose

The contract gives the Pharma dossier a stable, versioned envelope for source records from existing and future biomedical providers. It preserves provenance and explicit unknowns. It is not a claim-extraction model or a study-quality rating.

## Required provenance

Each normalized record requires:
- provider name;
- stable source record identifier;
- HTTPS source URL;
- retrieval timestamp when supplied (timezone-aware; normalized to UTC). If the source/retrieval pipeline does not provide one, the field remains null; processing time is never substituted.

Known providers have source-host allowlists. A declared provider cannot attach a citation URL from an unrelated host. Unknown provider names still require HTTPS and must be reviewed before being added to the registry.

## Identifier namespaces

The module validates and canonicalizes DOI, PMID, PMCID, Ensembl gene/transcript/protein IDs, UniProt accessions, ChEMBL IDs, NCT IDs, PubChem CIDs, Reactome stable IDs, HGNC IDs, and NCBI Gene IDs.

Namespace inference is deliberately conservative: ambiguous numeric identifiers and UniProt accessions are not inferred without context. Ensembl version suffixes are preserved separately from the stable identifier. This is syntactic normalization, not cross-database alias resolution.

## Evidence fields

Optional fields include publication date, claim, explicit claim key, context key, relationship, study type, study model, organism/population, sample size, intervention, comparator, outcome, direction of effect, finding polarity, limitations, conflicts of interest, and source version.

Missing fields remain null or `unknown`; they are not fabricated. `finding_polarity` is a source-/curator-coded value and must not be inferred from retrieval status.

## Retrieval status versus finding polarity

`classify_provider_result` distinguishes:
- `not_requested`
- `provider_failed`
- `no_records_returned`
- `records_found`
- `partial_records_found`

An empty search result is not a negative biological finding. Negative evidence must be represented explicitly in the record's finding polarity and tied to the primary source.

## Current integration boundary

The existing Pharma dossier now includes a canonical `evidence_records` collection for records that pass validation. Records without sufficient provenance are omitted from that collection rather than being given invented URLs or identifiers; the original graph/source status remains available.

The contract is being introduced incrementally. It is not yet wired into every catalog, literature, target, or regulatory endpoint. No automatic NLP claim extraction is implemented.
