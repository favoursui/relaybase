# Relaybase

On-chain events. Delivered anywhere.

Next.js frontend for the Relaybase event delivery infrastructure.

## Development

Node.js 22 is required. Copy .env.example to .env.local, run npm install, then npm run dev. Run the backend separately and configure its CORS_ORIGINS and AUTH_ORIGIN for the frontend origin.

The API client uses the NestJS API contract and keeps wallet tokens in memory. The Adena adapter uses AddEstablish, GetAccount, SignArbitrary and DoContract. See https://docs.adena.app/integrations/ and https://github.com/onbloc/adena-wallet/pull/931. The installed extension must support SignArbitrary.

Set the verified deployed realm paths and measured transaction fees before enabling on-chain writes. The initial UI and integrations require live verification; no fake production metrics or placeholder contract calls are provided.

Run npm run typecheck, npm test and npm run build. CI publishes a resolved lockfile for review; the lockfile itself is not yet committed.

[Backend](https://github.com/favoursui/relaybase-backend) | [Contracts](https://github.com/favoursui/relaybase-contracts)
