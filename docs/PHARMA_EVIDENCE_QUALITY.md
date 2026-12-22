# Pharmaceutical evidence metadata review

BioAIFlow exposes two source-linked review endpoints:

- `GET /pharma/evidence/assessment/clinical/{nct_id}`
- `GET /pharma/evidence/assessment/chembl/{chembl_id}?assay_type=A&offset=0`

Both require the normal Pharma workspace authentication/access gate.

## What the score means

The percentage is a deterministic **metadata-completeness score** over a fixed checklist. It measures whether selected fields are present in the normalized source record. The API returns every field check and its weight so the result can be reproduced.

It is not:
- a GRADE certainty rating or systematic-review evidence level;
- a risk-of-bias assessment;
- a measure of statistical power or methodological validity;
- proof of mechanism, efficacy, safety, clinical benefit, or regulatory approval;
- a substitute for reading the original source and publication.

A high percentage means the selected fields are present, not that the study or assay is scientifically strong.

## ClinicalTrials.gov checklist

| Field | Weight |
|---|---:|
| Title | 10 |
| Overall status | 10 |
| Study type | 10 |
| Phase (or not applicable) | 10 |
| Positive enrollment count | 15 |
| Conditions | 10 |
| Interventions (or not applicable) | 10 |
| Primary outcomes | 15 |
| Sponsor | 5 |
| Eligibility criteria | 5 |
| **Total** | **100** |

Review flags call out missing primary outcomes, missing positive enrollment counts, and source fields truncated by retrieval limits. The endpoint uses the normalized registry record; it does not infer trial quality from phase or status. Phase and intervention fields are treated as not applicable for non-interventional registry records, so observational studies are not penalized for fields that do not apply to their design.

## ChEMBL activity checklist

Each returned activity record is assessed independently.

| Field | Weight |
|---|---:|
| Standard type | 15 |
| Standard relation | 10 |
| Standard value | 15 |
| Standard units | 10 |
| Assay identifier | 10 |
| Assay description | 10 |
| Target identifier | 10 |
| Target organism | 5 |
| Linked source document | 10 |
| Document year | 5 |
| **Total** | **100** |

Review flags expose provider-reported potential duplicates, data-validity comments, non-standard records, and missing linked documents.

Do not rank or compare potency values across different standard types, units, assay formats, targets, species, or experimental conditions without appropriate harmonization and scientific review. A metadata score cannot validate the assay itself.

## Clinical trial results availability

The clinical assessment also returns a bounded registry-results summary from the ClinicalTrials.gov `resultsSection` when present:

- whether a results section is present;
- first results-posted date;
- number and a capped list of registered outcome-measure headings, types and time frames;
- number of serious and other adverse-event categories in the registry module;
- availability of participant-flow and baseline-characteristics modules.

The adverse-event values are **category counts**, not counts of participants or events. No outcome values, treatment effects, p-values, or event incidence rates are synthesized by this metadata review. Open the original registry results and linked publication before interpretation. An absent results section does not by itself establish non-compliance or poor study quality, particularly for ongoing studies.

## Provenance and freshness

The API preserves the provider, original source URL, and retrieval timestamp. ChEMBL pagination metadata is retained. The interface can export the returned assessment as a JSON file with an export timestamp and a scope notice. The export is a convenience copy, not an immutable or independently audited regulatory record.

## Interpretation workflow

1. Open the original ClinicalTrials.gov or ChEMBL source record.
2. Verify the identifiers, dates, study design or assay context, and linked publication.
3. Review each missing field and warning flag rather than relying on the aggregate percentage.
4. For clinical interpretation, retrieve and critically appraise the protocol, statistical analysis plan, results, and primary publication.
5. For compound activity interpretation, harmonize assay context and inspect original methods before comparing values.

Research use only. The assessment does not generate treatment or diagnostic recommendations.
