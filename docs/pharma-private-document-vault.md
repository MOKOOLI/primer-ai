# Pharma private document vault

The vault stores uploaded files in a private S3-compatible object-storage bucket. It does not store file bytes in Neon/Postgres and never marks objects public.

## Backend environment variables

Configure these in the Render backend service environment, never in source control:

- `PHARMA_STORAGE_BUCKET`: bucket name.
- `PHARMA_STORAGE_ACCESS_KEY_ID`: dedicated service access key with access limited to this bucket.
- `PHARMA_STORAGE_SECRET_ACCESS_KEY`: secret for that key.
- `PHARMA_STORAGE_ENDPOINT_URL`: optional S3-compatible endpoint (for example, an R2 endpoint).
- `PHARMA_STORAGE_REGION`: region; defaults to `us-east-1`.
- `PHARMA_STORAGE_PRIVATE_BUCKET_ACK=true`: explicit operator acknowledgement that the bucket is private and public access is blocked.

The API intentionally reports storage as unavailable until bucket name, credentials and the private-bucket acknowledgement are all present. In production, a custom endpoint must use HTTPS.

## Access and file controls

- Upload and delete require an organization writer role.
- Internal downloads require organization membership. Confidential downloads require a writer role.
- Downloads are short-lived signed URLs (120 seconds); no permanent public URL is returned.
- Object keys are random UUIDs under organization/dossier prefixes; original filenames are metadata only.
- Allowed file types: PDF, DOCX, XLSX, CSV and TXT. Maximum upload size: 25 MiB.
- The API computes SHA-256, records upload/download-link/delete events in the organization audit ledger and keeps a soft-deleted metadata record after object deletion.
- The bucket must enforce private access at provider level. The acknowledgement flag is an operator assertion, not an automated audit of bucket policy.
- External partner accounts, guest access, document watermarking, malware scanning and legal-hold retention are not implemented. Do not upload regulated or highly sensitive data until the organization's security review approves the provider, retention, backup and incident-response controls.

## Setup checklist

1. Create a dedicated private bucket and block public access at the provider.
2. Create a least-privilege service credential scoped to that bucket (object read/write/delete only).
3. Add the environment variables to the Render backend service.
4. Redeploy the backend and verify the vault reports storage configured.
5. Test upload, role-restricted download, temporary link expiry and deletion with non-production documents.
