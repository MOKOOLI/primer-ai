# Pharma partner access: security and implementation contract

## Status

Design foundation only. This document does not enable partner access, send invitations, or change production authorization. The current Data Room remains organization-member-only. Do not describe a file as shared externally until the enforcement layer and tests are deployed.

## Product objective

Allow a pharmaceutical organization to collaborate with an external CRO, academic group, consultant, licensee, or co-development partner without granting that partner general organization membership.

The access boundary is a specific dossier and an explicitly approved set of files. A partner must never inherit access to the organization's dossier list, action tracker, portfolio, research library, audit log, or other vault documents.

## Non-negotiable security properties

1. **No anonymous links.** Every file listing, metadata read, and download-link request requires an authenticated user.
2. **Resource-scoped authorization.** A partner grant is bound to one organization, one dossier, and one or more explicitly selected file IDs. A dossier-level grant must be an explicit separate permission, not an implicit side effect.
3. **Default deny.** Missing, expired, revoked, not-yet-accepted, or mismatched grants deny access.
4. **No organization membership for external partners.** Partner identities are not inserted into the existing `ws_org_members` table merely to share a document.
5. **Email identity verification.** Invitation acceptance requires an authenticated account whose verified email exactly matches the normalized invited address. Do not trust a client-supplied email or an unverified profile field.
6. **Single-use invitation secret.** Store only a cryptographic hash of a high-entropy token. Return the raw token only once to the authorized inviter or deliver it through a configured transactional email provider. Never log the token.
7. **Short expiry and revocation.** Invitations expire; accepted grants have an explicit expiry; owner/admin can revoke immediately. Authorization checks expiry and revocation on every request.
8. **Confidentiality remains stronger.** Existing confidential files remain writer-only unless a separate explicit confidential-file grant is approved by an organization owner/admin. A partner grant must not silently override this rule.
9. **Auditability.** Record invitation creation, delivery attempt, acceptance, rejection/expiry, grant creation, file access, download-link issue, and revocation. Do not put tokens, signed URLs, or document contents in audit details.
10. **Tenant isolation.** Every lookup includes organization and dossier scope. Never authorize by file ID alone.
11. **Race-safe writes.** Use database transactions and conditional state transitions for accept/revoke/expire; repeated acceptance or revocation is idempotent or returns a clear conflict.
12. **No security by UI.** The backend must enforce all scopes independently of frontend visibility.

## Proposed data model

### `ws_partner_invitations`

- `id` UUID primary key
- `organization_id`, `dossier_id`
- `email_normalized`
- `token_hash` unique, never the raw token
- `role` constrained to `viewer` or `reviewer`
- `status`: `pending`, `accepted`, `revoked`, `expired`
- `created_by`, `created_at`, `expires_at`, `accepted_by`, `accepted_at`, `revoked_by`, `revoked_at`
- Optional `message` with a strict length limit

### `ws_vault_file_grants`

- `id` UUID primary key
- `organization_id`, `dossier_id`, `file_id`
- `partner_user_id`
- `invitation_id`
- `permission`: `view_metadata` or `download`
- `created_by`, `created_at`, `expires_at`, `revoked_at`, `revoked_by`

Add indexes for organization/dossier, partner user, file, invitation and active expiry lookups. Add uniqueness preventing duplicate active grants for the same user/file/permission where supported; otherwise enforce inside a transaction.

## Proposed API contract

All routes remain under the authenticated Pharma router.

- `POST /organizations/{org}/dossiers/{dossier}/partner-invitations`
  - owner/admin only
  - validates verified target email, role, expiry, and that every requested file belongs to this exact organization and dossier
  - creates a hashed, high-entropy, single-use token
  - returns an invitation receipt; raw token is returned only if no email provider is configured and the UI explicitly labels it as a one-time manual handoff
- `GET /organizations/{org}/dossiers/{dossier}/partner-invitations`
  - owner/admin only; never returns token hashes
- `POST /partner-invitations/accept`
  - authenticated user only
  - verifies token hash, exact verified-email match, pending status and expiry
  - creates only the enumerated file grants
- `POST /organizations/{org}/partner-invitations/{id}/revoke`
  - owner/admin only; revokes invitation and all grants derived from it
- `GET /partner/dossiers/{dossier}/files`
  - partner sees only explicitly granted files; response includes no other dossier metadata
- `GET /partner/dossiers/{dossier}/files/{file}/download`
  - requires an active `download` grant and rechecks file/dossier/org binding before generating a short-lived signed URL

Do not expose partner routes by adding partner users to the existing organization membership table. Partner endpoints need a separate authorization helper.

## Email delivery gate

The current deployment has no confirmed transactional email transport. Do not claim invitations are emailed until a provider is configured and verified.

Before enabling automatic delivery:
- choose a provider (for example, Resend, Postmark, or SendGrid)
- store credentials only in Render environment variables
- configure a verified sending domain and SPF/DKIM/DMARC
- use an absolute HTTPS acceptance URL with a short-lived single-use token
- avoid putting tokens in analytics, application logs, or referrer-bearing third-party pages
- add delivery failure/retry handling without creating duplicate invitations

Until then, a manual one-time invitation handoff may be used only after explicit UI warning and with the raw token shown once to the inviter. It must not be written to the audit log or persisted in plaintext.

## Required tests before release

- organization A cannot enumerate organization B's invitations, dossiers, files, or grants
- non-owner/admin cannot create or revoke partner invitations
- unverified email, wrong email, wrong token, expired token, revoked token and replayed token are denied
- partner cannot list organization dossiers or access workspace dashboard/actions/reviews/library/audit endpoints
- partner can see only the exact file IDs granted to that identity
- partner cannot download a file with metadata-only permission
- confidential file is denied unless explicitly granted through the elevated approval path
- revocation blocks the next metadata and download-link request immediately
- a grant cannot be replayed against a different dossier or organization
- expired grants are denied even if a cleanup job has not run
- signed download URL lifetime remains short and no permanent object URL is exposed
- upload/delete remain owner/admin/researcher only
- audit events are written for all security-sensitive transitions without leaking secrets

## Release sequence

1. Add migrations/schema and pure authorization helpers.
2. Add invitation and grant APIs with focused backend tests.
3. Add a dedicated partner portal that calls only partner-scoped APIs.
4. Configure and verify transactional email transport.
5. Test using two separate organization accounts and one external partner account with synthetic, non-sensitive files.
6. Review bucket privacy, retention, backup, incident response and malware-scanning controls.
7. Merge and deploy only after CI passes and the owner explicitly requests production release.

## Current production limitations

- The existing Data Room is organization-scoped, not partner-scoped.
- External partner accounts and invitation acceptance are not implemented.
- Email transport is not configured.
- The private object-storage bucket has not been configured and tested in Render.
- The private-bucket acknowledgement environment variable is an operator assertion, not an automated bucket-policy verification.
