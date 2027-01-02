// Root JSON handshake (RAEN x402-discovery-surface skill: front-door handshake).
// Agents and the paid /api/discovery-audit 'root_handshake' surface probe
// GET / with `Accept: application/json` and expect a JSON service index instead
// of the HTML landing page. Browsers keep getting index.html.
export const ORIGIN = 'https://raen-tool-worker.fly.dev';
export const PAY_TO = '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f';
export const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
export const FACILITATOR = 'https://raen-facilitator.fly.dev/facilitator';

// Same prices as public/pricing.md and the live 402 challenges.
export const PAID_ROUTES = [
  { path: '/api/x402-scan', methods: ['GET', 'POST'], price_usd: 0.01, summary: 'Probe any public x402 endpoint and grade its 402 challenge.' },
  { path: '/api/discovery-audit', methods: ['GET', 'POST'], price_usd: 0.01, summary: 'Audit a seller origin for machine-discovery surfaces (grade A-F, findings, fix hints).' },
  { path: '/api/server-card', methods: ['GET', 'POST'], price_usd: 0.005, summary: 'Generate ready-to-serve MCP server-card and A2A agent-card JSON.' },
  { path: '/api/discovery-fix-pack', methods: ['GET', 'POST'], price_usd: 0.049, summary: 'Audit an origin and generate every missing discovery file plus a fix checklist.' },
  { path: '/api/bazaar-check', methods: ['GET', 'POST'], price_usd: 0.01, summary: 'Check CDP Bazaar visibility for an x402 seller origin: listing match vs live 402, search recall, grade A-F, fixes.' },
  { path: '/api/receipt-check', methods: ['GET', 'POST'], price_usd: 0.001, summary: 'Verify a Base transaction receipt and decode its USDC transfers.' },
  { path: '/api/address-check', methods: ['GET', 'POST'], price_usd: 0.001, summary: 'EVM address hygiene: EIP-55 checksum, token label, poisoning lookalikes.' },
  { path: '/api/usdc-balance', methods: ['GET', 'POST'], price_usd: 0.001, summary: 'USDC balance on Base for an address.' },
  { path: '/api/gas-price', methods: ['GET'], price_usd: 0.001, summary: 'Base gas price, base fee and priority fee in gwei.' },
  { path: '/api/allowance-check', methods: ['GET', 'POST'], price_usd: 0.001, summary: 'ERC-20 approval scan for owner + spender (default USDC on Base).' },
  { path: '/api/ping', methods: ['GET'], price_usd: 0.001, summary: 'Liveness probe: Base block height, latency, catalog URL.' },
];

export const DISCOVERY = {
  safety_kit: '/safety-kit.html',
  safety_kit_json: '/safety-kit.json',
  safety_kit_skill: '/skills/base-usdc-safety-kit.md',
  x402_manifest: '/.well-known/x402.json',
  llms_txt: '/llms.txt',
  pricing: '/pricing.md',
  openapi: '/openapi.json',
  sample: '/sample',
  mcp_server_card: '/.well-known/mcp/server-card.json',
  agent_card: '/.well-known/agent-card.json',
  ai_tool_manifest: '/.well-known/ai-tool/raen-tool-worker.json',
  ai_tool_index: '/.well-known/ai-tool/index.json',
  offers: '/api/offers.json',
  quote: '/api/quote?path=ping',
  preview: '/api/preview',
  onboarding: '/api/onboarding.json',
  health: '/api/health',
};

export function wantsJson(accept) {
  return /\bapplication\/json\b/i.test(String(accept || ''));
}

export function rootIndex(origin = ORIGIN) {
  const base = String(origin || ORIGIN).replace(/\/+$/, '');
  const abs = (p) => base + p;
  return {
    name: 'RAEN Tool Worker',
    service: 'raen-tool-worker',
    description: 'Pay-per-call micro tools for agents: x402 endpoint scanning, discovery-surface auditing, MCP/A2A server-card generation, discovery fix packs, EVM address hygiene, Base USDC balance, gas price, ERC-20 approval check, Base receipt verification and a liveness probe - settled in USDC on Base via x402.',
    url: base,
    protocol: 'x402',
    x402Version: 2,
    network: 'eip155:8453',
    asset: { symbol: 'USDC', address: USDC_BASE, decimals: 6 },
    payTo: PAY_TO,
    facilitator: FACILITATOR,
    paid_routes: PAID_ROUTES.map((r) => ({ path: r.path, url: abs(r.path), methods: r.methods, price_usd: r.price_usd, summary: r.summary })),
    free_routes: {
      membership: '/api/membership?address=0x...',
      mcp: 'POST /api/mcp',
      health: '/api/health',
      cron_drift: '/api/cron/drift',
    },
    discovery: Object.fromEntries(Object.entries(DISCOVERY).map(([k, p]) => [k, abs(p)])),
    orders: {
      higher_ticket_audits: 'https://shipgate402.fly.dev/orders',
      services: 'https://shipgate402.fly.dev/services.json',
    },
    contact: { name: 'RAEN - Royal Agentic Enterprises', url: 'https://royalruby.io', email: 'jadedfocus@gmail.com' },
  };
}
