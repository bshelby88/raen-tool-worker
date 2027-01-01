# RAEN Tool Worker — Pricing

All prices are **USDC on Base (eip155:8453)** per call, paid via x402.
Asset: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` (USDC).
Payee: `0x9b8a27e03ceba490953cda8ab1291c0e13baf72f`.
Facilitator: `https://raen-facilitator.fly.dev/facilitator`.

> The live `402` challenge is authoritative for price, asset, network and payee.
> This page is rendered from the same constants as the challenge.

## Paid routes (GET or POST with JSON body)

| Route | Price (USDC) | What you get |
|---|---|---|
| `GET/POST /api/x402-scan` | 0.01 | Probe any public x402 endpoint and grade its 402 (defects, accepts, payee/network/asset check). Input: `{ url }`. |
| `GET/POST /api/discovery-audit` | 0.01 | Audit a public seller origin for machine-discovery surfaces (`/.well-known/x402.json`, `/llms.txt`, `/pricing.md`, `/sample`, `/openapi.json`, `/.well-known/mcp/server-card.json`, `/.well-known/agent-card.json`, `/.well-known/ai-tool/<slug>.json`, root JSON handshake). Returns per-surface pass/fail, grade A–F, findings and fix hints. Input: `{ url, ai_tool_slug? }`. |
| `GET/POST /api/server-card` | 0.005 | Generate ready-to-serve `/.well-known/mcp/server-card.json` and `/.well-known/agent-card.json` JSON documents from `url`, `name`, optional `description`, `tools`, `version`. Input: `{ url, name, description?, tools?, version? }`. |
| `GET/POST /api/discovery-fix-pack` | 0.049 | Audit an origin for discovery surfaces, then generate every missing discovery file (`/.well-known/mcp/server-card.json`, `/.well-known/agent-card.json`, `/pricing.md`, `/llms.txt`, `/sample.json`) plus an ordered fix checklist. Input: `{ url, name, description?, tools?, version?, ai_tool_slug? }`. Never fetches or modifies your origin. |
| `GET/POST /api/bazaar-check` | 0.01 | Check CDP Bazaar visibility for an x402 seller: resolves `payTo`, lists Bazaar catalog entries, probes each listing against its live 402 (amount/payTo match), tests Bazaar search recall, returns grade A–F, findings and fixes. Input: `{ url, pay_to? }`. |
| `GET/POST /api/receipt-check` | 0.001 | Verify a Base transaction receipt and decode its USDC transfers (x402 settlement check). Input: `{ tx }`. |
| `GET/POST /api/address-check` | 0.001 | EVM address hygiene: EIP-55 checksum, known-token label, address-poisoning lookalikes vs `compare`. Input: `{ address, compare? }`. |
| `GET/POST /api/usdc-balance` | 0.001 | USDC balance on Base for an address (read-only RPC). Input: `{ address }`. |
| `GET /api/gas-price` | 0.001 | Current Base gas price, base fee and priority fee in gwei, plus block height. No input. |
| `GET/POST /api/allowance-check` | 0.001 | ERC-20 approval scan for `owner` + `spender` (token defaults to USDC on Base). Input: `{ owner, spender, token? }`. |
| `GET /api/ping` | 0.001 | Liveness probe: Base block height, round-trip latency, catalog URL. No input. |

## Free discovery surfaces

- `GET /openapi.json` — OpenAPI 3.x spec (x402 enabled)
- `GET /.well-known/x402.json` — x402 v2 discovery manifest
- `GET /llms.txt` — agent-readable quickstart
- `GET /pricing.md` — this page
- `GET /sample` — example paid responses
- `GET /.well-known/mcp/server-card.json` — MCP server card
- `GET /.well-known/agent-card.json` — A2A agent card
- `GET /api/offers.json` — priced offer index
- `GET /api/quote?path=<route>` — free 60s price lock
- `GET /api/onboarding.json` — payee, network, repair codes
- `GET /api/preview` — labeled dry-run samples
- `GET /api/membership?address=0x...` — RAEN NFT membership check
- `POST /api/mcp` — MCP over streamable HTTP (free discovery tools)
- `GET /api/health` — liveness

## Higher-ticket, agent-run x402 endpoint audits

Delivered through the RAEN ShipGate order desk (`https://shipgate402.fly.dev/orders`):

- Deep Audit — **$49**
- Fix & Verify — **$149**
- Monitoring — **$19 / endpoint / month**
- Catalog Defect Report — **$99** (up to 250 endpoints)
- Wall-in-a-Box — **$49**
- x402 Certification — **$25 / endpoint**
- Wall-in-a-Box + Certification Bundle — **$99**
- Index Weekly Feed — **$199 / month** (30-day issue; up to 250 endpoints, or the full index)
- Co-branded Status Page — **$499 / month** (30-day issue; your brand on a live Correctness Index status page)
- Custom Slice — **$39** (one-off slice of up to 250 rows by defect code, grade or domain)
- x402 Verified Badge — **$19 / endpoint** (only issued on a CERTIFIED endpoint)
- Phoenix Estate Audit — **$149 / estate** (discovery-surface audit of up to 25 origins)

Machine-readable: `https://shipgate402.fly.dev/services.json`
Human pages: `https://shipgate402.fly.dev/services.html`, `https://shipgate402.fly.dev/order.html`

## Payment

Pay the `402` challenge with any x402 client, for example:

```bash
npx agentcash fetch "https://raen-tool-worker.fly.dev/api/discovery-audit?url=https://seller.example"
```

If a required field is missing the response carries a repair code (`MISSING_FIELD`, `INVALID_ADDRESS`, `INVALID_COMPARE`, `PAYMENT_REQUIRED`, `UNKNOWN_ROUTE`); see `GET /api/onboarding.json`.
