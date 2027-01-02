import { z } from 'zod';
import { router } from './router.mjs';
import { inspectAddress } from './address.mjs';
import { CATALOG, NETWORK, REPAIR_CODES, USDC_BASE, payee, repair } from './catalog.mjs';
import { verifyReceipt } from './receipt.mjs';
import { checkMembership } from './membership.mjs';
import { scanEndpoint } from './scan.mjs';
import { handleMcp } from './mcp.mjs';
import { allowanceCheck, gasPrice, usdcBalance } from './defi.mjs';
import { discoveryAudit, generateServerCard, generateFixPack } from './discovery.mjs';
import { bazaarCheck } from './bazaar.mjs';

const BASE_RPC = process.env.BASE_RPC_URL ?? 'https://base.publicnode.com';

async function baseBlock() {
  const res = await fetch(BASE_RPC, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }),
  });
  const j = await res.json();
  return Number.parseInt(j.result, 16);
}

// Discovery metadata for the x402 v2 `bazaar` extension. Each paid route
// declares an input example plus an output schema AND a conforming output
// example, so the 402 challenge carries complete discovery metadata (CDP's
// validate API flags a missing bazaar.info.output as advisory).
const PingOutput = z.object({
  status: z.string(),
  block: z.number().nullable(),
  latency_ms: z.number(),
  catalog_url: z.string(),
  ts: z.string(),
});
const PingExample = {
  status: 'alive',
  block: 74906176,
  latency_ms: 180,
  catalog_url: 'https://raen-tool-worker.fly.dev/openapi.json',
  ts: '2026-12-25T04:30:00.000Z',
};

const AddressOutput = z.object({
  input: z.string(),
  valid: z.boolean(),
  checksummed: z.string().nullable(),
  label: z.string().nullable(),
  issues: z.array(z.string()),
  compare: z.array(z.object({
    address: z.string(),
    valid: z.boolean(),
    checksummed: z.string().nullable(),
    lookalike: z.boolean(),
  })),
});
const AddressExample = {
  input: USDC_BASE,
  valid: true,
  checksummed: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  label: 'USDC (Base)',
  issues: [],
  compare: [],
};

const ReceiptOutput = z.object({
  found: z.boolean().optional(),
  tx: z.string().optional(),
  status: z.string().optional(),
  block: z.number().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  usdc_transfers: z.array(z.object({
    token: z.string(),
    from: z.string(),
    to: z.string(),
    amount: z.string(),
    amount_atomic: z.string(),
  })).optional(),
  is_x402_settlement: z.boolean().optional(),
  valid_format: z.boolean().optional(),
  hint: z.string().optional(),
});
const ReceiptExample = {
  found: true,
  tx: '0xce34e205a6e493b9233a75fc7330f1686fa376cad3733c271e1355c9eed9dd82',
  status: 'success',
  block: 74868435,
  from: '0xa32ccda98ba7529705a059bd2d213da8de10d101',
  to: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
  usdc_transfers: [{
    token: 'USDC',
    from: '0xfbc0eb7811d477e55261d956df39f0046e192240',
    to: '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f',
    amount: '0.001000',
    amount_atomic: '1000',
  }],
  is_x402_settlement: true,
};

const ScanOutput = z.object({
  url: z.string(),
  method_used: z.string(),
  defects: z.array(z.string()),
  accepts: z.array(z.record(z.string(), z.unknown())),
  status: z.number().nullable(),
  latency_ms: z.number(),
  content_type: z.string().nullable().optional(),
  x402_version: z.number().optional(),
  n_options: z.number().optional(),
  grade: z.string(),
  meaning: z.string().optional(),
  next_step: z.string().optional(),
  note: z.string().optional(),
});
const ScanExample = {
  url: 'https://raen-tool-worker.fly.dev/api/ping',
  method_used: 'GET',
  defects: [],
  accepts: [{
    scheme: 'exact',
    network: 'eip155:8453',
    amount: '1000',
    asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    payTo: '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f',
  }],
  status: 402,
  latency_ms: 208,
  content_type: 'application/json',
  x402_version: 2,
  n_options: 1,
  grade: 'A',
  meaning: 'clean: well-formed 402, USDC on Base offered, advertised terms plausible',
  next_step: 'Nothing to fix in the 402 itself. Consider the paid deep audit for pricing/payee/discovery review.',
};

router
  .route({ path: 'health', method: 'GET' })
  .unprotected()
  .handler(async () => ({ status: 'ok', service: 'raen-tool-worker' }));

router
  .route({ path: 'ping', method: 'GET' })
  .paid('0.001')
  .description('Check if the RAEN Tool Worker paid API is alive: current Base block height, round-trip latency, catalog URL.')
  .output(PingOutput)
  .outputExample(PingExample)
  .handler(async () => {
    const t0 = Date.now();
    let block = null;
    try { block = await baseBlock(); } catch {}
    return {
      status: 'alive',
      block,
      latency_ms: Date.now() - t0,
      catalog_url: `${process.env.BASE_URL ?? ''}/openapi.json`,
      ts: new Date().toISOString(),
    };
  });

const AddressInput = z.object({
  address: z.string().min(1).describe('EVM address to inspect'),
  compare: z.string().optional().describe('Comma-separated addresses to test for poisoning lookalikes'),
});

const addressCheck = ({ address, compare }) => {
  const compares = (compare ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10);
  return inspectAddress(address, compares);
};

router
  .route({ path: 'address-check', method: 'GET' })
  .paid('0.001')
  .description('Check an EVM wallet address before sending USDC: EIP-55 checksum, known-token label, and address-poisoning lookalike detection against addresses you pass in compare=.')
  .query(AddressInput)
  .inputExample({ address: USDC_BASE })
  .output(AddressOutput)
  .outputExample(AddressExample)
  .handler(async ({ query }) => addressCheck(query));

router
  .route({ path: 'address-check', method: 'POST' })
  .paid('0.001')
  .description('Check an EVM wallet address before sending USDC (POST JSON body { address, compare? }): EIP-55 checksum, known-token label, address-poisoning lookalikes.')
  .body(AddressInput)
  .inputExample({ address: USDC_BASE })
  .output(AddressOutput)
  .outputExample(AddressExample)
  .handler(async ({ body }) => addressCheck(body));

// ---- Buyer-DX layer (free, machine-readable) ------------------------------
// Implements the no-fleet half of Tiffany's INN-69 (onboarding), INN-73/75
// (offer card / live offer index), INN-74 (price-lock quote), INN-76
// (machine buyer sandbox) and INN-71 (repair codes) without touching the
// paid protocol: every paid route keeps its authoritative 402 challenge.

router
  .route({ path: 'onboarding.json', method: 'GET' })
  .unprotected()
  .handler(async () => ({
    service: 'raen-tool-worker',
    how_to_pay: 'Any x402 client: request a paid route, read the 402 challenge, pay it in USDC on Base. Example: npx agentcash fetch <url>',
    payee: payee(),
    network: NETWORK,
    asset: USDC_BASE,
    tools: CATALOG.map((r) => ({
      path: `/api/${r.path}`,
      method: r.method,
      price_usdc: r.price,
      summary: r.summary,
      input: r.input,
    })),
    discovery: ['/openapi.json', '/llms.txt', '/api/offers.json', '/api/quote?path=ping', '/api/preview'],
    repair_codes: REPAIR_CODES,
  }));

router
  .route({ path: 'offers.json', method: 'GET' })
  .unprotected()
  .handler(async () => ({
    generated_at: new Date().toISOString(),
    ttl_seconds: 60,
    payee: payee(),
    network: NETWORK,
    asset: USDC_BASE,
    offers: CATALOG.map((r) => ({
      offer_id: `raen-${r.path}-${r.method.toLowerCase()}`,
      path: `/api/${r.path}`,
      method: r.method,
      price: { amount: r.price, asset: USDC_BASE, recipient: payee(), protocol: 'x402' },
      summary: r.summary,
      input: r.input,
      output: r.output,
    })),
  }));

const QuoteQuery = z.object({
  path: z.string().describe('Route path, e.g. ping or address-check'),
  method: z.string().optional().describe('GET or POST (default GET)'),
});

router
  .route({ path: 'quote', method: 'GET' })
  .unprotected()
  .query(QuoteQuery)
  .handler(async ({ query }) => {
    const method = (query.method ?? 'GET').toUpperCase();
    const want = query.path.replace(/^\/?api\/?/, '').replace(/^\//, '');
    const offer = CATALOG.find((r) => r.path === want && r.method === method);
    if (!offer) return { ok: false, error: repair('UNKNOWN_ROUTE') };
    return {
      ok: true,
      quote_id: `q_${Date.now().toString(36)}`,
      path: `/api/${offer.path}`,
      method: offer.method,
      amount: offer.price,
      asset: USDC_BASE,
      recipient: payee(),
      network: NETWORK,
      expires_in_seconds: 60,
      note: 'Informational price lock. The 402 challenge on the route is the authoritative charge.',
    };
  });

router
  .route({ path: 'preview', method: 'GET' })
  .unprotected()
  .handler(async () => ({
    dry_run: true,
    note: 'Labeled dry-run with fixed sample inputs - no live data, no charge. Real calls return live data after payment.',
    samples: [
      { path: '/api/ping', method: 'GET', input: null, output_shape: { status: 'alive', block: 0, latency_ms: 0, catalog_url: 'string', ts: 'ISO-8601' } },
      {
        path: '/api/address-check',
        method: 'GET',
        input: { address: USDC_BASE, compare: 'optional comma-separated addresses' },
        output: inspectAddress(USDC_BASE, []),
      },
    ],
  }));

const ReceiptQuery = z.object({
  tx: z.string().describe('Base transaction hash (0x + 64 hex)'),
});

router
  .route({ path: 'receipt-check', method: 'GET' })
  .paid('0.001')
  .description('Verify a Base transaction receipt (transaction hash): success or reverted status, block, decoded USDC transfers, and whether it is an x402 payment settlement.')
  .query(ReceiptQuery)
  .inputExample({ tx: ReceiptExample.tx })
  .output(ReceiptOutput)
  .outputExample(ReceiptExample)
  .handler(async ({ query }) => verifyReceipt(query.tx));

router
  .route({ path: 'receipt-check', method: 'POST' })
  .paid('0.001')
  .description('Verify a Base transaction receipt (POST JSON body { tx }): status, block, decoded USDC transfers, x402 payment settlement check.')
  .body(ReceiptQuery)
  .inputExample({ tx: ReceiptExample.tx })
  .output(ReceiptOutput)
  .outputExample(ReceiptExample)
  .handler(async ({ body }) => verifyReceipt(body.tx));

const BalanceInput = z.object({
  address: z.string().describe('EVM wallet address on Base'),
});
const BalanceOutput = z.object({
  address: z.string().nullable().optional(),
  network: z.string().optional(),
  token: z.string().optional(),
  token_symbol: z.string().optional(),
  balance_atomic: z.string().optional(),
  balance_usdc: z.string().optional(),
  block: z.number().nullable().optional(),
  ts: z.string().optional(),
  error: z.string().optional(),
  hint: z.string().optional(),
});
const BalanceExample = {
  address: '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f',
  network: NETWORK,
  token: USDC_BASE,
  token_symbol: 'USDC',
  balance_atomic: '1234567',
  balance_usdc: '1.234567',
  block: 74906176,
  ts: '2026-12-31T01:30:00.000Z',
};

router
  .route({ path: 'usdc-balance', method: 'GET' })
  .paid('0.001')
  .description('Use when an agent needs the USDC balance of an address on Base before paying or quoting: returns balance_atomic and balance_usdc, plus block height.')
  .query(BalanceInput)
  .inputExample({ address: BalanceExample.address })
  .output(BalanceOutput)
  .outputExample(BalanceExample)
  .handler(async ({ query }) => usdcBalance(query.address));

router
  .route({ path: 'usdc-balance', method: 'POST' })
  .paid('0.001')
  .description('Use when an agent needs the USDC balance of an address on Base (POST JSON body { address }): returns balance_atomic and balance_usdc, plus block height.')
  .body(BalanceInput)
  .inputExample({ address: BalanceExample.address })
  .output(BalanceOutput)
  .outputExample(BalanceExample)
  .handler(async ({ body }) => usdcBalance(body.address));

const GasOutput = z.object({
  network: z.string(),
  block: z.number().nullable(),
  gas_price_wei: z.string(),
  gas_price_gwei: z.number(),
  base_fee_wei: z.string(),
  base_fee_gwei: z.number(),
  priority_fee_wei: z.string(),
  priority_fee_gwei: z.number(),
  ts: z.string(),
  error: z.string().optional(),
  hint: z.string().optional(),
});
const GasExample = {
  network: NETWORK,
  block: 74906176,
  gas_price_wei: '120000000',
  gas_price_gwei: 0.12,
  base_fee_wei: '100000000',
  base_fee_gwei: 0.1,
  priority_fee_wei: '20000000',
  priority_fee_gwei: 0.02,
  ts: '2026-12-31T01:30:00.000Z',
};

router
  .route({ path: 'gas-price', method: 'GET' })
  .paid('0.001')
  .description('Use when an agent needs the current Base gas price before sending a transaction: Base gas price, EIP-1559 base fee and suggested priority fee (gas fee) in gwei, plus block height.')
  .output(GasOutput)
  .outputExample(GasExample)
  .handler(async () => gasPrice());

const AllowanceInput = z.object({
  owner: z.string().describe('Token owner (wallet) address'),
  spender: z.string().describe('Address or contract allowed to spend the owner tokens'),
  token: z.string().optional().describe('ERC-20 contract address; defaults to USDC on Base'),
});
const AllowanceOutput = z.object({
  owner: z.string().optional(),
  spender: z.string().optional(),
  token: z.string().optional(),
  token_symbol: z.string().optional(),
  network: z.string().optional(),
  allowance_atomic: z.string().optional(),
  allowance: z.string().optional(),
  unlimited: z.boolean().optional(),
  block: z.number().nullable().optional(),
  ts: z.string().optional(),
  error: z.string().optional(),
  hint: z.string().optional(),
  invalid: z.array(z.string()).optional(),
});
const AllowanceExample = {
  owner: '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f',
  spender: USDC_BASE,
  token: USDC_BASE,
  token_symbol: 'USDC',
  network: NETWORK,
  allowance_atomic: '0',
  allowance: '0.000000',
  unlimited: false,
  block: 74906176,
  ts: '2026-12-31T01:30:00.000Z',
};

router
  .route({ path: 'allowance-check', method: 'GET' })
  .paid('0.001')
  .description('Use before approving or revoking an ERC-20 approval: ERC-20 approval (allowance) scan for owner + spender (token defaults to USDC on Base), returning allowance_atomic, decimal allowance and an unlimited flag.')
  .query(AllowanceInput)
  .inputExample({ owner: AllowanceExample.owner, spender: AllowanceExample.spender })
  .output(AllowanceOutput)
  .outputExample(AllowanceExample)
  .handler(async ({ query }) => allowanceCheck(query.owner, query.spender, query.token));

router
  .route({ path: 'allowance-check', method: 'POST' })
  .paid('0.001')
  .description('Use before approving or revoking an ERC-20 approval (POST JSON body { owner, spender, token? }): ERC-20 approval (allowance) scan returning allowance_atomic, decimal allowance and an unlimited flag.')
  .body(AllowanceInput)
  .inputExample({ owner: AllowanceExample.owner, spender: AllowanceExample.spender })
  .output(AllowanceOutput)
  .outputExample(AllowanceExample)
  .handler(async ({ body }) => allowanceCheck(body.owner, body.spender, body.token));

const MembershipQuery = z.object({
  address: z.string().describe('Wallet address to check for RAEN membership NFTs'),
});

router
  .route({ path: 'membership', method: 'GET' })
  .unprotected()
  .query(MembershipQuery)
  .handler(async ({ query }) => checkMembership(query.address));

router
  .route({ path: 'membership', method: 'POST' })
  .unprotected()
  .body(MembershipQuery)
  .handler(async ({ body }) => checkMembership(body.address));

const ScanInput = z.object({
  url: z.string().describe('Public http(s) URL of an x402 endpoint to probe'),
});

router
  .route({ path: 'x402-scan', method: 'GET' })
  .paid('0.01')
  .description('Scan any public x402 endpoint: probe its 402 response, list defects, and grade it A-F (accepts, payee/network/asset check, latency).')
  .query(ScanInput)
  .inputExample({ url: ScanExample.url })
  .output(ScanOutput)
  .outputExample(ScanExample)
  .handler(async ({ query }) => scanEndpoint(query.url));

router
  .route({ path: 'x402-scan', method: 'POST' })
  .paid('0.01')
  .description('Scan any public x402 endpoint (POST JSON body { url }): probe its 402 response, list defects, grade it A-F.')
  .body(ScanInput)
  .inputExample({ url: ScanExample.url })
  .output(ScanOutput)
  .outputExample(ScanExample)
  .handler(async ({ body }) => scanEndpoint(body.url));

// ---- Discovery-surface audit + server-card generator (x402-discovery-surface) ----
const DiscoveryInput = z.object({
  url: z.string().min(1).describe('Public origin of an x402 seller service, e.g. https://seller.example'),
  ai_tool_slug: z.string().optional().describe('Optional ERC-8257 ai-tool manifest slug to probe'),
});
const DiscoveryOutput = z.object({
  ok: z.boolean(),
  spec: z.string(),
  url: z.string(),
  origin: z.string(),
  checked_at: z.string(),
  grade: z.string(),
  pass: z.number(),
  total: z.number(),
  mandatory_pass: z.number(),
  mandatory_total: z.number(),
  summary: z.string(),
  meaning: z.string(),
  next_step: z.string(),
  surfaces: z.array(z.record(z.string(), z.unknown())),
  findings: z.array(z.record(z.string(), z.unknown())),
}).passthrough();
const DiscoveryExample = {
  ok: true,
  spec: 'raen.discovery-audit/v1',
  url: 'https://seller.example',
  origin: 'https://seller.example',
  checked_at: '2026-12-31T01:30:00.000Z',
  grade: 'B',
  pass: 7,
  total: 9,
  mandatory_pass: 4,
  mandatory_total: 4,
  summary: 'grade B: 7/9 surfaces present (4/4 mandatory)',
  meaning: 'usable: all mandatory discovery surfaces present; one or more recommended surfaces missing',
  next_step: 'Close the 2 recommended finding(s); generate missing card files with /api/server-card ($0.005).',
  surfaces: [{ id: 'x402_manifest', required: true, status: 200, ok: true, path: '/.well-known/x402.json' }],
  findings: [{ code: 'MCP_SERVER_CARD_MISSING', severity: 'warning', surface: 'mcp_server_card' }],
};

router
  .route({ path: 'discovery-audit', method: 'GET' })
  .paid('0.01')
  .description('Audit a public seller origin for x402 machine-discovery surfaces (/.well-known/x402.json, /llms.txt, /pricing.md, /sample, /openapi.json, MCP server card, A2A agent card, ai-tool manifest, root JSON): per-surface pass/fail, grade A-F, findings + fix hints.')
  .query(DiscoveryInput)
  .inputExample({ url: 'https://seller.example' })
  .output(DiscoveryOutput)
  .outputExample(DiscoveryExample)
  .handler(async ({ query }) => discoveryAudit(query.url, { aiToolSlug: query.ai_tool_slug }));

router
  .route({ path: 'discovery-audit', method: 'POST' })
  .paid('0.01')
  .description('Audit a public seller origin for x402 machine-discovery surfaces (POST JSON body { url, ai_tool_slug? }): per-surface pass/fail, grade A-F, findings + fix hints.')
  .body(DiscoveryInput)
  .inputExample({ url: 'https://seller.example' })
  .output(DiscoveryOutput)
  .outputExample(DiscoveryExample)
  .handler(async ({ body }) => discoveryAudit(body.url, { aiToolSlug: body.ai_tool_slug }));

const ServerCardInput = z.object({
  url: z.string().min(1).describe('Public origin of the service, e.g. https://seller.example'),
  name: z.string().min(1).describe('Service name, e.g. Acme x402'),
  description: z.string().optional().describe('One-line service description'),
  tools: z.union([z.string(), z.array(z.string())]).optional().describe('Tool names or "name: description" pairs (comma-separated or array)'),
  version: z.string().optional().describe('Semver version (default 1.0.0)'),
});
const ServerCardOutput = z.object({
  ok: z.boolean(),
  spec: z.string(),
  generated_at: z.string(),
  name: z.string(),
  origin: z.string(),
  mcp_server_card: z.record(z.string(), z.unknown()),
  agent_card: z.record(z.string(), z.unknown()),
  serve_at: z.record(z.string(), z.string()),
  verify_with: z.string(),
  notes: z.array(z.string()),
});
const ServerCardExample = {
  ok: true,
  spec: 'raen.server-card/v1',
  generated_at: '2026-12-31T01:30:00.000Z',
  name: 'Acme x402',
  origin: 'https://acme.example',
  mcp_server_card: { name: 'Acme x402', version: '1.0.0', remotes: [{ type: 'streamable-http', url: 'https://acme.example/mcp' }] },
  agent_card: { protocolVersion: '0.3.0', name: 'Acme x402', url: 'https://acme.example/mcp' },
  serve_at: { mcp_server_card: 'GET https://acme.example/.well-known/mcp/server-card.json', agent_card: 'GET https://acme.example/.well-known/agent-card.json' },
  verify_with: 'GET https://raen-tool-worker.fly.dev/api/discovery-audit?url=https%3A%2F%2Facme.example ($0.01, x402) grades all discovery surfaces of this origin.',
  notes: ['These are ready-to-serve JSON documents.'],
};

router
  .route({ path: 'server-card', method: 'GET' })
  .paid('0.005')
  .description('Generate ready-to-serve /.well-known/mcp/server-card.json and /.well-known/agent-card.json JSON documents for an x402 seller origin from name + url + optional tools.')
  .query(ServerCardInput)
  .inputExample({ url: 'https://acme.example', name: 'Acme x402' })
  .output(ServerCardOutput)
  .outputExample(ServerCardExample)
  .handler(async ({ query }) => generateServerCard(query));

router
  .route({ path: 'server-card', method: 'POST' })
  .paid('0.005')
  .description('Generate ready-to-serve MCP server-card and A2A agent-card JSON documents (POST JSON body { url, name, description?, tools?, version? }).')
  .body(ServerCardInput)
  .inputExample({ url: 'https://acme.example', name: 'Acme x402' })
  .output(ServerCardOutput)
  .outputExample(ServerCardExample)
  .handler(async ({ body }) => generateServerCard(body));

const FixPackInput = z.object({
  url: z.string().min(1).describe('Public origin of the service, e.g. https://seller.example'),
  name: z.string().min(1).describe('Service name, e.g. Acme x402'),
  description: z.string().optional().describe('One-line service description'),
  tools: z.union([z.string(), z.array(z.string())]).optional().describe('Tool names or "name: description" pairs (comma-separated or array)'),
  version: z.string().optional().describe('Semver version (default 1.0.0)'),
  ai_tool_slug: z.string().optional().describe('Optional ERC-8257 ai-tool manifest slug to probe'),
});
const FixPackOutput = z.object({
  ok: z.boolean(),
  spec: z.string(),
  generated_at: z.string(),
  name: z.string(),
  origin: z.string(),
  audit_summary: z.record(z.string(), z.unknown()),
  files: z.record(z.string(), z.union([z.string(), z.record(z.string(), z.unknown())])),
  checklist: z.array(z.string()),
  verify_with: z.string(),
  notes: z.array(z.string()),
});
const FixPackExample = {
  ok: true,
  spec: 'raen.discovery-fix-pack/v1',
  generated_at: '2026-12-31T01:30:00.000Z',
  name: 'Acme x402',
  origin: 'https://acme.example',
  audit_summary: { grade: 'C', pass: 4, total: 9, mandatory_pass: 3, mandatory_total: 4, summary: 'grade C: 4/9 surfaces present (3/4 mandatory)', findings: [{ code: 'MCP_SERVER_CARD_MISSING', severity: 'warning', surface: 'mcp_server_card', fix: '...' }] },
  files: {
    '/.well-known/mcp/server-card.json': { name: 'Acme x402', version: '1.0.0', remotes: [{ type: 'streamable-http', url: 'https://acme.example/mcp' }] },
    '/.well-known/agent-card.json': { protocolVersion: '0.3.0', name: 'Acme x402', url: 'https://acme.example/mcp' },
    '/pricing.md': '# Acme x402 — pricing\n...',
    '/llms.txt': 'Acme x402 — x402 paid tools on Base (USDC).\n...',
    '/sample.json': { service: 'Acme x402', samples: [] },
  },
  checklist: ['1. Serve every file in `files` at its exact path with content-type application/json (JSON) or text/markdown / text/plain (text), ABOVE any payment middleware — these MUST answer HTTP 200 without payment.'],
  verify_with: 'GET https://raen-tool-worker.fly.dev/api/discovery-audit?url=https%3A%2F%2Facme.example ($0.01, x402) grades all discovery surfaces of this origin.',
  notes: ['The fix pack never fetches, writes to or modifies your origin.'],
};

router
  .route({ path: 'discovery-fix-pack', method: 'GET' })
  .paid('0.049')
  .description('Audit a public seller origin for x402 discovery surfaces, then generate every missing discovery file (MCP server card, A2A agent card, pricing.md, llms.txt, sample.json) plus an ordered fix checklist.')
  .query(FixPackInput)
  .inputExample({ url: 'https://acme.example', name: 'Acme x402' })
  .output(FixPackOutput)
  .outputExample(FixPackExample)
  .handler(async ({ query }) => generateFixPack(query));

router
  .route({ path: 'discovery-fix-pack', method: 'POST' })
  .paid('0.049')
  .description('Audit a public seller origin and generate all missing discovery files (POST JSON body { url, name, description?, tools?, version?, ai_tool_slug? }).')
  .body(FixPackInput)
  .inputExample({ url: 'https://acme.example', name: 'Acme x402' })
  .output(FixPackOutput)
  .outputExample(FixPackExample)
  .handler(async ({ body }) => generateFixPack(body));

// ---- CDP Bazaar visibility audit (x402 discovery on CDP Bazaar) ----
const BazaarInput = z.object({
  url: z.string().min(1).describe('Public origin or endpoint URL of the x402 seller service, e.g. https://seller.example'),
  pay_to: z.string().optional().describe('Optional payTo address (0x + 40 hex) when the origin cannot be probed'),
});
const BazaarOutput = z.object({
  ok: z.boolean(),
  spec: z.string(),
  url: z.string(),
  origin: z.string(),
  checked_at: z.string(),
  pay_to: z.array(z.string()),
  pay_to_source: z.array(z.string()),
  manifest: z.record(z.string(), z.unknown()),
  live_probe: z.record(z.string(), z.unknown()),
  catalog_total_reported: z.number(),
  listings: z.array(z.record(z.string(), z.unknown())),
  other_host_listings: z.array(z.record(z.string(), z.unknown())),
  search: z.array(z.record(z.string(), z.unknown())),
  grade: z.string(),
  pass: z.number(),
  total: z.number(),
  summary: z.string(),
  meaning: z.string(),
  next_step: z.string(),
  findings: z.array(z.record(z.string(), z.unknown())),
  notes: z.array(z.string()),
}).passthrough();
const BazaarExample = {
  ok: true,
  spec: 'raen.bazaar-check/v1',
  url: 'https://seller.example',
  origin: 'https://seller.example',
  checked_at: '2027-01-01T16:00:00.000Z',
  pay_to: ['0x9b8a27e03ceba490953cda8ab1291c0e13baf72f'],
  pay_to_source: ['manifest', 'live_402'],
  manifest: { url: 'https://seller.example/.well-known/x402.json', status: 200, ok: true },
  live_probe: { url: 'https://seller.example', status: 402, x402_version: 2, amount_atomic: '1000', amount_usdc: '0.001', pay_to: '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f', tags: ['x402 ping', 'liveness check'] },
  catalog_total_reported: 2,
  listings: [{ resource: 'https://seller.example/api/ping', service_name: 'Seller', tags: ['x402 ping', 'liveness check'], listing_amount_atomic: '1000', listing_amount_usdc: '0.001', l30_days_calls: 3, l30_days_unique_payers: 2, live: { status: 402, ok: true, live_amount_atomic: '1000', defect: null } }],
  other_host_listings: [],
  search: [{ query: 'x402 ping', ok: true, results: 20, found: true, rank: 4, matched_resource: 'https://seller.example/api/ping' }],
  grade: 'A',
  pass: 5,
  total: 5,
  summary: 'grade A: 5/5 checks passed (1 payTo, 1 Bazaar listings, 0 listing defects, 1/1 search queries found)',
  meaning: 'listed and visible: payTo resolved, Bazaar listings answer live 402 challenges that match, and search finds at least one listing',
  next_step: 'No action needed: listings match live 402 challenges and Bazaar search finds them.',
  findings: [],
  notes: ['This check is read-only: it never pays and never modifies your origin.'],
};

router
  .route({ path: 'bazaar-check', method: 'GET' })
  .paid('0.01')
  .description('Check whether an x402 seller origin is listed in the CDP Bazaar catalog: resolves payTo from the manifest/live 402, lists Bazaar resources, probes each listing against its live 402 (amount/payTo), tests Bazaar search recall, and grades A-F with findings and fixes.')
  .query(BazaarInput)
  .inputExample({ url: 'https://seller.example' })
  .output(BazaarOutput)
  .outputExample(BazaarExample)
  .handler(async ({ query }) => bazaarCheck(query));

router
  .route({ path: 'bazaar-check', method: 'POST' })
  .paid('0.01')
  .description('Check CDP Bazaar listing visibility for an x402 seller (POST JSON body { url, pay_to? }): Bazaar catalog listings, live 402 amount/payTo match, search recall, grade A-F, findings and fixes.')
  .body(BazaarInput)
  .inputExample({ url: 'https://seller.example' })
  .output(BazaarOutput)
  .outputExample(BazaarExample)
  .handler(async ({ body }) => bazaarCheck(body));

// MCP server over streamable HTTP (JSON-RPC 2.0): exposes free discovery and
// membership tools to any MCP client, no npm install needed.
router
  .route({ path: 'mcp', method: 'POST' })
  .unprotected()
  .body(z.object({}).passthrough())
  .handler(async ({ body }) => handleMcp(body) ?? { ok: true });

// Weekly drift cron: re-probes a rotating slice of the Index. No persistent
// storage on the worker, so the report is the response (and the logs).
router
  .route({ path: 'cron/drift', method: 'GET' })
  .unprotected()
  .query(z.object({ week: z.string().optional() }))
  .handler(async ({ query, request }) => {
    const secret = process.env.CRON_SECRET;
    if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
      return new Response(JSON.stringify({ ok: false, error: 'unauthorized' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      });
    }
    const { isoWeek, runDrift } = await import('./drift.mjs');
    const week = query.week ? Number(query.week) : isoWeek().week;
    const r = await runDrift({ week });
    return { ok: true, week: r.week, start: r.start, probed: r.probed, changed: r.changed, changed_rows: r.changed_rows };
  });

