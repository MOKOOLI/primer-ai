# Explainable Pharmaceutical Target Prioritization

**Status:** Initial deterministic scoring engine; not yet wired to live provider-derived target assessments.  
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

`backend/test_pharma_target_prioritization.py` tests deterministic scoring, missing-data handling, explicit weight requirements, provenance enforcement, coverage thresholds, and stable sorting.
