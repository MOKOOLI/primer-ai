# BioAIFlow payment integration plan

**Status:** architecture and implementation checklist only. No payment provider is currently connected and no payment is accepted by the application.

## 1. Iranian card gateway

Initial candidate: **Zarinpal**, subject to merchant onboarding, eligibility, and approval for the BioAIFlow business and domain.

Required onboarding:
- Create and verify the merchant account.
- Complete the provider's identity/business verification and obtain the merchant ID.
- Confirm settlement bank account, business category, refund policy, and required legal pages.
- Obtain production and (if available) sandbox credentials.

Backend flow (FastAPI on Render):
1. Authenticated user selects a server-defined plan. Never accept the amount or plan entitlements from the browser as authoritative.
2. Backend creates a pending order with a random internal ID, user ID, plan ID, amount in the canonical currency, expiry, and provider.
3. Backend requests a payment authority from the gateway and stores the authority against that order.
4. Browser is redirected to the provider's hosted checkout page.
5. Callback endpoint validates the returned authority and status, then calls the provider's verify endpoint from the backend using the exact original amount.
6. Only a successful provider verification (and a unique, idempotent reference) can mark the order paid and grant the plan.
7. Duplicate callbacks must return the already-recorded result without granting access twice. Failed, cancelled, expired, and mismatched payments must never activate a plan.

Implementation rules:
- Store amounts in one canonical unit (prefer integer Rial in the gateway adapter); label Toman/Rial clearly in the UI and convert exactly once.
- Keep merchant credentials only in Render secret environment variables. Never expose them through Next.js public variables or client bundles.
- Use HTTPS callbacks, request timeouts, strict response validation, rate limits, audit logs, and reconciliation for payments stuck in pending state.
- Do not trust a browser success URL, query parameter, screenshot, or client-side callback as proof of payment.
- Define refund, cancellation, renewal, tax/invoice, and support policies before enabling paid subscriptions.

Suggested server-side environment variable:
- `ZARINPAL_MERCHANT_ID`

## 2. Trust Wallet / WalletConnect

Recommended connection layer: **Reown AppKit (WalletConnect)** for the existing Next.js frontend. Trust Wallet is a compatible wallet users can select/connect; it is not a payment processor or a custody service.

Before implementation, choose exactly one initial chain and token contract. Evaluate network fees, user familiarity, stablecoin liquidity, token contract authenticity, and operational monitoring. EVM candidates can include Polygon or BNB Smart Chain; do not silently accept a token on a different chain or a similarly named fake token.

Required setup:
- Create a Reown project and obtain its Project ID.
- Configure the exact chain(s), native currency, stablecoin contract address, decimals, and a dedicated receiving address.
- Add the public Reown Project ID as a frontend environment variable (for example, `NEXT_PUBLIC_REOWN_PROJECT_ID`); it is an identifier, not a secret.
- Keep any RPC provider credentials and server-side monitoring credentials in backend secrets.
- Use a dedicated receiving wallet and a documented treasury process. Prefer hardware/multisig custody for treasury funds.

Secure crypto payment flow:
1. Backend creates a pending order with expected chain ID, token contract, exact token amount, receiving address, expiry, and a unique order reference.
2. Reown AppKit connects the user's wallet. The user reviews and signs the transfer in their own wallet.
3. Frontend submits the transaction hash as a hint only.
4. Backend independently checks the transaction/receipt or token Transfer event against a trusted RPC/indexer: correct chain, token contract, recipient, amount, successful execution, and sufficient confirmations/finality.
5. Backend matches the verified transaction to one pending order and marks it paid exactly once. Only then is the subscription activated.
6. Handle underpayments, overpayments, wrong-network transfers, expired orders, duplicate hashes, reorgs, and manual reconciliation explicitly.

Security:
- Never ask for or store a seed phrase, recovery phrase, private key, or wallet password.
- Never place a private key in frontend code, source control, or ordinary application environment variables.
- A connected address is not proof of ownership for account login; use a separate signed challenge (SIWE or equivalent) if wallet-based authentication is later needed.
- Do not treat the wallet UI's success state or a submitted transaction hash as final settlement.
- Clearly disclose that crypto transfers may be irreversible and define a manual refund process.

Suggested configuration names (values must be supplied by the owner):
- `NEXT_PUBLIC_REOWN_PROJECT_ID`
- `CRYPTO_CHAIN_ID`
- `CRYPTO_TOKEN_ADDRESS`
- `CRYPTO_TOKEN_DECIMALS`
- `CRYPTO_RECEIVING_ADDRESS`
- `CRYPTO_RPC_URL` (server-side only)

## 3. Shared billing and entitlement model

Keep payment orders separate from user entitlements:
- Plans define features, limits, duration, and renewal rules.
- Orders record provider, amount, currency/token, status, provider reference, timestamps, and idempotency key.
- Entitlements record which user/organization can access which features and when access expires.
- A payment must not change a plan until verified by its provider adapter.
- Admin tools need searchable payment history, reconciliation status, refund notes, and a tamper-evident audit trail.

## 4. Release gates

Do not switch payments on until all are true:
- Provider account is approved and production credentials are configured.
- Business/legal eligibility for each payment route has been reviewed, including applicable sanctions, financial, tax, consumer-protection, and cryptocurrency rules.
- Sandbox and production smoke tests pass for success, failure, cancellation, duplicate callback, timeout, wrong amount, and replay scenarios.
- Database backup and restore are tested.
- Admin reconciliation and customer support processes are ready.
- Pricing, renewal, cancellation, refund, privacy, and terms pages are published and reviewed.

## Official starting points
- Zarinpal: https://www.zarinpal.com/ and https://www.zarinpal.com/docs/
- Reown / WalletConnect: https://docs.reown.com/appkit/overview
- WalletConnect app integration: https://docs.walletconnect.com/apps
- Trust Wallet WalletConnect guide: https://trustwallet.com/blog/product/como-usar-walletconnect-con-trust-wallet
