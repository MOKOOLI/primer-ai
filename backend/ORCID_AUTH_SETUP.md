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

## First-party GCellTherapy SSO broker

The backend also exposes a first-party authorization-code broker for the registered PCELL web client. PCELL starts a browser flow at BioAIFlow's bilingual login page; after the user authenticates by email, Google, or a previously linked ORCID iD, the browser requests a short-lived authorization code. The code is hashed at rest, bound to the exact PCELL callback and a PKCE S256 challenge, expires after two minutes, and is consumed once. PCELL exchanges it server-to-server using its client secret and verifier. The resulting HS256 identity token is audience-bound to the PCELL client, contains a nonce, and expires after five minutes. PCELL validates it and issues its own eight-hour HttpOnly session cookie. No BioAIFlow bearer or refresh token is copied to PCELL.

Configure these **server-only** values in Render for the BioAIFlow API:

```dotenv
SSO_PCEL_CLIENT_ID=pcell-web
SSO_PCEL_CLIENT_SECRET=
SSO_PCEL_REDIRECT_URI=https://gcelltherapy.ir/api/auth/sso/callback
SSO_TOKEN_SECRET=
SSO_ISSUER_URL=https://primer-ai.onrender.com
```

Configure the matching client and token secrets in Vercel for the PCELL project:

```dotenv
BIOAIFLOW_SSO_API_URL=https://primer-ai.onrender.com
BIOAIFLOW_SSO_SITE_URL=https://bioaiflow.ir
BIOAIFLOW_SSO_ISSUER=https://primer-ai.onrender.com
BIOAIFLOW_SSO_CLIENT_ID=pcell-web
BIOAIFLOW_SSO_CLIENT_SECRET=
BIOAIFLOW_SSO_TOKEN_SECRET=
PCELL_SSO_COOKIE_SECRET=
```

Generate independent high-entropy values for the PCELL client secret, shared ID-token signing secret, and PCELL cookie secret. The client secret and signing secret must match between Render and Vercel. The cookie secret is unique to PCELL. Never place any of these values in source control, chat, or a `NEXT_PUBLIC_*` variable.

The SSO flow deliberately does not merge an existing local Neon Auth account with a BioAIFlow account merely because the email strings match. Existing PCELL local accounts remain available; account migration/linking needs a separate explicit proof-of-control flow. The current central broker is a first-party OAuth2-style integration, not a general-purpose public OpenID Connect provider.
