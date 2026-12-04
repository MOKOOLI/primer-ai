# Pharma partner access: security and implementation contract

## Status

The backend routes, partner acceptance/file portal, and manager invitation/grant controls are implemented on the isolated `feature/pharma-partner-access-api` branch. The latest CI run passed both backend unit tests and frontend type-check/build. This feature is **not deployed**; production behavior remains unchanged.

The feature is not operational for real customers until transactional email and private object storage are configured and end-to-end tested in Render. The security tests currently cover token hashing, invitation expiry bounds, one-time acceptance against SQLite, revoked/expired acceptance, identity matching, and organization/dossier grant scoping. They do not yet constitute a complete end-to-end API authorization penetration test.

## Security model

- External partners are not inserted into organization membership.
- Invitation acceptance requires an authenticated account with a verified email matching the normalized invited address.
- Invitation secrets are high entropy, single use, and stored only as SHA-256 hashes. The token is placed in the URL fragment, not the query string, and the portal removes it from browser history after reading it.
- Invitations expire after a bounded period (1–30 days); owners/admins can revoke an invitation and all grants derived from it.
- Sharing and revocation are owner/admin-only. Confidential files also require owner/admin approval.
- Each grant is bound to one organization, dossier, and exact file ID. The backend checks the organization/dossier boundary on partner listing and download requests.
- Partner routes are mounted outside the organization-wide Pharma access dependency; each route authenticates independently and checks verified identity plus its exact grant. This prevents a partner from needing organization membership or receiving access to organization-wide dashboards, dossiers, actions, reviews, or research libraries.
- No anonymous links are created. Download URLs are signed for 120 seconds and force attachment behavior. A URL already issued may remain usable until its short expiry even if the grant is revoked immediately afterward.
- Invitation, acceptance, grant, revocation, partner listing, and download-link events are audited without storing raw tokens or signed URLs.

## Implemented customer and manager workflows

- Manager selects a dossier and sends an invitation to a partner email address, with a 1–30 day expiry.
- Partner signs in, accepts the invitation using the verified invited email, and lands in a restricted portal.
- Invitation acceptance alone does not grant document access. A manager must explicitly grant each file.
- Partner portal lists only files explicitly granted to that partner and provides short-lived download links.
- Managers can review invitation status, inspect each invitation's file-grant register, grant individual files, revoke an individual file grant, or revoke the invitation and all associated grants.
- The portal is rendered outside the organization-wide Pharma approval gate so an external partner does not need to become an organization member.

## API routes

- `POST /pharma/organizations/{organization_id}/partner-invitations` — owner/admin; creates a dossier-scoped invitation and emails a one-time token.
- `POST /pharma/partner-invitations/accept` — authenticated verified-email acceptance.
- `GET /pharma/organizations/{organization_id}/partner-invitations` — owner/admin invitation register.
- `POST /pharma/organizations/{organization_id}/partner-invitations/{invitation_id}/revoke` — revokes invitation and all its grants.
- `POST /pharma/organizations/{organization_id}/partner-invitations/{invitation_id}/grants` — owner/admin; grants one exact file from the invited dossier.
- `GET /pharma/organizations/{organization_id}/partner-invitations/{invitation_id}/grants` — owner/admin file-grant register.
- `DELETE /pharma/organizations/{organization_id}/partner-invitations/{invitation_id}/grants/{grant_id}` — revokes one file grant.
- `GET /pharma/partner/vault/files` — partner-only list of explicitly granted files.
- `GET /pharma/partner/vault/files/{file_id}/download` — partner-only short-lived signed download URL.

## Release gates still outstanding

1. Configure SMTP credentials and a verified sending domain in Render environment settings; never paste secrets into chat or source control. Then test invitation delivery and acceptance end-to-end.
2. Configure a private S3-compatible bucket, block public access, use least-privilege credentials, and test upload/download/delete using synthetic non-sensitive files.
3. Add full FastAPI route-level authorization tests covering manager vs. non-manager actions, partner identity mismatch, cross-organization and cross-dossier access, invitation revocation, per-file revocation, and download expiry.
4. Review revocation races, audit coverage, storage retention/backups, incident response, and malware scanning.
5. Merge and deploy only after all gates pass and the owner explicitly requests production release.

## Known limitations

- Email delivery depends on the existing SMTP transport and is unavailable until configured.
- The private storage bucket is not yet configured or tested in Render.
- The private-bucket acknowledgement environment variable is an operator assertion, not an automated bucket-policy verification.
- Signed download URLs may remain valid for up to 120 seconds after a grant is revoked.
- Malware scanning, watermarking, external partner comments/review workflow, and legal-hold controls are not included.
- This is not a validated regulatory document exchange or validated GxP system.
