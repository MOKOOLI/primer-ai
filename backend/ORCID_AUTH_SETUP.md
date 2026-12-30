# ORCID identity linking and sign-in (BioAIFlow)

BioAIFlow supports two ORCID flows:

1. **Link an ORCID iD:** a user signs in to an existing verified BioAIFlow account, then starts `GET /auth/orcid/start`. The OAuth callback links the immutable ORCID iD to that account.
2. **Sign in with ORCID:** a user starts `GET /auth/orcid/login?lang=fa` (or `lang=en`). This is available only when that ORCID iD was previously linked to a verified BioAIFlow account. After ORCID authenticates the user, the backend issues a random one-time exchange code valid for 60 seconds. The browser exchanges it through `POST /auth/orcid/exchange` and receives the normal BioAIFlow access/refresh tokens. A new user must register by email and link ORCID once before using standalone ORCID sign-in.

The implementation uses the ORCID server-side OAuth authorization-code flow with only the `/authenticate` scope. OAuth state and exchange codes are generated with cryptographic randomness, stored as SHA-256 digests, expire quickly, and are consumed once. ORCID access/refresh tokens are never persisted. The ORCID iD is unique across BioAIFlow accounts.

## Operational safeguards

- Use HTTPS for every production redirect URI.
- Keep ORCID client credentials server-side; never put the client secret in Vercel or any `NEXT_PUBLIC_*` variable.
- Never request ORCID record-write scopes unless a separate feature has a documented, user-consented need.
- ORCID authentication does not provide a verified email address. The current sign-in flow therefore requires an existing linked account with a verified email.
- The short-lived exchange code is not an access token; it is single-use and must be exchanged immediately.

## Required Render backend environment

```dotenv
ORCID_CLIENT_ID=
ORCID_CLIENT_SECRET=
ORCID_REDIRECT_URI=https://primer-ai.onrender.com/auth/orcid/callback
ORCID_AUTH_BASE_URL=https://orcid.org
```

Register the exact callback URI in the ORCID Public API application. Keep the client secret in Render's encrypted environment settings.

## Current scope and SSO

This implements standalone ORCID sign-in for previously linked BioAIFlow accounts. It does not yet make BioAIFlow and GCellTherapy a single-sign-on system. Cross-domain SSO requires a dedicated identity issuer, registered clients, PKCE/state/nonce validation, short-lived authorization codes, audience-bound tokens, account-linking rules, and a separate PCELL relying-party integration. Do not treat matching email addresses as proof that two local accounts belong to the same person.
