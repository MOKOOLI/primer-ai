# BioAIFlow company source discovery API

This API is for authenticated research users. It discovers public records from three
upstream sources and returns candidate records with source provenance. It does not
write to the company directory, establish legal identity, merge entities, or publish
company profiles.

## Endpoints

All endpoints require a valid BioAIFlow account access token.

| Endpoint | Source | Candidate signal |
|---|---|---|
| `GET /api/companies/sources/clinical-trials?q=...` | ClinicalTrials.gov | Sponsor and collaborator names attached to registered studies |
| `GET /api/companies/sources/europe-pmc?q=...` | Europe PMC | Publication affiliation matches |
| `GET /api/companies/sources/openfda?q=...` | openFDA drug labeling | Manufacturer/labeler names attached to public label records |

Optional parameters:
- `page_size`: 1–20 records per request.
- `cursor`: provider continuation token for ClinicalTrials.gov and Europe PMC.
- `cursor`: numeric offset for openFDA (0–2500).

The API is rate-limited to 12 requests per minute per client IP. Each provider client
also applies conservative per-provider pacing, bounded timeouts, bounded retries,
HTTPS host allowlisting, and redirect rejection.

## Privacy and data handling

- The query is a company name/keyword; do not submit personal or confidential data.
- Calls use the existing egress layer. A signed-in user's Private mode blocks the
  external request; successful/failed external calls are logged using a payload hash
  and byte count, not the raw query or response body.
- Raw provider payloads are not stored by these routes.
- The result is returned to the requesting user and is not published or cached in the
  public directory.
- These endpoints are read-only and never mutate company, source, claim, certification,
  product, or trial tables.

## Evidence interpretation

A ClinicalTrials.gov sponsor/collaborator match is not proof of legal identity,
ownership, manufacturer status, or complete pipeline ownership. Europe PMC affiliation
matches are candidate signals, not proof of current corporate structure. openFDA
manufacturer/labeler fields may represent a manufacturer, repackager, relabeler, or
distributor under its own name; they do not establish a company's full product portfolio
or current commercial availability.

All results are explicitly labeled as candidate-only and must be reconciled against
competent official registries and human review before a company claim can be published.

## Scope boundary

This API serves BioAIFlow's pharmaceutical R&D and medicines intelligence mission only.
PCELL / gcelltherapy.ir remains a separate cell- and gene-therapy product. No PCELL
records, taxonomy, or workflows are included here.
