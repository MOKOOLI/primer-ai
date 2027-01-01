# Explainable Pharmaceutical Target Prioritization

**Status:** Deterministic multidimensional scoring primitive plus a live Open Targets disease-association ranking endpoint. The multidimensional score remains withheld in the dossier until enough independently assessed dimensions are available.  
**Module:** `backend/pharma_target_prioritization.py`  
**Methodology:** `bioaiflow-target-prioritization/0.1.0`

## Purpose

Provide a reproducible calculation layer for expert-reviewed target prioritization once dimension-level assessments have been derived from source-backed evidence. The module deliberately does not calculate scientific dimension values from raw literature, invent missing values, or infer target validity.

## Dimensions

The caller must provide an explicit value and one or more source references for each observed dimension:

- Disease relevance
- Human genetic evidence
- Experimental validation
- Pathway relevance
- Drug-target interaction
- Druggability
- Safety profile
- Clinical evidence
- Evidence consistency

Each value is normalized to [0, 1], where a higher value means more favorable evidence under the methodology chosen by the scientific reviewer. In particular, the interpretation of a safety-profile or evidence-consistency value must be documented by the assessment process.

## Weighting and missingness

There are no hidden default weights. Callers must provide all nine dimension weights, and they must sum to 1.0. The caller must also provide an explicit minimum observed-weight coverage threshold.

Missing dimensions are never imputed. The engine reports:
- every observed dimension and its value;
- the configured weight and weighted contribution;
- all supporting source references;
- missing dimensions;
- dimension-count coverage and observed-weight coverage;
- methodology version.

A score is withheld when observed weight coverage is below the caller's threshold. When a score is returned, it is a provisional weighted research-prioritization score over observed dimensions, renormalized over the observed weight only. It is not a probability.

## Scientific boundaries

- The engine does not establish causality, target validity, efficacy, clinical benefit, or safety.
- Source references must be retained for every observed dimension.
- The quality and correctness of each dimension assessment remain subject to independent expert review.
- The ranking must not be used for clinical decisions or as a substitute for experimental validation.
- Weight sets and dimension-assessment protocols must be versioned and reported with every comparison.

## Verification

`backend/test_pharma_target_prioritization.py` tests deterministic scoring, missing-data handling, explicit weight requirements, provenance enforcement, coverage thresholds, and stable sorting, including partial-provider status preservation.

## Live source-specific association ranking

The authenticated API endpoint `GET /intelligence/targets/association-ranking` accepts one disease identifier and between 2 and 20 Ensembl gene identifiers. It retrieves each target's disease-association rows from the official Open Targets GraphQL API and ranks exact disease-ID matches by the returned overall association score.

Each ranked row retains the Open Targets target/disease reference and source record identifier. Provider failures and targets with no returned association remain unranked; neither is assigned a zero.

Provider state is preserved explicitly: `available` results are ranked normally; `partial` results with an exact association remain visibly marked as partial; failed and not-requested providers remain separate states. A missing or malformed association collection is treated as no returned record, never as a biological negative. Unsupported provider states are rejected rather than silently mapped to failure. Partial ranked rows remain in the scored group but are distinguishable from complete provider results.

This endpoint is deliberately named and labelled as a **disease-association ranking**, not a therapeutic target-priority score. Open Targets association scores are not probabilities, causal evidence, druggability, clinical efficacy, safety, or a treatment recommendation. The existing nine-dimension score remains separate and requires explicit, source-backed values and a versioned weight set.
