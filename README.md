# Relaybase

On-chain events. Delivered anywhere.

Next.js frontend for the Relaybase event delivery infrastructure.

## Development

Node.js 22 is required. Copy .env.example to .env.local, run npm ci, then npm run dev. Run the backend separately and configure its CORS_ORIGINS and AUTH_ORIGIN for the frontend origin. Set the backend GNO_CHAIN_ID and frontend NEXT_PUBLIC_GNO_CHAIN_ID to the same network (the examples use onyx-1). NEXT_PUBLIC_API_ORIGIN is the backend origin without a path.

The frontend includes a wallet login and authenticated console with analytics, project registration, monitor creation and lifecycle controls, webhook configuration, event inspection, delivery history, replay and API key management. Metrics come from the backend. The public documentation lives at /docs and the console at /app. Existing /dashboard links redirect to the console.

The API client keeps wallet tokens in memory. The Adena adapter uses AddEstablish, GetAccount, SignArbitrary and DoContract. See https://docs.adena.app/integrations/ and https://github.com/onbloc/adena-wallet/pull/1004. Use Adena 1.24 or a compatible version that signs the Gno sign-data format with a purpose and browser origin. No token or secret is persisted in browser storage.

Set the verified deployed realm paths before enabling on-chain writes. Adena prepares the transaction fee for user review; the app does not pass unsupported gas fields. Wallet account and network are checked before signing. Submitted transactions may take time to appear in indexed project data. Refresh after confirmation. Endpoint URLs and secrets must be provided only to the backend. New secrets and API keys are shown once.

Run npm run typecheck, npm test and npm run build. The dependency lockfile is checked in and CI uses npm ci. Wallet adapter tests use mocked extension and API responses. Live wallet interoperability and delivery to a real HTTPS receiver require a configured deployment.

[Backend](https://github.com/favoursui/relaybase-backend) | [Contracts](https://github.com/favoursui/relaybase-contracts)
