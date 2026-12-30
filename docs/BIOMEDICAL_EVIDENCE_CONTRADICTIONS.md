# Biomedical Evidence Contradiction Assessment

**Module:** `backend/biomedical_contradictions.py`  
**Schema:** `bioaiflow-evidence-conflicts/v1`

## Scope

The first implementation is a conservative grouping engine. It does not use an LLM or NLP to extract claims. It only compares source records that already have curator-supplied `claim_key`, `context_key`, and an explicit `finding_polarity` of `supports` or `refutes`.

Records with missing claim/context keys or unknown/non-directional polarity remain unassessable. They are not treated as evidence for or against a claim.

## Conflict rule

A cluster is marked `conflicting_evidence` only when at least one record explicitly coded as `supports` and at least one record explicitly coded as `refutes` share the same claim key and context key.

Different contexts (for example, different species, tissue, intervention, dose, or outcome) must use different context keys and are not automatically called contradictions.

## Limitations

- Claim and context coding must be curated upstream.
- A conflict signal does not prove that studies are methodologically comparable.
- The module does not calculate risk of bias, evidence certainty, effect size, or causal validity.
- Expert review of original studies is required.

## Tests

`backend/test_biomedical_contradictions.py` covers opposing findings in the same context, distinct contexts, unknown coding, consistent findings, and duplicate evidence IDs.
