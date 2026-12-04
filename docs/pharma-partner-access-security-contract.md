# Pharma partner access: security and implementation contract

## Status

Backend API foundation implemented on an isolated feature branch; not deployed. The partner portal is not yet available. Email invitations require configured SMTP, and file sharing requires the private object-storage bucket to be configured and tested. Existing production behavior remains unchanged until review, CI, merge, and release.

## Security model

- External partners are not inserted into organization membership.
- Invitation acceptance requires an authenticated account with a verified email matching the normalized invited address.
- Invitation secrets are high entropy, single use, and stored only as SHA-256 hashes.
- Invitations expire after a bounded period (1–30 days); owners/admins can revoke an invitation and all grants derived from it.
- Sharing and revocation are owner/admin-only. Confidential files also require owner/admin approval.
- Each grant is bound to one organization, dossier, and exact file ID. The backend checks all three boundaries on every partner listing and download request.
- Partner routes are mounted outside the organization-wide Pharma access dependency; each route authenticates independently and checks the verified identity plus its exact grant. This prevents a partner from needing organization membership or receiving access to organization-wide dashboards, dossiers, actions, reviews, or research libraries.
- No anonymous links are created. Download URLs are signed for 120 seconds and force attachment behavior.
- Invitation, acceptance, grant, revocation, partner listing, and download-link events are audited without storing raw tokens or signed URLs.

## Implemented API foundation

- `POST /pharma/organizations/{organization_id}/partner-invitations` — owner/admin; creates a dossier-scoped invitation and emails a one-time token.
- `POST /pharma/partner-invitations/accept` — authenticated verified-email acceptance.
- `GET /pharma/organizations/{organization_id}/partner-invitations` — owner/admin listing without token hashes.
- `POST /pharma/organizations/{organization_id}/partner-invitations/{invitation_id}/revoke` — revokes invitation and all its grants.
- `POST /pharma/organizations/{organization_id}/partner-invitations/{invitation_id}/grants` — owner/admin; grants one exact file from the invited dossier.
- `DELETE /pharma/organizations/{organization_id}/partner-invitations/{invitation_id}/grants/{grant_id}` — revokes one file grant.
- `GET /pharma/partner/vault/files` — partner-only list of explicitly granted files.
- `GET /pharma/partner/vault/files/{file_id}/download` — partner-only short-lived signed download URL.

The partner portal/acceptance UI is not included in this backend foundation. Until that UI is implemented, invitations cannot be accepted through the normal product interface. Do not treat this as a complete customer-facing feature.

## Release gates

1. Run backend tests, type/static checks and CI; add focused authorization tests for two separate organizations and an external partner.
2. Add the partner portal and acceptance flow; do not rely on query-string tokens in analytics or third-party resources.
3. Configure SMTP credentials and a verified sending domain in Render environment settings; never paste secrets into chat or source control.
4. Configure a private S3-compatible bucket, block public access, use least-privilege credentials, and test with synthetic non-sensitive files.
5. Review revocation races, expiry behavior, confidential-file controls, audit coverage, storage retention/backups, incident response and malware scanning.
6. Merge and deploy only after all gates pass and the owner explicitly requests production release.

## Known limitations

- Email delivery depends on the existing SMTP transport and is unavailable until configured.
- The private storage bucket is not yet configured or tested in Render.
- The private-bucket acknowledgement environment variable is an operator assertion, not an automated bucket-policy verification.
- No external partner portal, acceptance UI, malware scanning, watermarking, or partner-side review/comment workflow is included in this backend foundation.
- This is not a validated regulatory document exchange or validated GxP system.
