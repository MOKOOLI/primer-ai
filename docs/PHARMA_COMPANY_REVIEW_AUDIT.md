# Pharma company legal-identity review and audit policy

This document defines the human-review boundary for BioAIFlow's pharmaceutical-company catalogue. It applies only to the pharma intelligence domain; it does not describe or govern PCELL cell/gene-therapy records.

## Purpose and governing rule

A company-name search hit is a lead, not a legal-identity determination. BioAIFlow keeps discovery, legal-entity resolution, evidence review, claim verification and publication as separate stages. No external search result, name similarity, product record, trial sponsorship or company webpage can move a record directly to a verified or published state.

The review API is deliberately annotation-only. A review decision records what a human reviewer concluded about the current evidence; it does not set `verification_status`, create a legal-identity claim, alter the company record, or publish it.

## Evidence hierarchy by question

| Question | Preferred evidence | What it can establish | What it does not establish by itself |
|---|---|---|---|
| Does this legal entity exist? | Competent government company registry extract or official registry API | Legal name, registration identifier, jurisdiction, legal status and recorded dates within that registry's scope | Pharmaceutical licence, product authorisation, manufacturing activity or beneficial ownership beyond the registry's fields |
| Is the entity authorised for a regulated pharmaceutical activity? | Competent medicines regulator licence, establishment register or official certificate | The exact licence/certificate, holder, activity, site, jurisdiction, status and validity shown by that authority | Group-wide authorisation, unrelated facilities, all product approvals or current commercial activity |
| Is a specific medicine authorised? | Product-specific regulator record such as Drugs@FDA or the relevant EMA/national-authority record | Product and jurisdiction-specific regulatory record and its recorded status | Current stock, availability, authorisation in another jurisdiction, or that every similarly named company is the holder/manufacturer |
| Is the company associated with a clinical trial? | ClinicalTrials.gov or another competent official trial registry | The sponsor/collaborator role as entered in that trial record | Legal parentage, ownership of the intervention, manufacturing role, approval, efficacy or safety |
| Does the company describe itself as active in a modality/market? | Company website, annual report or official company filing | A dated company-declared statement | Independent confirmation, regulatory authorisation or current operational capability |
| Does a scientific publication mention an affiliation? | DOI/PubMed/Europe PMC publisher or bibliographic record | The affiliation text attached to that publication | Legal identity, ownership, current employment or corporate relationship |

Evidence must be assessed against the question being answered. A source may be authoritative for one field and irrelevant to another.

## Minimum legal-entity evidence record

Before a legal-identity claim can be considered for human verification, the reviewer should be able to record:

1. Exact legal name as shown by the competent registry, preserving original script and legal suffix.
2. Registry namespace and registration identifier; never substitute a tax, product, LEI or trial identifier without labeling its namespace.
3. Jurisdiction and competent authority.
4. Current/recorded legal status and the date or effective period shown by the source.
5. Direct official record URL or a securely retained official document reference, plus retrieval date.
6. A clear explanation of why the record refers to this candidate, including any differences in spelling, transliteration, former names or legal suffix.
7. Any unresolved conflict, such as similarly named entities, parent/subsidiary distinctions, mergers, name changes or branch-versus-company ambiguity.

If the official record cannot be accessed or the identifier cannot be reconciled, the legal identity remains unestablished. Do not fill missing registry fields from search snippets or third-party aggregators.

## Jurisdiction and Iran-specific safeguards

For Iranian candidates, use the competent official Iranian registry or regulator record for the exact legal question. Preserve the original Persian legal name, national/legal identifier, registration number, province/jurisdiction and dated status exactly as shown. A product listing, IRC, TTAC entry, company website, knowledge-based product listing or news article is not a substitute for the company-level legal registry record.

A knowledge-based company designation is a separate claim from legal existence and from a product's regulatory status. Verify it against the relevant official company-level inquiry record, including certification scope and effective dates. If the public portal does not expose enough information to establish the match, keep the candidate unverified and document the missing evidence. No unsupported Iranian company record should be inserted merely to make the directory look populated.

## Review decisions exposed by the API

The admin-only review endpoints are:

- `POST /pharma/companies/admin/{company_id}/review-decisions`
- `GET /pharma/companies/admin/{company_id}/review-history`

Allowed annotations:

- `needs_more_evidence`
- `identity_not_established`
- `evidence_conflict`
- `reviewed_unverified`
- `out_of_scope`

Each decision stores the reviewer account ID, normalized rationale, source IDs belonging to the same company candidate, timestamp and a hash linked to the preceding decision for that candidate. The general company event ledger also receives a compact reference event. Raw upstream payloads and credentials are not returned.

The review history endpoint recomputes the chain and reports `valid` or `check_required`. This detects accidental or unsophisticated row edits; it is not cryptographic proof against a privileged database operator who can rewrite the whole table and hashes. Production integrity still depends on least-privilege database access, backups and operational controls.

## Explicitly prohibited shortcuts

- No automatic legal-entity matching from fuzzy name similarity.
- No automatic parent/subsidiary, merger, ownership or corporate-group inference.
- No conversion of a sponsor, labeler, applicant, importer, distributor or marketing-authorisation holder into a manufacturer role without source-specific evidence.
- No use of clinical trial registration as proof of approval, efficacy or safety.
- No use of FDA label text as approval proof or as proof of current market availability.
- No use of a regulator record in one jurisdiction as proof of authorisation in another.
- No automatic claim creation, verification, import eligibility or publication from a review annotation.
- No scraping behind authentication, bypassing rate limits, or using sources contrary to their terms.

## Publication gate

A future publication workflow must separately require: (a) an unambiguous legal entity record, (b) direct source provenance, (c) a named human reviewer and rationale, (d) field-level claim/source links, (e) no unresolved material conflict, and (f) a distinct authorized publication action. The current review API intentionally does not implement that publication action.

## Relationship to other documentation

See [Pharma Company Source Registry](PHARMA_COMPANY_SOURCE_REGISTRY.md) for the provider inventory, source classes and provider-specific caveats. See [Pharma Intelligence Dossier](PHARMA_INTELLIGENCE_DOSSIER.md) and [Regulatory Landscape](PHARMA_REGULATORY_LANDSCAPE.md) for the wider regulatory evidence context.


## Automated source-authority classification (advisory only)

The admin candidate queue now includes a deterministic, fail-closed source assessment based on exact HTTPS host allowlists. It identifies a limited set of official authority domains and exposes the authority, jurisdiction, source class, claim scopes and limitations beside each source. Unknown hosts, HTTP URLs, credential-bearing URLs and lookalike hostnames remain unclassified and receive no claim scope.

The allowlist is intentionally narrow. The UK Companies House host is scoped to the exact company-registry fields shown in its record. FDA and EMA domains are scoped to product or regulatory records; ClinicalTrials.gov is scoped to trial registration and the listed sponsor/collaborator role; PubMed and Europe PMC are scoped to bibliographic metadata and published affiliation text. None of those regulator, trial or bibliographic sources establishes a candidate's legal identity. Even a recognized company-registry domain is only a lead for human inspection of the exact record and does not automatically verify a candidate.

For Iran, the classifier recognizes only the exact `ilenc.ssaa.ir` host as the Legal Entities National ID Database and scopes it to the Persian legal-entity name, national legal-entity identifier, registration number, legal form, recorded status, incorporation date and registered office shown in the exact record. The exact `rrk.ir` host is scoped separately to dated published incorporation and corporate-change notices, including signatory and name-change notices; it is not treated as a live status lookup. Reviewers must reconcile both sources using the same national legal-entity identifier and inspect later notices. The authority and role of these portals are described by the Iranian company-register source inventory and the official portal guide. [InfoProff company-register overview](https://www.infoproff.com/en/open-data/iran/183/business-register-in-iran); [State Organization portal guide](https://www.taksafir.com/wp-content/uploads/2023/08/1396733622myssaa-help.pdf#page=15).

No other `.ir` domain is trusted by suffix alone. A pharmaceutical product listing, establishment licence, TTAC record or knowledge-based designation must not be conflated with company-level legal registration. A company registry record does not establish pharmaceutical licensing, product authorisation, beneficial ownership or current operations.

This classification is advisory metadata, not a verification decision, source authenticity guarantee, legal opinion or publication gate. A recognized domain may host a page that is irrelevant to the candidate; reviewers must still inspect the exact record, entity identifier, jurisdiction, dates and claim scope. The classifier does not fetch or validate page contents.
