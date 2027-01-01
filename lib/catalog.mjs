// Single source of truth for what this worker sells.
// Keep in sync with the .paid(...) registrations in routes.mjs.
export const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bda02913';
export const NETWORK = 'eip155:8453';

export const CATALOG = [
  {
    path: 'ping',
    method: 'GET',
    price: '0.001',
    summary: 'Liveness probe: current Base block height, round-trip latency, catalog URL.',
    input: {},
    output: ['status', 'block', 'latency_ms', 'catalog_url', 'ts'],
  },
  {
    path: 'address-check',
    method: 'GET',
    price: '0.001',
    summary: 'Check an EVM address before sending USDC: EIP-55 checksum, known-token label, address-poisoning lookalikes vs &compare=.',
    input: { address: 'string (required)', compare: 'string (optional, comma-separated)' },
    output: ['input', 'valid', 'checksummed', 'label', 'issues', 'compare'],
  },
  {
    path: 'address-check',
    method: 'POST',
    price: '0.001',
    summary: 'Same as GET, JSON body { address, compare? }.',
    input: { address: 'string (required)', compare: 'string (optional)' },
    output: ['input', 'valid', 'checksummed', 'label', 'issues', 'compare'],
  },
  {
    path: 'receipt-check',
    method: 'GET',
    price: '0.001',
    summary: 'Verify a Base tx receipt and decode its USDC transfers (x402 settlement check).',
    input: { tx: 'string (required, 0x + 64 hex)' },
    output: ['found', 'tx', 'status', 'block', 'from', 'to', 'usdc_transfers', 'is_x402_settlement'],
  },
  {
    path: 'receipt-check',
    method: 'POST',
    price: '0.001',
    summary: 'Same as GET, JSON body { tx }.',
    input: { tx: 'string (required)' },
    output: ['found', 'tx', 'status', 'block', 'from', 'to', 'usdc_transfers', 'is_x402_settlement'],
  },
  {
    path: 'x402-scan',
    method: 'GET',
    price: '0.01',
    summary: 'Probe any public x402 endpoint and grade its 402: defects, accepts, payee/network/asset check.',
    input: { url: 'string (required, public http(s))' },
    output: ['url', 'method_used', 'defects', 'accepts', 'status', 'latency_ms', 'grade', 'meaning', 'next_step'],
  },
  {
    path: 'x402-scan',
    method: 'POST',
    price: '0.01',
    summary: 'Same as GET, JSON body { url }.',
    input: { url: 'string (required)' },
    output: ['url', 'method_used', 'defects', 'accepts', 'status', 'latency_ms', 'grade', 'meaning', 'next_step'],
  },
  {
    path: 'usdc-balance',
    method: 'GET',
    price: '0.001',
    summary: 'USDC balance on Base for an address (read-only RPC): balance_atomic, balance_usdc, block.',
    input: { address: 'string (required, EVM address)' },
    output: ['address', 'network', 'token', 'token_symbol', 'balance_atomic', 'balance_usdc', 'block', 'ts'],
  },
  {
    path: 'usdc-balance',
    method: 'POST',
    price: '0.001',
    summary: 'Same as GET, JSON body { address }.',
    input: { address: 'string (required, EVM address)' },
    output: ['address', 'network', 'token', 'token_symbol', 'balance_atomic', 'balance_usdc', 'block', 'ts'],
  },
  {
    path: 'gas-price',
    method: 'GET',
    price: '0.001',
    summary: 'Current Base gas price, base fee and priority fee in gwei, plus block height.',
    input: {},
    output: ['network', 'block', 'gas_price_wei', 'gas_price_gwei', 'base_fee_wei', 'base_fee_gwei', 'priority_fee_wei', 'priority_fee_gwei', 'ts'],
  },
  {
    path: 'allowance-check',
    method: 'GET',
    price: '0.001',
    summary: 'ERC-20 approval scan for owner + spender (token defaults to USDC on Base): allowance_atomic, allowance, unlimited.',
    input: { owner: 'string (required)', spender: 'string (required)', token: 'string (optional, default USDC on Base)' },
    output: ['owner', 'spender', 'token', 'token_symbol', 'network', 'allowance_atomic', 'allowance', 'unlimited', 'block', 'ts'],
  },
  {
    path: 'allowance-check',
    method: 'POST',
    price: '0.001',
    summary: 'Same as GET, JSON body { owner, spender, token? }.',
    input: { owner: 'string (required)', spender: 'string (required)', token: 'string (optional)' },
    output: ['owner', 'spender', 'token', 'token_symbol', 'network', 'allowance_atomic', 'allowance', 'unlimited', 'block', 'ts'],
  },
  {
    path: 'discovery-audit',
    method: 'GET',
    price: '0.01',
    summary: 'Audit a public seller origin for x402 machine-discovery surfaces (x402 manifest, llms.txt, pricing.md, sample, openapi, MCP server card, A2A agent card, ai-tool manifest, root JSON handshake): per-surface pass/fail, grade A-F, findings and fix hints.',
    input: { url: 'string (required, public http(s) origin)', ai_tool_slug: 'string (optional)' },
    output: ['url', 'origin', 'grade', 'pass', 'total', 'mandatory_pass', 'mandatory_total', 'summary', 'meaning', 'next_step', 'surfaces', 'findings', 'grading_rubric'],
  },
  {
    path: 'discovery-audit',
    method: 'POST',
    price: '0.01',
    summary: 'Same as GET, JSON body { url, ai_tool_slug? }.',
    input: { url: 'string (required)', ai_tool_slug: 'string (optional)' },
    output: ['url', 'origin', 'grade', 'pass', 'total', 'mandatory_pass', 'mandatory_total', 'summary', 'meaning', 'next_step', 'surfaces', 'findings', 'grading_rubric'],
  },
  {
    path: 'server-card',
    method: 'GET',
    price: '0.005',
    summary: 'Generate ready-to-serve /.well-known/mcp/server-card.json and /.well-known/agent-card.json JSON documents for an x402 seller origin.',
    input: { url: 'string (required)', name: 'string (required)', description: 'string (optional)', tools: 'string (optional, comma-separated)', version: 'string (optional)' },
    output: ['name', 'origin', 'mcp_server_card', 'agent_card', 'serve_at', 'verify_with', 'notes'],
  },
  {
    path: 'server-card',
    method: 'POST',
    price: '0.005',
    summary: 'Same as GET, JSON body { url, name, description?, tools?, version? }.',
    input: { url: 'string (required)', name: 'string (required)', description: 'string (optional)', tools: 'string or string[] (optional)', version: 'string (optional)' },
    output: ['name', 'origin', 'mcp_server_card', 'agent_card', 'serve_at', 'verify_with', 'notes'],
  },
  {
    path: 'discovery-fix-pack',
    method: 'GET',
    price: '0.049',
    summary: 'Audit a public seller origin for x402 discovery surfaces, then generate every missing discovery file (MCP server card, A2A agent card, pricing.md, llms.txt, sample.json) plus an ordered fix checklist.',
    input: { url: 'string (required, public http(s) origin)', name: 'string (required)', description: 'string (optional)', tools: 'string (optional)', version: 'string (optional)', ai_tool_slug: 'string (optional)' },
    output: ['ok', 'spec', 'generated_at', 'name', 'origin', 'audit_summary', 'files', 'checklist', 'verify_with', 'notes'],
  },
  {
    path: 'discovery-fix-pack',
    method: 'POST',
    price: '0.049',
    summary: 'Same as GET, JSON body { url, name, description?, tools?, version?, ai_tool_slug? }.',
    input: { url: 'string (required)', name: 'string (required)', description: 'string (optional)', tools: 'string or string[] (optional)', version: 'string (optional)', ai_tool_slug: 'string (optional)' },
    output: ['ok', 'spec', 'generated_at', 'name', 'origin', 'audit_summary', 'files', 'checklist', 'verify_with', 'notes'],
  },
  {
    path: 'bazaar-check',
    method: 'GET',
    price: '0.01',
    summary: 'Check CDP Bazaar visibility for an x402 seller origin: resolves payTo, lists Bazaar catalog entries, probes each listing against its live 402 (amount/payTo), tests Bazaar search recall, grades A-F with findings and fixes.',
    input: { url: 'string (required, public http(s) origin or endpoint)', pay_to: 'string (optional, 0x + 40 hex)' },
    output: ['ok', 'spec', 'url', 'origin', 'checked_at', 'pay_to', 'pay_to_source', 'manifest', 'live_probe', 'catalog_total_reported', 'listings', 'other_host_listings', 'search', 'grade', 'pass', 'total', 'summary', 'meaning', 'next_step', 'findings', 'notes'],
  },
  {
    path: 'bazaar-check',
    method: 'POST',
    price: '0.01',
    summary: 'Same as GET, JSON body { url, pay_to? }.',
    input: { url: 'string (required)', pay_to: 'string (optional)' },
    output: ['ok', 'spec', 'url', 'origin', 'checked_at', 'pay_to', 'pay_to_source', 'manifest', 'live_probe', 'catalog_total_reported', 'listings', 'other_host_listings', 'search', 'grade', 'pass', 'total', 'summary', 'meaning', 'next_step', 'findings', 'notes'],
  },
];

export function payee() {
  return process.env.EVM_PAYEE_ADDRESS ?? '';
}

// Machine-readable 402 failure repair codes (TIFFANY INNOVATION 71/77).
export const REPAIR_CODES = {
  MISSING_FIELD: 'A required input is absent. Read /api/offers.json for required fields, then retry.',
  INVALID_ADDRESS: 'The address is not a valid EVM hex address (0x + 40 hex chars).',
  INVALID_COMPARE: 'compare must be comma-separated EVM addresses (max 10).',
  PAYMENT_REQUIRED: 'No valid payment attached. GET /api/quote?path=<route> for the live price, then pay the 402 challenge.',
  UNKNOWN_ROUTE: 'No such route. GET /api/offers.json for the live catalog.',
};

export function repair(code) {
  return { code, hint: REPAIR_CODES[code] ?? 'Unknown error.' };
}
