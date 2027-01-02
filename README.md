# RAEN Tool Worker

Serverless pay-per-call tools built on `@agentcash/router` (x402). No fleet, no machines:
one Vercel project serves everything.

Live: https://raen-tool-worker.fly.dev

## Routes

| Route | Auth | Price | What it does |
|---|---|---|---|
| `GET /api/health` | open | free | liveness |
| `GET /api/ping` | x402 | $0.001 | liveness probe + Base block height + latency |
| `GET/POST /api/usdc-balance` | x402 | $0.001 | USDC balance on Base for an address (atomic + decimal + block) |
| `GET /api/gas-price` | x402 | $0.001 | Base gas price, base fee and priority fee in gwei + block |
| `GET/POST /api/allowance-check` | x402 | $0.001 | ERC-20 approval scan: allowance(owner, spender), default USDC on Base |
| `GET/POST /api/address-check` | x402 | $0.001 | EVM address hygiene: checksum, homoglyph/invisible chars, token labels, poisoning lookalikes |
| `GET/POST /api/receipt-check` | x402 | $0.001 | verify a Base tx receipt: status, decoded USDC transfers, x402 settlement flag |
| `GET/POST /api/x402-scan` | x402 | $0.01 | probe any public x402 endpoint and grade its 402 (defects, accepts, network/asset/payee checks) |
| `GET/POST /api/discovery-audit` | x402 | $0.01 | audit a public seller origin for x402 machine-discovery surfaces (x402 manifest, llms.txt, pricing.md, sample, openapi, MCP server card, A2A agent card, ai-tool manifest, root JSON) → per-surface pass/fail, grade A-F, findings + fix hints |
| `GET/POST /api/server-card` | x402 | $0.005 | generate ready-to-serve `/.well-known/mcp/server-card.json` + `/.well-known/agent-card.json` JSON from url, name, optional tools |
| `GET/POST /api/discovery-fix-pack` | x402 | $0.049 | audit an origin, then generate every missing discovery file (MCP server card, A2A agent card, pricing.md, llms.txt, sample.json) + ordered fix checklist |
| `GET/POST /api/bazaar-check` | x402 | $0.01 | check CDP Bazaar visibility for an x402 seller origin: lists Bazaar catalog entries, probes each listing against its live 402 (amount/payTo match), tests Bazaar search recall, returns grade A-F, findings and fixes |
| `GET /api/membership` | open | free | RAEN NFT membership check |
| `GET /openapi.json`, `/llms.txt`, `/pricing.md`, `/sample`, `/.well-known/mcp/server-card.json`, `/.well-known/agent-card.json`, `/.well-known/ai-tool/index.json` | open | free | discovery documents |

## Base USDC Safety Kit

Product surface bundling the five read-only Base USDC checks for agents ($0.001 each, $0.005 total):

- Landing page: `/safety-kit.html`
- Machine-readable kit definition: `/safety-kit.json` (every check, input, price, return fields, decision rule, live example response)
- Agent skill (Markdown + YAML frontmatter): `/skills/base-usdc-safety-kit.md`
- Checks: `address-check` (poisoning lookalikes) → `usdc-balance` → `gas-price` → `allowance-check` → `receipt-check`
- Tests: `test/safety-kit.test.mjs` asserts the kit matches the live CATALOG routes/prices/output fields and that each route returns a canonical 402 at 1000 atomic USDC.

## OpenSea tool directory (ERC-8257)

- Manifest: `/.well-known/ai-tool/raen-address-guard.json` (static file in `public/`, origin-bound to this domain)
- Registered onchain in ToolRegistry `0x265BB2DBFC0A8165C9A1941Eb1372F349baD2cf1` (Base)
- Tool ID 1079, tx `0xb88b5b52…9337b`, creator `0xfbc0eb7811d477e55261d956df39f0046e192240` (the signing wallet)
- Re-register after changing the manifest hash:
  `PRIVATE_KEY=… RPC_URL=https://base.publicnode.com npx -y @opensea/tool-sdk register --metadata <manifest-url> --network base -y`

## Deploy

Live host is Fly.io (app `raen-tool-worker`, region `iad`; see `fly.toml`):

```bash
unset FLY_API_TOKEN
flyctl deploy --remote-only --yes
```

`vercel.json` (rewrites `/openapi.json`, `/llms.txt`, `/sample`) is kept for the legacy
Vercel project; the Fly server (`server.mjs`) serves `public/` statically and aliases
`/sample` to `/sample.json`.

Env (Vercel project settings): `EVM_PAYEE_ADDRESS` (canonical treasury), `CDP_API_KEY_ID`,
`CDP_API_KEY_SECRET` (x402 facilitator — the try3 pair from `~/.cdp/env/` is installed and
works), optional `BASE_RPC_URL`, `SOLANA_PAYEE_ADDRESS`, `MPP_SECRET_KEY`, `MPP_CURRENCY`.

`BASE_URL` is auto-derived on Vercel; set it for local runs.

## Settlement proof

2026-12-17: first settled x402 payment through this stack. Payer `0xfbc0…2240` paid
`GET /api/address-check` 0.001 USDC to the canonical treasury. Onchain tx
`0x510327bf0795127c0b5441fddacf2613a3a0edb2ef3c8a36ebbc3b25846dbcca` (Base, block
71440802): USDC transfer 0.001 from `0xfbc0…2240` to `0x9b8a…f72f`, HTTP 200 with the
address-check result.

## Local dev / test

```bash
npm install
npm test          # node --test (includes test/safety-kit.test.mjs)
npm run dev       # http://localhost:3000
```

## Version pinning

`@x402/*` packages are pinned to 2.17.0 via `overrides`: 2.34.0 made `origin` mandatory
in `createSIWxResourceServerExtension`, which `@agentcash/router@1.20.0` does not pass,
and every paid route 500s.
