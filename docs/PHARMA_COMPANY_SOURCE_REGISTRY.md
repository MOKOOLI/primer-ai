# BioAIFlow pharmaceutical company source registry

**Scope:** BioAIFlow's pharmaceutical R&D and medicines intelligence directory only. This is not a PCELL / gcelltherapy.ir source catalogue. Cell/gene-therapy centers, cord-blood banks and transplant infrastructure are excluded.

This register distinguishes authoritative identity/certification sources from evidence signals. A source being public does not automatically mean that automated bulk retrieval, republication or long-term retention is permitted.

## Iran

| Source | Intended use | Evidence class | Current access decision |
|---|---|---|---|
| [Public knowledge-based company inquiry portal](https://pub.daneshbonyan.ir/dashboard) | Company name, province, certification type and technology domain | Official company/certification register | Preferred source for knowledge-based status. Portal availability and terms must be tested from Render before any automated connector or bulk retention. |
| [Knowledge-based product list](https://daneshbonyan.isti.ir/dbproduct) | Product-level knowledge-based evidence and company association | Official product register | Product certification is not equivalent to company-wide status, pharmaceutical manufacturing licence, product marketing authorisation, quality approval or permission to sell. Keep each claim distinct and dated. |
| [Iranian drug product / IRC portal](https://irc.fda.gov.ir/Home/HomePage) | Product registration, IRC-level evidence and possible holder/manufacturer relationship | Competent national medicines regulator source | Treat as a product/regulatory source, not a complete company directory. Do not infer a legal company relationship until the record explicitly identifies the relevant role. |
| [TTAC](https://www.ttac.ir/) | Traceability, authenticity and supply-chain signals for medicines | Official regulator-operated system | No public bulk API or scraping permission is assumed. Use only documented public functions and terms; never bypass login or access controls. |
| [Iran Food and Drug Administration](https://fda.gov.ir/) and [IFDAna](https://t.me/IFDAnews) | Regulatory notices, official announcements and source discovery | Competent authority / official communications | Use notices as dated evidence; the announcement itself is not a substitute for the underlying licence or register record. |

### Iran-specific status rules

1. A knowledge-based badge requires a matching company record in the official inquiry portal, a dated status, and an evidence URL or official document that can be reviewed.
2. A product appearing in the knowledge-based product list does not automatically establish that the legal entity currently holds active company-level certification.
3. A product/IRC entry is not by itself proof that the named company is the manufacturer. Preserve roles such as applicant, registration holder, manufacturer, importer, distributor and marketing-authorisation holder separately.
4. Do not derive manufacturing capability, GMP status, export status, current market availability, or product quality from a company website or product list alone.
5. If an official portal is inaccessible, terms are unclear, or the record cannot be matched unambiguously, leave the claim unverified. Do not substitute unofficial lists as authoritative evidence.

## Global sources

| Source | Intended use | Evidence class | Limitations |
|---|---|---|---|
| [GLEIF LEI search/API](https://www.gleif.org/en/lei-data/gleif-api) | Legal-entity identifiers and structured entity relationships | Official global LEI data | LEI coverage is not universal and does not establish pharmaceutical activity. |
| [ClinicalTrials.gov API v2](https://clinicaltrials.gov/data-api/api) | Trial sponsor and collaborator candidates | Official clinical-trial registry | A sponsor-name match is not proof of corporate identity, ownership or complete pipeline rights. |
| [Europe PMC REST API](https://europepmc.org/RestfulWebService) | Publications and affiliation candidates | Public biomedical literature index | Affiliation matching is a research signal, not proof of legal identity or current ownership. |
| [openFDA drug labeling](https://open.fda.gov/apis/drug/label/) | Manufacturer/labeler names linked to drug-label records | US FDA public dataset | FDA states that labels are submitted by companies and the reformatted information is not independently verified by FDA. A labeler can be a manufacturer, repackager, relabeler or distributor. |
| [Drugs@FDA](https://open.fda.gov/apis/drug/drugsfda/) | US drug approval and regulatory records | US FDA regulatory data | Jurisdiction-specific; do not generalize a US approval to other markets. |
| [EMA medicines data](https://www.ema.europa.eu/en/medicines) | European regulatory records and medicine information | EU medicines regulator | EMA public datasets may not include all company/manufacturer fields; preserve the specific record role and jurisdiction. |

## Evidence hierarchy

- **Official source:** record from the competent company registry, medicines regulator, certification authority or official trial registry, with a stable source URL and retrieval date.
- **Human verified:** a reviewer has checked the source and documented the decision. The source remains attached.
- **Company declared:** information published by the company itself; never display it as independent regulatory verification.
- **Unverified / stale / disputed:** retain internally for review; do not present as a verified public fact.

## Operational gates before source sync

- Confirm that the provider permits the intended automated access, caching and republication.
- Verify reachability from the deployed Render runtime, not only from a developer workstation.
- Record retrieval timestamp, source URL, record identifier, provider and relevant licence/terms.
- Respect rate limits and provider pacing. Avoid collecting personal data.
- Keep source candidates separate from the canonical company record until a reviewer resolves identity and role.
- Never auto-merge entities solely on fuzzy names, trial sponsorship, publication affiliation or a labeler string.
- Never auto-publish a record or certification from a connector response.

## Discovery evidence

The official Knowledge-Based Companies network has publicly described the inquiry portal as the place to check company names by province, certification type and technology domain, and separately identifies the knowledge-based product list as a monthly-updated product resource. The official Food and Drug Administration's public communications identify TTAC as a medicines traceability and product-authenticity service. These references guide source selection; current portal availability and legal retrieval terms still require direct validation.


## Federated regulatory landscape endpoint

BioAIFlow exposes an authenticated, query-only regulatory landscape that independently searches (1) US openFDA human drug-label records, (2) the currently catalogued EMA public datasets (medicines, post-authorisation, DHPC, PSUSA, shortages and referrals), and (3) ClinicalTrials.gov API v2 registrations. The response reports provider-level status, counts, retrieval time and record-level source links. EMA dataset timestamps are preserved separately from retrieval timestamps. ClinicalTrials.gov sponsor and intervention fields remain registry-submitted claims.

The landscape deliberately uses `identity_resolution=query_match_only`. It does not merge similarly named FDA labels, EMA records and trial registrations. It does not equate an FDA label with approval, an EMA procedure record with a marketing authorisation, a trial sponsor with a legal parent, or a labeler with the manufacturer. It does not assert product availability, ownership, efficacy or safety. A failed provider is reported separately; a partial response is not presented as comprehensive coverage. No new database persistence or scheduled synchronization is introduced.


## FDA Drugs@FDA application records

The federated landscape additionally queries the official openFDA Drugs@FDA endpoint. This dataset contains FDA application, product and submission information, including sponsor, product and submission-status fields. BioAIFlow preserves the application number, sponsor, product details and recent submission metadata separately. A submission marked approved is not a statement that a product is currently marketed or available; product-specific and current status must be checked against the source. The API is public without a key within published rate limits; no paid key or service is configured. See [openFDA Drugs@FDA overview](https://open.fda.gov/apis/drug/drugsfda/) and [field reference](https://open.fda.gov/apis/drug/drugsfda/searchable-fields/).


## Human legal-entity review and audit

The admin-only annotation workflow and legal-identity evidence hierarchy are specified in [Pharma Company Legal-Identity Review and Audit Policy](PHARMA_COMPANY_REVIEW_AUDIT.md). A review annotation does not verify a claim or publish a candidate.
