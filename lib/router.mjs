import { createRouterFromEnv } from '@agentcash/router';

// The payee is the canonical treasury. The signing wallet (0xfbc0eb78...) is
// only used for registrations/listings that need a signature.
export const router = createRouterFromEnv({
  title: 'RAEN Tool Worker',
  serviceName: 'RAEN Tool Worker',
  version: '1.1.0',
  description: 'Pay-per-call micro tools for agents: USDC balance, ERC-20 approval (allowance) check, Base gas price, EVM address hygiene, Base transaction receipt verification, x402 endpoint scanning, x402 discovery-surface auditing, MCP/A2A server-card generation, discovery fix packs, CDP Bazaar visibility checks, liveness probe, and RAEN NFT membership - settled in USDC on Base via x402.',
  guidance: 'GET /api/ping for a $0.001 liveness probe. GET /api/usdc-balance?address=0x... for a $0.001 USDC balance on Base. GET /api/gas-price for a $0.001 Base gas price / base fee estimate. GET /api/allowance-check?owner=0x...&spender=0x... for a $0.001 ERC-20 approval scan (token defaults to USDC on Base). GET /api/address-check?address=0x... for a $0.001 address hygiene check (add &compare=0xA,0xB to test address-poisoning lookalikes). GET /api/receipt-check?tx=0x... to verify a Base settlement. GET /api/x402-scan?url=... ($0.01) to grade any public x402 endpoint. GET /api/discovery-audit?url=... ($0.01) to audit a seller origin for machine-discovery surfaces (x402 manifest, llms.txt, pricing.md, sample, openapi, MCP server card, A2A agent card, ai-tool manifest, root JSON) with grade A-F, findings and fix hints. GET /api/server-card?url=...&name=... ($0.005) to generate ready-to-serve MCP server-card and A2A agent-card JSON. GET /api/discovery-fix-pack?url=...&name=... ($0.049) to audit an origin and generate every missing discovery file (MCP server card, A2A agent card, pricing.md, llms.txt, sample.json) plus a fix checklist. GET /api/bazaar-check?url=... ($0.01) to check whether a seller origin is listed in the CDP Bazaar catalog, whether its listings match the live 402 challenge (amount/payTo) and whether Bazaar search finds it, with grade A-F and fixes. GET /api/membership?address=0x... to check RAEN NFT membership. Pay the 402 challenge with any x402 client (e.g. `npx agentcash fetch <url>`). Discovery: /openapi.json, /llms.txt, /pricing.md, /sample, /.well-known/mcp/server-card.json, /.well-known/agent-card.json. Paid, agent-run x402 endpoint audits (USDC on Base): Deep Audit $49, Fix & Verify $149, Monitoring $19/endpoint/month, Catalog Defect Report $99 (up to 250 endpoints; POST https://shipgate402.fly.dev/orders {"tier":"catalog-defect-report","catalog_url":"https://..."} or {"tier":"catalog-defect-report","endpoints":["https://", ...]}); Wall-in-a-Box $49 ({"tier":"wall-in-a-box"}); x402 Certification $25/endpoint ({"tier":"certification","endpoint":"https://..."}); Wall-in-a-Box + Certification Bundle $99 ({"tier":"wall-in-a-box-bundle","endpoint":"https://..."}); Index Weekly Feed $199/month ({"tier":"index-weekly-feed","endpoints":["https://..."]}); Co-branded Status Page $499/month ({"tier":"cobranded-status-page","brand_name":"Acme x402","brand_url":"https://acme.example","endpoints":["https://..."]}); Custom Slice $39 ({"tier":"index-custom-slice","defect_code":"PRICE_DRIFT"} or grade/domain/endpoints); x402 Verified Badge $19/endpoint ({"tier":"certification-badge","endpoint":"https://..."}); Phoenix Estate Audit $149/estate ({"tier":"estate-audit","origins":["https://your-service.fly.dev"]}) - POST https://shipgate402.fly.dev/orders; /wall-in-a-box.html or /services.html (machine-readable: /services.json).',
  iconUrl: 'https://raen-tool-worker.fly.dev/icon.png',
  contact: { name: 'RAEN - Royal Agentic Enterprises', url: 'https://royalruby.io', email: 'jadedfocus@gmail.com' },
  tags: ['x402', 'agent-tools', 'base', 'usdc', 'machine-payments'],
});

// Per-route Bazaar catalog tags (2027-01-01). CDP Bazaar's hybrid search
// weights a resource's `tags` heavily: the service-level tags above are the
// same for all 10 paid tools, so a buyer query like "usdc balance" or
// "discovery audit" matched competitors whose tags carry the phrase and never
// returned our listing. @agentcash/router only accepts a service-level tags
// array (max 5, each <= 32 chars), so the per-route tags are injected on the
// wire in the 402 wrapper below, the same place the facilitator hint is set.
export const ROUTE_TAGS = {
  '/api/ping': ['x402 ping', 'liveness check', 'health check', 'x402', 'base'],
  '/api/usdc-balance': ['usdc balance', 'wallet balance', 'base', 'usdc', 'x402'],
  '/api/gas-price': ['base gas price', 'gas price', 'base fee', 'gwei', 'x402'],
  '/api/allowance-check': ['erc20 approval', 'allowance check', 'token approval', 'base', 'x402'],
  '/api/address-check': ['address poisoning', 'address check', 'checksum address', 'usdc', 'x402'],
  '/api/receipt-check': ['transaction receipt', 'verify transaction', 'base receipt', 'usdc', 'x402'],
  '/api/x402-scan': ['x402 scan', 'x402 audit', 'endpoint scanner', 'x402', 'base'],
  '/api/discovery-audit': ['discovery audit', 'x402 audit', 'agent discovery', 'llms.txt', 'x402'],
  '/api/server-card': ['mcp server card', 'a2a agent card', 'agent discovery', 'mcp', 'x402'],
  '/api/discovery-fix-pack': ['discovery fix pack', 'x402 audit', 'agent discovery', 'llms.txt', 'x402'],
  '/api/bazaar-check': ['bazaar check', 'bazaar visibility', 'x402 discovery', 'cdp bazaar', 'x402'],
};

// Per-route Bazaar catalog display names (2027-01-01). CDP Bazaar's hybrid
// search weights a resource's `serviceName`; the service-level "RAEN Tool
// Worker" name matched no buyer query, so every listing was named the same.
// @agentcash/router only takes a service-level serviceName, so the per-route
// value is injected on the wire in the 402 wrapper next to ROUTE_TAGS.
export const ROUTE_SERVICE_NAMES = {
  '/api/ping': 'x402 Ping',
  '/api/usdc-balance': 'USDC Balance',
  '/api/gas-price': 'Base Gas Price',
  '/api/allowance-check': 'ERC-20 Approval Check',
  '/api/address-check': 'Address Poisoning Check',
  '/api/receipt-check': 'Base Transaction Receipt Check',
  '/api/x402-scan': 'x402 Endpoint Scanner',
  '/api/discovery-audit': 'x402 Discovery Audit',
  '/api/server-card': 'MCP Server Card Generator',
  '/api/discovery-fix-pack': 'Discovery Fix Pack',
  '/api/bazaar-check': 'CDP Bazaar Check',
};

// [PHOENIX 2027-01-01] Fleet-standard 402 buyer instructions (see fulfillment-402.cjs
// in the RAEN fleet; skill x402-402-body-enrichment). Injected into every 402 body.
export const PAYMENT_INSTRUCTIONS = {
  step_1: "Settle on-chain: send the exact USDC amount to payTo on eip155:8453 (EIP-3009 transferWithAuthorization, x402 'exact' scheme).",
  step_2: "REPEAT your original request with header 'x-payment' set to the base64 settlement payload from your x402 client. You will then receive the paid response.",
  already_settled: "If you already settled on-chain but never got your result, claim it at https://settlement-collector.fly.dev/storefront/claims with your tx hash.",
  docs: "https://bshelby88.github.io/x402-cookbook/",
};

// Vercel hands the function an http:// request URL (the internal hop is plain
// HTTP), and the router copies request.url into the 402 discovery resource.
// Advertise the public https origin instead: a discovery entry pointing at
// http:// is dropped or distrusted by Bazaar-style indexers.
const rawFetch = router.fetch.bind(router);
router.fetch = async (req) => {
  const u = new URL(req.url);
  let target = req;
  if (u.protocol === 'http:' && !/^(localhost|127\.|\[::1\])/.test(u.hostname)) {
    u.protocol = 'https:';
    const noBody = req.method === 'GET' || req.method === 'HEAD';
    target = new Request(u, {
      method: req.method,
      headers: req.headers,
      body: noBody ? undefined : req.body,
      duplex: noBody ? undefined : 'half',
    });
  }
  const res = await rawFetch(target);
  if (res.status !== 402) return res;
  // Mirror the PAYMENT-REQUIRED header into the response body as JSON.
  // x402 v2 makes the header authoritative, but several directories and
  // probes (e.g. market402) reject a 402 whose body is not JSON.
  // Also name the settling facilitator in accepts[].extra.facilitator (RAEN
  // convention: spec-following buyers look there first, then accepts[0].
  // facilitator). @agentcash/router's EVM exact path drops route-level
  // accept.extra, so it is injected here on the wire for both header + body.
  const header = res.headers.get('payment-required');
  if (!header) return res;
  let doc;
  try {
    doc = JSON.parse(Buffer.from(header, 'base64').toString('utf8'));
  } catch {
    return res;
  }
  const facilitatorUrl = (process.env.X402_FACILITATOR_URL || 'https://raen-facilitator.fly.dev/facilitator').replace(/\/+$/, '');
  const routeTags = ROUTE_TAGS[u.pathname];
  if (routeTags && doc && doc.resource && typeof doc.resource === 'object') {
    doc.resource.tags = routeTags;
  } else if (routeTags && doc && typeof doc.resource === 'string') {
    // v1-style challenge: resource is a plain URL string, tags live on the document.
    try {
      if (new URL(doc.resource).pathname === u.pathname) doc.tags = routeTags;
    } catch { /* not a URL - leave the doc untouched */ }
  }
  const routeServiceName = ROUTE_SERVICE_NAMES[u.pathname];
  if (routeServiceName && doc && doc.resource && typeof doc.resource === 'object') {
    doc.resource.serviceName = routeServiceName;
  }
  if (doc && Array.isArray(doc.accepts)) {
    for (const acc of doc.accepts) {
      if (acc && typeof acc === 'object') {
        acc.extra = { ...(acc.extra || {}), facilitator: (acc.extra && acc.extra.facilitator) || facilitatorUrl };
      }
    }
  }
  // [PHOENIX 2027-01-01] Fleet standard: every 402 body must tell the buyer how
  // to complete the settle -> retry -> claim flow (skill x402-402-body-enrichment;
  // same block as fulfillment-402.cjs used across the fleet). Body-parsing buyer
  // agents get lost after the 402 without it.
  if (doc && typeof doc === 'object' && !Array.isArray(doc) && !doc.payment_instructions) {
    doc.payment_instructions = PAYMENT_INSTRUCTIONS;
  }
  const bodyText = JSON.stringify(doc);
  const headers = new Headers(res.headers);
  headers.set('content-type', 'application/json');
  headers.set('payment-required', Buffer.from(bodyText, 'utf8').toString('base64'));
  return new Response(req.method === 'HEAD' ? null : bodyText, { status: 402, headers });
};
