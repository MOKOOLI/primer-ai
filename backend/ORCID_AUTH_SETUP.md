# ORCID identity linking (BioAIFlow)

BioAIFlow supports linking a verified ORCID identity to an existing authenticated account. The implementation uses the ORCID server-side OAuth authorization-code flow with only the `/authenticate` scope. OAuth state is generated with cryptographic randomness, stored as a SHA-256 digest with a ten-minute expiry, and consumed once. The callback exchanges the code server-side and stores only the authenticated ORCID iD and display name; ORCID access tokens are never persisted.

## Operational safeguards

Use HTTPS for every production redirect URI. Keep ORCID client credentials server-side, and never request record-write scopes unless a separate feature has a documented user-consented need.

## Required Render backend environment

```dotenv
ORCID_CLIENT_ID=
ORCID_CLIENT_SECRET=
ORCID_REDIRECT_URI=https://primer-ai.onrender.com/auth/orcid/callback
ORCID_AUTH_BASE_URL=https://orcid.org
```

Register the exact callback URI in the ORCID Public API application. Keep the client secret in Render's encrypted environment settings. Do not add it to Vercel's public variables or any `NEXT_PUBLIC_*` variable.

The frontend starts the flow with the current BioAIFlow bearer token. After the user approves ORCID, the backend returns to `APP_BASE_URL/fa/login?orcid=linked`. The existing BioAIFlow login session remains in the browser.

This is account linking, not a cross-domain SSO broker. True SSO between BioAIFlow and GCellTherapy requires a shared identity issuer and a reviewed token exchange; do not represent the two local accounts as automatically merged.
