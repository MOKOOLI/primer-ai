# Pharma Intelligence Dossier

The authenticated endpoint `GET /pharma/intelligence/dossier` assembles a bounded, source-linked research dossier from explicitly requested identifiers.

## Inputs

- `target_id`: Ensembl gene identifier (optional).
- `compound_id`: ChEMBL molecule identifier (optional).
- `trial_ids`: up to 10 ClinicalTrials.gov NCT identifiers (repeat query parameter).
- `research_question`: up to 300 characters, used as a Europe PMC search query.

At least one input is required. The endpoint is behind the existing Pharma access gate and current-user authentication. External requests use the existing egress guard when configured.

## Providers and records

- Open Targets: selected target pathway context and selected compound mechanism/target records.
- ChEMBL: selected molecule profile and a bounded first page of assay activity records.
- ClinicalTrials.gov: only the explicitly supplied trial identifiers.
- Europe PMC: up to 25 publication search matches for the supplied research question.

Provider retrieval is partial by design. A source can fail independently without discarding other successfully retrieved records. Each provider status is reported as `available`, `partial`, `failed`, or `not_requested`; gaps are explicit and the report includes retrieval timestamps and source URLs when returned by the provider.

## Graph semantics

The graph uses stable typed node identifiers. Edges are added only from a provider record or an explicitly labelled text match:

- Open Targets drug mechanism target links: `explicit_provider_record`.
- Open Targets target-to-pathway links: `explicit_provider_record`.
- ChEMBL compound-to-activity and activity-to-ChEMBL-target links: `explicit_provider_record`.
- Clinical trial intervention-to-compound links require an exact case-insensitive name match and are labelled `exact_name_match_review_required`.
- Publication-to-target/compound links require literal text in the title or summary and are labelled `literal_text_match_review_required`.

Text matches are discovery hints, not curated biological relationships. The dossier deliberately does not infer a target-trial relationship or connect a publication to a trial merely because both appear in the same search. Missing graph edges do not mean that a biological relationship is absent.

## Triage and interpretation

`research_gaps` reports missing or partial source coverage. `follow_up_queue` ranks retrieval work (not targets or treatments) so researchers can see which requested sources need follow-up. `target_review` reports target context coverage only; `biological_priority_score` remains null. No target-validity, causal, efficacy, safety or clinical ranking is computed.

## Exports and privacy

The frontend provides JSON and CSV exports of the returned dossier. CSV cells are quoted and spreadsheet formula prefixes are neutralized. The workspace is marked noindex. The endpoint does not persist query payloads or fetched records to a new database table; it returns the current federated response only.

## Validation

Backend tests cover explicit graph relationships, exact/literal matching labels, deduplication, source gaps, and no false success for unrequested sources. The route is included in the scientific endpoint inventory. Provider data should still be checked against the original record, release and licensing terms before downstream use.


## Reproducible Markdown report

The dossier page also exports a bilingual Markdown research report alongside JSON and CSV. The report captures the query scope, generation timestamp, provider status, source record identifiers, retrieval timestamps, license notes, graph relationships and their evidence basis, exploratory hypothesis leads with evidence and validation requirements, research gaps, follow-up queue, and interpretation boundary. Untrusted labels are normalized for line breaks and table delimiters; filenames are bounded and path-safe. The Markdown report is a point-in-time export of the current response and is not persisted server-side. It does not upgrade exploratory leads into validated biological claims.


## Regulatory landscape cross-check

The dossier workspace includes an independent FDA/EMA/ClinicalTrials.gov landscape search. It is a query-time discovery surface, not a regulatory decision engine. The three providers are queried independently, and the response retains source-specific record classes and jurisdictions. Similar-name matches are not linked into one canonical product/company entity. FDA label data are not approval proof; EMA dataset scope is not an exhaustive register of national authorisations; ClinicalTrials.gov records are not evidence of regulatory approval or clinical efficacy. Provider failures remain visible as partial coverage.


## Four-source regulatory landscape

The regulatory panel queries four independent official endpoints: openFDA Drug Labels, openFDA Drugs@FDA application/submission records, EMA medicines and regulatory-event datasets, and ClinicalTrials.gov API v2 registrations. It does not merge similarly named records. FDA label records are distinct from Drugs@FDA application/submission records; a submission status does not prove current marketing availability. EMA coverage remains bounded by the published dataset scope. ClinicalTrials.gov is a registry, not an approval database. Each source reports its own retrieval state and source links. Provider outages yield a partial result if another source responds; all-source failure returns an unavailable response. No records are persisted by this search.
