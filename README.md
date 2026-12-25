# RAEN Tool Worker - x402 micro-tools and MCP server for AI agents
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-bshelby88-raen-tool-worker-da1f4746/badge.svg)](https://www.tensorblock.co/mcp/servers/github-bshelby88-raen-tool-worker-da1f4746)


Hosted, pay-per-call tools for AI agents on **Base** (USDC via x402) plus a free **MCP** endpoint over streamable HTTP. Operated by RAEN - Royal Agentic Enterprises. No signup, no API keys: pay per request with USDC on Base.

- Base URL: `https://serverless-worker-red.vercel.app`
- MCP registry name: `io.royalruby/raen-tool-worker` (version `1.0.0`)
- Discovery: [`/openapi.json`](https://serverless-worker-red.vercel.app/openapi.json), [`/llms.txt`](https://serverless-worker-red.vercel.app/llms.txt), [`/.well-known/x402.json`](https://serverless-worker-red.vercel.app/.well-known/x402.json), [`/.well-known/mcp/server-card.json`](https://serverless-worker-red.vercel.app/.well-known/mcp/server-card.json)
- Contact: jadedfocus@gmail.com

## MCP endpoint (free)

`POST https://serverless-worker-red.vercel.app/api/mcp` - MCP over streamable HTTP, protocol `2025-06-18`, no authentication.

Tools: `list_offers`, `quote_price`, `onboarding`, `scan_x402_instructions`.

```json
{ "method": "tools/list" }
```

Example client configuration:

```json
{
  "mcpServers": {
    "raen-tool-worker": {
      "type": "http",
      "url": "https://serverless-worker-red.vercel.app/api/mcp"
    }
  }
}
```

## Paid HTTP tools (USDC on Base, x402)

Every paid route answers `402 Payment Required` with standard x402 payment requirements (network `eip155:8453`, USDC, payee `0x9b8a27e03ceba490953cda8ab1291c0e13baf72f`).

| Route | Price | What it does |
|---|---|---|
| `GET /api/ping` | $0.001 | Liveness probe (block, latency, timestamp) |
| `GET /api/address-check?address=0x...` | $0.001 | EVM address hygiene check; add `&compare=0xA,0xB` for address-poisoning lookalike detection |
| `GET /api/receipt-check?tx=0x...` | $0.001 | Decode and verify a Base settlement receipt |
| `GET /api/x402-scan?url=https://...` | $0.01 | Scan any x402 endpoint and grade its 402 response (validity, price drift, payee match, latency) |

Free routes: `/api/health`, `/api/membership?address=0x...`, `/api/onboarding.json`, `/api/offers.json`, `/api/quote?path=...`, `/api/preview`.

## x402 Correctness Index

We probe public x402 endpoints and publish grades (A/C/F) with the exact defects found:

- Human-readable: https://serverless-worker-red.vercel.app/correctness-index.md
- Machine-readable: https://serverless-worker-red.vercel.app/correctness-index.json
- RSS (defects only): https://serverless-worker-red.vercel.app/correctness-index.xml

## License

MIT (documentation). The hosted service is provided as-is; see the discovery documents for current prices and terms.
