# Relaybase

On-chain events. Delivered anywhere.

Next.js frontend for the Relaybase event delivery infrastructure.

## Development

Node.js 22 is required. Copy .env.example to .env.local, run npm install, then npm run dev. Run the backend separately and configure its CORS_ORIGINS and AUTH_ORIGIN for the frontend origin.

The frontend includes a wallet login and authenticated console with analytics, project registration, monitor creation and lifecycle controls, webhook configuration, event inspection, delivery history, replay and API key management. Metrics come from the backend. The UI is an initial functional implementation, not a final design review.

The API client keeps wallet tokens in memory. The Adena adapter uses AddEstablish, GetAccount, SignArbitrary and DoContract. See https://docs.adena.app/integrations/ and https://github.com/onbloc/adena-wallet/pull/931. The installed extension must support SignArbitrary. No token or secret is persisted in browser storage.

Set the verified deployed realm paths and measured transaction fees before enabling on-chain writes. Submitted transactions may take time to appear in indexed project data. Refresh after confirmation. Endpoint URLs and secrets must be provided only to the backend. New secrets and API keys are shown once.

Run npm run typecheck, npm test and npm run build. CI publishes a resolved lockfile for review; the lockfile itself is not yet committed. Live wallet interoperability, visual QA and full end-to-end testing remain required.

[Backend](https://github.com/favoursui/relaybase-backend) | [Contracts](https://github.com/favoursui/relaybase-contracts)
