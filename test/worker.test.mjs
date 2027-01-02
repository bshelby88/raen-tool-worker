import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';

process.env.EVM_PAYEE_ADDRESS = '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f';
process.env.CDP_API_KEY_ID = 'local-placeholder';
process.env.CDP_API_KEY_SECRET = 'local-placeholder';
process.env.BASE_URL = 'http://localhost:3000';
if (!process.env.OPENSEA_API_KEY) {
  try { process.env.OPENSEA_API_KEY = readFileSync(`${homedir()}/.opensea/api_key`, 'utf8').trim(); } catch { /* no local key */ }
}

let router;
before(async () => {
  await import('../lib/routes.mjs');
  ({ router } = await import('../lib/router.mjs'));
});

const call = (path) => router.fetch(new Request(`http://localhost:3000${path}`));

test('health is open', async () => {
  const res = await call('/api/health');
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
});

test('paid route returns a correct x402 402 challenge', async () => {
  const res = await call('/api/ping');
  assert.equal(res.status, 402);
  const b64 = res.headers.get('payment-required');
  assert.ok(b64, 'PAYMENT-REQUIRED header present');
  const challenge = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
  assert.ok(Array.isArray(challenge.accepts) && challenge.accepts.length > 0);
  const payTo = challenge.accepts[0].payTo.toLowerCase();
  assert.equal(payTo, '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f');
  assert.match(challenge.accepts[0].network, /^eip155:/);
  assert.ok(JSON.stringify(challenge).includes('1000'), 'price quoted as 1000 atomic units ($0.001)');
});

test('discovery documents are served', async () => {
  const oa = await call('/api/openapi.json');
  assert.equal(oa.status, 200);
  const spec = await oa.json();
  const paths = Object.keys(spec.paths ?? {});
  assert.ok(paths.some((p) => p.includes('ping')));
  assert.ok(paths.some((p) => p.includes('address-check')));
  const lt = await call('/api/llms.txt');
  assert.equal(lt.status, 200);
  const ltText = await lt.text();
  assert.match(ltText, /ping/);
  assert.match(ltText, /services\.html/);
});

test('buyer-DX: onboarding.json lists tools, prices, payee and repair codes', async () => {
  const res = await call('/api/onboarding.json');
  assert.equal(res.status, 200);
  const b = await res.json();
  assert.equal(b.payee.toLowerCase(), '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f');
  assert.equal(b.network, 'eip155:8453');
  assert.ok(b.tools.length >= 2);
  assert.equal(b.tools.find((t) => t.path === '/api/ping')?.price_usdc, '0.001');
  assert.equal(b.tools.find((t) => t.path === '/api/x402-scan')?.price_usdc, '0.01');
  assert.ok(b.repair_codes.PAYMENT_REQUIRED);
});

test('buyer-DX: offers.json is a priced offer index for every paid route', async () => {
  const res = await call('/api/offers.json');
  assert.equal(res.status, 200);
  const b = await res.json();
  assert.ok(b.offers.length >= 2);
  for (const o of b.offers) {
    assert.equal(o.price.protocol, 'x402');
    assert.ok(['0.001', '0.005', '0.01', '0.049'].includes(o.price.amount));
    const expectedPrice = { '/api/x402-scan': '0.01', '/api/discovery-audit': '0.01', '/api/server-card': '0.005', '/api/discovery-fix-pack': '0.049', '/api/bazaar-check': '0.01' }[o.path] ?? '0.001';
    assert.equal(o.price.amount, expectedPrice, o.path);
    assert.equal(o.price.recipient.toLowerCase(), '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f');
    assert.ok(o.input !== undefined && Array.isArray(o.output));
  }
});

test('buyer-DX: quote returns a price lock for a known route and a repair code otherwise', async () => {
  const ok = await (await call('/api/quote?path=ping')).json();
  assert.equal(ok.ok, true);
  assert.equal(ok.amount, '0.001');
  assert.equal(ok.expires_in_seconds, 60);
  const bad = await (await call('/api/quote?path=nope')).json();
  assert.equal(bad.ok, false);
  assert.equal(bad.error.code, 'UNKNOWN_ROUTE');
});

test('buyer-DX: preview is a labeled dry-run', async () => {
  const b = await (await call('/api/preview')).json();
  assert.equal(b.dry_run, true);
  assert.ok(b.samples.length >= 2);
});

test('membership: signing wallet holds Royal Ruby NFTs', async () => {
  const { checkMembership } = await import('../lib/membership.mjs');
  const r = await checkMembership('0xfbc0eb7811d477e55261d956df39f0046e192240');
  assert.equal(r.holds_membership, true);
  assert.ok(r.total_nfts >= 20);
});

test('membership: random wallet without NFTs is not a member', async () => {
  const { checkMembership } = await import('../lib/membership.mjs');
  const r = await checkMembership('0x0000000000000000000000000000000000000001');
  assert.equal(r.holds_membership, false);
});

test('membership: rejects malformed address', async () => {
  const { checkMembership } = await import('../lib/membership.mjs');
  const r = await checkMembership('nope');
  assert.equal(r.valid_address, false);
});

test('receipt-check rejects a malformed hash without an RPC call', async () => {
  const { verifyReceipt } = await import('../lib/receipt.mjs');
  const r = await verifyReceipt('0x123');
  assert.equal(r.valid_format, false);
});

test('receipt-check decodes the known x402 settlement on Base', async () => {
  const { verifyReceipt } = await import('../lib/receipt.mjs');
  const r = await verifyReceipt('0x510327bf0795127c0b5441fddacf2613a3a0edb2ef3c8a36ebbc3b25846dbcca');
  assert.equal(r.found, true);
  assert.equal(r.status, 'success');
  assert.ok(r.usdc_transfers.length >= 1);
  const t = r.usdc_transfers[0];
  assert.equal(t.to.toLowerCase(), '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f');
  assert.equal(t.amount_atomic, '1000');
});

test('x402-scan: SSRF guard rejects private hosts and non-http schemes', async () => {
  const { scanEndpoint } = await import('../lib/scan.mjs');
  for (const bad of ['http://localhost:3000/x', 'http://127.0.0.1/x', 'http://192.168.1.5/x', 'http://10.0.0.1/x', 'ftp://example.com/x']) {
    await assert.rejects(() => scanEndpoint(bad), /PRIVATE_HOST|INVALID_URL/, bad);
  }
});

test('x402-scan: SSRF guard rejects hostnames that resolve to private IPs', async () => {
  const { assertPublicUrl, isPrivateAddress } = await import('../lib/scan.mjs');
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.0.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fc00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:7f00:1']) {
    assert.equal(isPrivateAddress(ip), true, ip);
  }
  for (const ip of ['1.1.1.1', '8.8.8.8', '2606:4700:4700::1111', '::ffff:8.8.8.8', '::ffff:808:808']) {
    assert.equal(isPrivateAddress(ip), false, ip);
  }
  const rebind = async () => [{ address: '127.0.0.1', family: 4 }];
  await assert.rejects(() => assertPublicUrl('https://rebind.example.com/x', rebind), /PRIVATE_HOST/);
  const pub = async () => [{ address: '1.1.1.1', family: 4 }];
  assert.equal((await assertPublicUrl('https://ok.example.com/x', pub)).hostname, 'ok.example.com');
});

test('x402-scan: the live worker grades itself a well-formed 402', async () => {
  const { scanEndpoint } = await import('../lib/scan.mjs');
  const r = await scanEndpoint('https://raen-tool-worker.fly.dev/api/ping');
  assert.equal(r.status, 402);
  assert.ok(r.n_options >= 1);
  assert.ok(['A', 'B'].includes(r.grade), `grade ${r.grade} defects ${r.defects}`);
  assert.ok(r.accepts.some((a) => a.network === 'eip155:8453'));
});

test('mcp: initialize, tools/list and tools/call over the worker', async () => {
  const post = (o) => router.fetch(new Request('http://localhost:3000/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }));
  const init = await (await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} })).json();
  assert.equal(init.result.serverInfo.name, 'raen-tool-worker');
  const list = await (await post({ jsonrpc: '2.0', id: 2, method: 'tools/list' })).json();
  assert.ok(list.result.tools.some((t) => t.name === 'list_offers'));
  const q = await (await post({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'quote_price', arguments: { path: 'x402-scan' } } })).json();
  assert.match(q.result.content[0].text, /0.01/);
  const bad = await (await post({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'nope' } })).json();
  assert.equal(bad.error.code, -32602);
});

test('cron drift: the slice rotates weekly and the route is auth-gated when CRON_SECRET is set', async () => {
  const { pickSlice } = await import('../lib/drift.mjs');
  const a = pickSlice(1);
  const b = pickSlice(2);
  assert.equal(a.slice.length, 25);
  assert.notEqual(a.start, b.start);
  process.env.CRON_SECRET = 'test-secret';
  try {
    const r = await router.fetch(new Request('http://localhost:3000/api/cron/drift?week=1'));
    assert.equal(r.status, 401);
    const j = await r.json();
    assert.equal(j.ok, false);
    assert.equal(j.error, 'unauthorized');
  } finally {
    delete process.env.CRON_SECRET;
  }
});

test('defi: usdc-balance, gas-price and allowance-check are 0.001 x402 routes listed in offers.json', async () => {
  const paths = [
    '/api/usdc-balance?address=0x9b8a27e03ceba490953cda8ab1291c0e13baf72f',
    '/api/gas-price',
    '/api/allowance-check?owner=0x9b8a27e03ceba490953cda8ab1291c0e13baf72f&spender=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  ];
  for (const p of paths) {
    const res = await call(p);
    assert.equal(res.status, 402, p);
    const challenge = JSON.parse(Buffer.from(res.headers.get('payment-required'), 'base64').toString('utf8'));
    assert.ok(JSON.stringify(challenge).includes('1000'), `1000 atomic units ($0.001) for ${p}`);
    assert.equal(challenge.accepts[0].payTo.toLowerCase(), '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f');
    assert.equal(challenge.accepts[0].network, 'eip155:8453');
  }
  const offers = await (await call('/api/offers.json')).json();
  for (const p of ['/api/usdc-balance', '/api/gas-price', '/api/allowance-check']) {
    assert.ok(offers.offers.some((o) => o.path === p), p);
  }
});

test('defi: invalid addresses are rejected without an RPC call', async () => {
  const { allowanceCheck, isEvmAddress, usdcBalance } = await import('../lib/defi.mjs');
  assert.equal(isEvmAddress('nope'), false);
  assert.equal(isEvmAddress('0x9b8a27e03ceba490953cda8ab1291c0e13baf72f'), true);
  assert.equal((await usdcBalance('nope')).error, 'INVALID_ADDRESS');
  const a = await allowanceCheck('nope', '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913');
  assert.equal(a.error, 'INVALID_ADDRESS');
  assert.deepEqual(a.invalid, ['owner']);
});

test('defi: live usdc-balance, gas-price and allowance-check return Base data', async () => {
  const { allowanceCheck, gasPrice, usdcBalance } = await import('../lib/defi.mjs');
  const b = await usdcBalance('0x9b8a27e03ceba490953cda8ab1291c0e13baf72f');
  assert.equal(b.network, 'eip155:8453');
  assert.equal(b.token_symbol, 'USDC');
  assert.match(b.balance_usdc, /^\d+\.\d{6}$/);
  assert.ok(Number.isInteger(b.block));
  const g = await gasPrice();
  assert.equal(g.network, 'eip155:8453');
  assert.ok(BigInt(g.gas_price_wei) > 0n);
  assert.ok(typeof g.gas_price_gwei === 'number');
  const a = await allowanceCheck('0x9b8a27e03ceba490953cda8ab1291c0e13baf72f', '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913');
  assert.equal(a.token_symbol, 'USDC');
  assert.equal(typeof a.allowance_atomic, 'string');
  assert.equal(typeof a.unlimited, 'boolean');
});

test('discovery: new paid routes return 402 at 0.01 and 0.005 USDC with canonical payee', async () => {
  for (const [p, atomic] of [
    ['/api/discovery-audit?url=https://example.com', '10000'],
    ['/api/server-card?url=https://example.com&name=Example', '5000'],
    ['/api/discovery-fix-pack?url=https://example.com&name=Example', '49000'],
    ['/api/bazaar-check?url=https://example.com', '10000'],
  ]) {
    const res = await call(p);
    assert.equal(res.status, 402, p);
    const challenge = JSON.parse(Buffer.from(res.headers.get('payment-required'), 'base64').toString('utf8'));
    assert.ok(JSON.stringify(challenge).includes(atomic), `${atomic} atomic units ($${Number(atomic) / 1e6}) for ${p}`);
    assert.equal(challenge.accepts[0].payTo.toLowerCase(), '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f');
    assert.equal(challenge.accepts[0].network, 'eip155:8453');
  }
  const offers = await (await call('/api/offers.json')).json();
  for (const p of ['/api/discovery-audit', '/api/server-card', '/api/discovery-fix-pack', '/api/bazaar-check']) assert.ok(offers.offers.some((o) => o.path === p), p);
});

test('discovery: rejects private hosts and invalid URLs without charging', async () => {
  const { discoveryAudit, generateServerCard } = await import('../lib/discovery.mjs');
  for (const bad of ['', 'http://localhost:3000', 'http://127.0.0.1/x', 'http://10.0.0.1/x', 'ftp://example.com']) {
    await assert.rejects(() => discoveryAudit(bad), /MISSING_URL|INVALID_URL|PRIVATE_HOST/, bad);
  }
  await assert.rejects(() => generateServerCard({ url: 'http://127.0.0.1', name: 'x' }), /PRIVATE_HOST/);
  await assert.rejects(() => generateServerCard({ url: 'https://example.com', name: '' }), /MISSING_NAME/);
});

test('discovery: audit grades surfaces and findings from mocked responses', async () => {
  const { discoveryAudit } = await import('../lib/discovery.mjs');
  const realFetch = globalThis.fetch;
  const routes = {
    '/.well-known/x402.json': [200, { accepts: [{ scheme: 'exact', network: 'eip155:8453' }] }],
    '/llms.txt': [200, 'paid tools: /api/ping $0.001'],
    '/pricing.md': [200, '# Pricing\n$0.001 per call'],
    '/sample': [200, { ok: true }],
    '/openapi.json': [200, { openapi: '3.1.0', paths: { '/api/ping': {} } }],
    '/.well-known/mcp/server-card.json': [200, { name: 'Demo', remotes: [{ type: 'streamable-http', url: 'https://example.com/mcp' }] }],
    '/.well-known/agent-card.json': [200, { name: 'Demo', url: 'https://example.com/mcp', skills: [] }],
    '/': [200, { service: 'Demo' }],
  };
  globalThis.fetch = async (url, opts) => {
    const path = new URL(String(url)).pathname;
    const hit = routes[path];
    if (!hit) return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: { 'content-type': 'application/json' } });
    const [status, payload] = hit;
    const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
    return new Response(body, { status, headers: { 'content-type': typeof payload === 'string' ? 'text/plain' : 'application/json' } });
  };
  try {
    const res = await discoveryAudit('https://example.com');
    assert.equal(res.grade, 'B', res.summary);
    assert.equal(res.mandatory_pass, 4);
    assert.equal(res.mandatory_total, 4);
    assert.equal(res.total, 9);
    assert.equal(res.pass, 8);
    assert.ok(res.findings.some((f) => f.code === 'AI_TOOL_MANIFEST_MISSING'));
    assert.equal(res.surfaces.find((s) => s.id === 'x402_manifest').ok, true);
    assert.equal(res.surfaces.find((s) => s.id === 'sample').ok, true);
    const r404 = { ...routes };
    delete routes['/sample'];
    const resC = await discoveryAudit('https://example.com');
    assert.equal(resC.grade, 'C');
    assert.ok(resC.findings.some((f) => f.code === 'SAMPLE_MISSING'));
    Object.assign(routes, r404);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('discovery: a /.well-known/x402.json larger than 64 KB is read in full, not reported missing', async () => {
  const { discoveryAudit } = await import('../lib/discovery.mjs');
  const realFetch = globalThis.fetch;
  // 100 KB manifest: JSON-valid, but larger than the old 64 KB read cap.
  const bigManifest = { version: 2, resources: [{ resource: 'https://example.com/api/ping', description: 'x'.repeat(100 * 1024) }] };
  const routes = {
    '/.well-known/x402.json': () => new Response(JSON.stringify(bigManifest), { status: 200, headers: { 'content-type': 'application/json' } }),
    '/llms.txt': () => new Response('# llms', { status: 200, headers: { 'content-type': 'text/plain' } }),
    '/pricing.md': () => new Response('# pricing', { status: 200, headers: { 'content-type': 'text/markdown' } }),
    '/sample': () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }),
    '/openapi.json': () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }),
    '/.well-known/mcp/server-card.json': () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }),
    '/.well-known/agent-card.json': () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }),
    '/': () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }),
  };
  globalThis.fetch = async (url) => {
    const path = new URL(String(url)).pathname;
    return routes[path] ? routes[path]() : new Response('not found', { status: 404 });
  };
  try {
    const res = await discoveryAudit('https://example.com');
    const manifest = res.surfaces.find((s) => s.id === 'x402_manifest');
    assert.equal(manifest.ok, true);
    assert.equal(manifest.bytes, JSON.stringify(bigManifest).length);
    assert.equal(res.findings.some((f) => f.code === 'X402_MANIFEST_MISSING'), false);
    assert.equal(res.mandatory_pass, res.mandatory_total);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('discovery: object-form endpoints manifest (RAEN convention) is accepted, empty containers are not', async () => {
  const { discoveryAudit } = await import('../lib/discovery.mjs');
  const realFetch = globalThis.fetch;
  let manifest = { version: '2.0.0', service: { name: 'Demo' }, endpoints: { '/api/ping': { method: 'POST', accepts: { scheme: 'exact', network: 'eip155:8453', price: '$0.001' } } } };
  const routes = {
    '/.well-known/x402.json': () => new Response(JSON.stringify(manifest), { status: 200, headers: { 'content-type': 'application/json' } }),
    '/llms.txt': () => new Response('# llms', { status: 200, headers: { 'content-type': 'text/plain' } }),
    '/pricing.md': () => new Response('# pricing', { status: 200, headers: { 'content-type': 'text/markdown' } }),
    '/sample': () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }),
  };
  globalThis.fetch = async (url) => {
    const path = new URL(String(url)).pathname;
    return routes[path] ? routes[path]() : new Response('not found', { status: 404 });
  };
  try {
    let res = await discoveryAudit('https://example.com');
    let surface = res.surfaces.find((s) => s.id === 'x402_manifest');
    assert.equal(surface.ok, true, surface.error);
    assert.equal(surface.error, undefined);
    // Empty container is still a fail: a manifest must list at least one entry.
    manifest = { version: '2.0.0', endpoints: {} };
    res = await discoveryAudit('https://example.com');
    surface = res.surfaces.find((s) => s.id === 'x402_manifest');
    assert.equal(surface.ok, false);
    assert.match(surface.error, /no accepts\[\]\/resources\[\]\/endpoints\[\]\/items\[\] found/);
    // accepts as an object (single route) is also accepted.
    manifest = { accepts: { scheme: 'exact', network: 'eip155:8453' } };
    res = await discoveryAudit('https://example.com');
    assert.equal(res.surfaces.find((s) => s.id === 'x402_manifest').ok, true);
  } finally {
    globalThis.fetch = realFetch;
  }
});

const withFetch = async (routes, fn) => {
  const realFetch = globalThis.fetch;
  const seen = [];
  globalThis.fetch = async (url) => {
    const path = new URL(String(url)).pathname;
    seen.push(path);
    const hit = routes[path];
    if (!hit) return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: { 'content-type': 'application/json' } });
    const [status, payload] = hit;
    const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
    return new Response(body, { status, headers: { 'content-type': typeof payload === 'string' ? 'text/plain' : 'application/json' } });
  };
  try { return await fn(seen); } finally { globalThis.fetch = realFetch; }
};

const discoveryRoutes = (overrides = {}) => ({
  '/.well-known/x402.json': [200, { accepts: [{ scheme: 'exact', network: 'eip155:8453' }] }],
  '/llms.txt': [200, '# llms'],
  '/pricing.md': [200, '# pricing'],
  '/sample': [200, { ok: true }],
  '/': [200, { service: 'Demo' }],
  ...overrides,
});

test('discovery: ai-tool slugs are derived from x402 manifest endpoint paths and tried in order', async () => {
  const { discoveryAudit } = await import('../lib/discovery.mjs');
  const routes = discoveryRoutes({
    '/.well-known/x402.json': [200, { endpoints: { '/api/nft-signal': {}, '/api/collection-intel': {} } }],
    '/.well-known/ai-tool/api-collection-intel.json': [200, { name: 'Collection intel', endpoint: 'https://example.com/api/collection-intel' }],
  });
  await withFetch(routes, async (seen) => {
    const res = await discoveryAudit('https://example.com');
    const surface = res.surfaces.find((s) => s.id === 'ai_tool_manifest');
    assert.equal(surface.ok, true, surface.error);
    assert.equal(surface.path, '/.well-known/ai-tool/api-collection-intel.json');
    assert.equal(res.findings.some((f) => f.code === 'AI_TOOL_MANIFEST_MISSING'), false);
    assert.deepEqual(surface.attempts.map((a) => a.path).slice(0, 4), [
      '/.well-known/ai-tool/api-nft-signal.json',
      '/.well-known/ai-tool/api-nft-signal',
      '/.well-known/ai-tool/nft-signal.json',
      '/.well-known/ai-tool/nft-signal',
    ]);
    assert.ok(seen.includes('/.well-known/ai-tool/index.json'));
  });
});

test('discovery: nested endpoint path derives escrow-create style ai-tool slugs', async () => {
  const { discoveryAudit } = await import('../lib/discovery.mjs');
  const routes = discoveryRoutes({
    '/.well-known/x402.json': [200, { endpoints: { '/api/escrow/create': {} } }],
    '/.well-known/ai-tool/escrow-create.json': [200, { name: 'Escrow create', endpoint: 'https://example.com/api/escrow/create' }],
  });
  await withFetch(routes, async () => {
    const res = await discoveryAudit('https://example.com');
    const surface = res.surfaces.find((s) => s.id === 'ai_tool_manifest');
    assert.equal(surface.ok, true, surface.error);
    assert.equal(surface.path, '/.well-known/ai-tool/escrow-create.json');
    assert.equal(surface.attempts[0].path, '/.well-known/ai-tool/api-escrow-create.json');
  });
});

test('discovery: ai-tool slugs are derived from OpenAPI paths and llms.txt route mentions', async () => {
  const { discoveryAudit } = await import('../lib/discovery.mjs');
  const routes1 = discoveryRoutes({
    '/openapi.json': [200, { openapi: '3.1.0', paths: { '/api/summarize': {} } }],
    '/.well-known/ai-tool/summarize.json': [200, { name: 'Summarize' }],
  });
  await withFetch(routes1, async () => {
    const res = await discoveryAudit('https://example.com');
    const surface = res.surfaces.find((s) => s.id === 'ai_tool_manifest');
    assert.equal(surface.ok, true, surface.error);
    assert.equal(surface.path, '/.well-known/ai-tool/summarize.json');
  });
  const routes2 = discoveryRoutes({
    '/llms.txt': [200, '- POST https://example.com/api/eli5\n- `POST /api/compare-docs`'],
    '/.well-known/ai-tool/eli5.json': [200, { name: 'ELI5' }],
  });
  await withFetch(routes2, async () => {
    const res = await discoveryAudit('https://example.com');
    const surface = res.surfaces.find((s) => s.id === 'ai_tool_manifest');
    assert.equal(surface.ok, true, surface.error);
    assert.equal(surface.path, '/.well-known/ai-tool/eli5.json');
  });
});

test('discovery: explicit ai-tool slugs in x402 manifest and /.well-known/ai-tool/index.json are honored', async () => {
  const { discoveryAudit } = await import('../lib/discovery.mjs');
  const routes1 = discoveryRoutes({
    '/.well-known/x402.json': [200, { endpoints: { '/api/other': {} }, ai_tool_manifests: ['custom-tool', 'https://example.com/.well-known/ai-tool/custom-two.json'] }],
    '/.well-known/ai-tool/custom-two.json': [200, { name: 'Custom two' }],
  });
  await withFetch(routes1, async () => {
    const res = await discoveryAudit('https://example.com');
    const surface = res.surfaces.find((s) => s.id === 'ai_tool_manifest');
    assert.equal(surface.ok, true, surface.error);
    assert.equal(surface.path, '/.well-known/ai-tool/custom-two.json');
  });
  const routes2 = discoveryRoutes({
    '/.well-known/x402.json': [200, { endpoints: { '/dispatch': {} } }],
    '/.well-known/ai-tool/index.json': [200, { slugs: ['dispatched-tool'] }],
    '/.well-known/ai-tool/dispatched-tool.json': [200, { name: 'Dispatched' }],
  });
  await withFetch(routes2, async () => {
    const res = await discoveryAudit('https://example.com');
    const surface = res.surfaces.find((s) => s.id === 'ai_tool_manifest');
    assert.equal(surface.ok, true, surface.error);
    assert.equal(surface.path, '/.well-known/ai-tool/dispatched-tool.json');
  });
});

test('discovery: ai-tool probing stays bounded when the origin serves no manifests', async () => {
  const { discoveryAudit } = await import('../lib/discovery.mjs');
  const endpoints = {};
  for (let i = 0; i < 100; i++) endpoints[`/api/tool-${i}`] = {};
  const routes = discoveryRoutes({
    '/.well-known/x402.json': [200, { endpoints }],
  });
  await withFetch(routes, async (seen) => {
    const res = await discoveryAudit('https://example.com');
    const surface = res.surfaces.find((s) => s.id === 'ai_tool_manifest');
    assert.equal(surface.ok, false);
    assert.ok(res.findings.some((f) => f.code === 'AI_TOOL_MANIFEST_MISSING'));
    assert.ok(surface.attempts.length <= 48, `attempts=${surface.attempts.length}`);
    const aiToolFetches = seen.filter((p) => p.startsWith('/.well-known/ai-tool/'));
    assert.ok(aiToolFetches.length <= 49, `fetches=${aiToolFetches.length}`);
  });
});

test('root JSON handshake: rootIndex lists every paid route and discovery surface; wantsJson only matches application/json', async () => {
  const { rootIndex, wantsJson, PAID_ROUTES } = await import('../lib/root-index.mjs');
  const idx = rootIndex('https://example.test');
  assert.equal(idx.url, 'https://example.test');
  assert.equal(idx.paid_routes.length, PAID_ROUTES.length);
  assert.equal(idx.paid_routes.length, 11);
  for (const r of idx.paid_routes) assert.ok(r.url.startsWith('https://example.test/api/'));
  assert.ok(idx.discovery.x402_manifest.endsWith('/.well-known/x402.json'));
  assert.ok(idx.discovery.ai_tool_manifest.endsWith('/.well-known/ai-tool/raen-tool-worker.json'));
  assert.equal(wantsJson('application/json'), true);
  assert.equal(wantsJson('application/json, text/plain, */*'), true);
  assert.equal(wantsJson('text/html,application/xhtml+xml'), false);
  assert.equal(wantsJson(undefined), false);
});

test('service-level ai-tool manifest at the conventional slug names the service and its 11 paid tools', () => {
  const raw = readFileSync(new URL('../public/.well-known/ai-tool/raen-tool-worker.json', import.meta.url), 'utf8');
  const j = JSON.parse(raw);
  assert.equal(j.name, 'RAEN Tool Worker');
  assert.equal(j.tools.length, 11);
});

test('discovery: redirects from a probed origin are reported, never followed (SSRF guard)', async () => {
  const { discoveryAudit } = await import('../lib/discovery.mjs');
  const realFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    calls.push({ url: String(url), redirect: opts.redirect });
    return new Response(null, { status: 302, headers: { location: 'http://127.0.0.1:3000/secret', 'content-type': 'text/plain' } });
  };
  try {
    const res = await discoveryAudit('https://example.com');
    assert.ok(calls.length > 0);
    assert.ok(calls.every((c) => c.redirect === 'manual'), 'every probe must pass redirect: manual');
    assert.ok(calls.every((c) => !c.url.startsWith('http://127.0.0.1')), 'redirect target must never be fetched');
    assert.equal(res.grade, 'F');
    const manifest = res.surfaces.find((s) => s.id === 'x402_manifest');
    assert.equal(manifest.status, 302);
    assert.equal(manifest.ok, false);
    assert.deepEqual(manifest.redirect_not_followed, { status: 302, location: 'http://127.0.0.1:3000/secret' });
    assert.match(manifest.error, /redirect not followed \(HTTP 302/);
    assert.ok(res.findings.some((f) => f.code === 'X402_MANIFEST_MISSING' && /redirect not followed/.test(f.message)));
    const root = res.surfaces.find((s) => s.id === 'root_handshake');
    assert.deepEqual(root.redirect_not_followed, { status: 302, location: 'http://127.0.0.1:3000/secret' });
    assert.match(root.error, /redirect not followed \(HTTP 302/);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('discovery: server-card generator emits ready-to-serve MCP and A2A cards', async () => {
  const { generateServerCard } = await import('../lib/discovery.mjs');
  const res = await generateServerCard({ url: 'https://example.com', name: 'Acme x402', tools: 'ping: Liveness probe, quote: Price lock' });
  assert.equal(res.ok, true);
  assert.equal(res.mcp_server_card.name, 'Acme x402');
  assert.equal(res.mcp_server_card.remotes[0].url, 'https://example.com/mcp');
  assert.equal(res.mcp_server_card.tools.length, 2);
  assert.equal(res.mcp_server_card.tools[0].name, 'ping');
  assert.equal(res.mcp_server_card.tools[0].description, 'Liveness probe');
  assert.equal(res.agent_card.protocolVersion, '0.3.0');
  assert.equal(res.agent_card.url, 'https://example.com/mcp');
  assert.equal(res.agent_card.skills[1].name, 'quote');
  assert.equal(res.serve_at.mcp_server_card, 'GET https://example.com/.well-known/mcp/server-card.json');
  const def = await generateServerCard({ url: 'https://example.com', name: 'Acme x402' });
  assert.equal(def.mcp_server_card.version, '1.0.0');
  assert.equal(def.mcp_server_card.tools[0].name, 'list_tools');
});

test('discovery: fix pack audits and generates only the missing surface files', async () => {
  const { generateFixPack } = await import('../lib/discovery.mjs');
  const realFetch = globalThis.fetch;
  const routes = {
    '/.well-known/x402.json': [200, { accepts: [{ scheme: 'exact', network: 'eip155:8453' }] }],
    '/llms.txt': [200, 'paid tools: /ping $0.01'],
    '/sample': [200, { ok: true }],
    '/openapi.json': [200, { openapi: '3.1.0', paths: { '/ping': {} } }],
    '/': [200, { service: 'Demo' }],
  };
  globalThis.fetch = async (url) => {
    const path = new URL(String(url)).pathname;
    const hit = routes[path];
    if (!hit) return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: { 'content-type': 'application/json' } });
    const [status, payload] = hit;
    const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
    return new Response(body, { status, headers: { 'content-type': typeof payload === 'string' ? 'text/plain' : 'application/json' } });
  };
  try {
    const res = await generateFixPack({ url: 'https://example.com', name: 'Acme x402', tools: 'ping: Liveness probe' });
    assert.equal(res.ok, true);
    assert.equal(res.spec, 'raen.discovery-fix-pack/v1');
    assert.equal(res.audit_summary.mandatory_pass, 3);
    assert.equal(res.audit_summary.grade, 'C');
    assert.deepEqual(Object.keys(res.files).sort(), ['/.well-known/agent-card.json', '/.well-known/mcp/server-card.json', '/pricing.md']);
    assert.match(res.files['/pricing.md'], /<price_usdc>/);
    assert.equal(res.files['/llms.txt'], undefined);
    assert.equal(res.files['/sample.json'], undefined);
    assert.equal(res.files['/.well-known/mcp/server-card.json'].name, 'Acme x402');
    assert.equal(res.files['/.well-known/agent-card.json'].url, 'https://example.com/mcp');
    assert.equal(res.checklist.length, 6);
    await assert.rejects(() => generateFixPack({ url: 'http://127.0.0.1', name: 'x' }), /PRIVATE_HOST/);
    await assert.rejects(() => generateFixPack({ url: 'https://example.com', name: '' }), /MISSING_NAME/);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('bazaar search metadata: every paid route 402 carries its own buyer-intent tags', async () => {
  const { ROUTE_TAGS, ROUTE_SERVICE_NAMES } = await import('../lib/router.mjs');
  const paid = ['/api/ping', '/api/usdc-balance', '/api/gas-price', '/api/allowance-check', '/api/address-check',
    '/api/receipt-check', '/api/x402-scan', '/api/discovery-audit', '/api/server-card', '/api/discovery-fix-pack', '/api/bazaar-check'];
  for (const path of paid) {
    const res = await call(path);
    assert.equal(res.status, 402, path);
    const challenge = JSON.parse(Buffer.from(res.headers.get('payment-required'), 'base64').toString('utf8'));
    assert.deepEqual(challenge.resource.tags, ROUTE_TAGS[path], path);
    assert.ok(challenge.resource.tags.length <= 5, `${path} has at most 5 tags`);
    for (const t of challenge.resource.tags) {
      assert.ok(t.length > 0 && t.length <= 32 && /^[\x20-\x7e]+$/.test(t), `${path} tag ${t} is printable ASCII <= 32 chars`);
    }
    // body copy must agree with the header (directories read either one)
    const body = await res.json();
    assert.deepEqual(body.resource.tags, ROUTE_TAGS[path], `${path} body tags`);
    // per-route Bazaar display name: a distinct, buyer-facing serviceName per paid route
    assert.equal(challenge.resource.serviceName, ROUTE_SERVICE_NAMES[path], `${path} serviceName`);
    assert.equal(body.resource.serviceName, ROUTE_SERVICE_NAMES[path], `${path} body serviceName`);
    assert.ok(ROUTE_SERVICE_NAMES[path].length > 0 && ROUTE_SERVICE_NAMES[path].length <= 32 && /^[ -~]+$/.test(ROUTE_SERVICE_NAMES[path]), `${path} serviceName is printable ASCII <= 32 chars`);
    assert.equal(new Set(Object.values(ROUTE_SERVICE_NAMES)).size, Object.keys(ROUTE_SERVICE_NAMES).length, 'serviceNames are unique');
  }
});


test('bazaar-check: resolves payTo, diffs listings vs live 402, and grades from mocked CDP Bazaar', async () => {
  const { bazaarCheck } = await import('../lib/bazaar.mjs');
  const realFetch = globalThis.fetch;
  const PAYTO = '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f';
  const challenge = (amount) => Buffer.from(JSON.stringify({ x402Version: 2, accepts: [{ scheme: 'exact', network: 'eip155:8453', amount, payTo: PAYTO, asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' }] })).toString('base64');
  globalThis.fetch = async (url) => {
    const u = new URL(String(url));
    if (u.pathname === '/.well-known/x402.json') {
      return new Response(JSON.stringify({ accepts: [{ payTo: PAYTO }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.pathname === '/platform/v2/x402/discovery/merchant') {
      return new Response(JSON.stringify({ pagination: { limit: 20, offset: 0, total: 1 }, resources: [{ resource: 'https://example.com/ping', serviceName: 'Demo', tags: ['x402 ping'], description: 'ping', accepts: [{ amount: '1000', payTo: PAYTO, network: 'eip155:8453' }], quality: { l30DaysTotalCalls: 1, l30DaysUniquePayers: 1, lastCalledAt: '2027-01-01T00:00:00Z' }, lastUpdated: '2027-01-01T00:00:00Z' }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.pathname === '/platform/v2/x402/discovery/search') {
      return new Response(JSON.stringify({ resources: [{ resource: 'https://example.com/ping', accepts: [{ payTo: PAYTO }] }], meta: {} }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.pathname === '/ping') {
      return new Response('{}', { status: 402, headers: { 'payment-required': challenge('1000') } });
    }
    return new Response('{}', { status: 402, headers: { 'payment-required': challenge('1000') } });
  };
  try {
    const res = await bazaarCheck({ url: 'https://example.com' });
    assert.equal(res.ok, true);
    assert.equal(res.spec, 'raen.bazaar-check/v1');
    assert.deepEqual(res.pay_to, [PAYTO]);
    assert.equal(res.listings.length, 1);
    assert.equal(res.listings[0].live.ok, true);
    assert.equal(res.listings[0].live.defect, null);
    assert.equal(res.search[0].found, true);
    assert.equal(res.search[0].rank, 1);
    assert.equal(res.grade, 'A');
    assert.equal(res.pass, 5);
    assert.equal(res.total, 5);
    assert.equal(res.findings.length, 0);
    await assert.rejects(() => bazaarCheck({ url: 'http://127.0.0.1/x' }), /PRIVATE_HOST/);
    await assert.rejects(() => bazaarCheck({ url: '' }), /MISSING_URL/);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('bazaar-check: amount mismatch is a finding and downgrades the grade', async () => {
  const { bazaarCheck } = await import('../lib/bazaar.mjs');
  const realFetch = globalThis.fetch;
  const PAYTO = '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f';
  const challenge = (amount) => Buffer.from(JSON.stringify({ x402Version: 2, accepts: [{ scheme: 'exact', network: 'eip155:8453', amount, payTo: PAYTO }] })).toString('base64');
  globalThis.fetch = async (url) => {
    const u = new URL(String(url));
    if (u.pathname === '/.well-known/x402.json') return new Response(JSON.stringify({ accepts: [{ payTo: PAYTO }] }), { status: 200 });
    if (u.pathname === '/platform/v2/x402/discovery/merchant') return new Response(JSON.stringify({ pagination: { limit: 20, offset: 0, total: 1 }, resources: [{ resource: 'https://example.com/ping', tags: ['x402 ping'], accepts: [{ amount: '1000', payTo: PAYTO, network: 'eip155:8453' }], quality: {}, lastUpdated: '2027-01-01T00:00:00Z' }] }), { status: 200 });
    if (u.pathname === '/platform/v2/x402/discovery/search') return new Response(JSON.stringify({ resources: [] }), { status: 200 });
    if (u.pathname === '/ping') return new Response('{}', { status: 402, headers: { 'payment-required': challenge('2000') } });
    return new Response('{}', { status: 402, headers: { 'payment-required': challenge('1000') } });
  };
  try {
    const res = await bazaarCheck({ url: 'https://example.com' });
    assert.equal(res.grade, 'C');
    assert.ok(res.findings.some((f) => f.code === 'LISTING_AMOUNT_MISMATCH'));
    assert.ok(res.findings.some((f) => f.code === 'NOT_FOUND_IN_SEARCH'));
  } finally {
    globalThis.fetch = realFetch;
  }
});


test('bazaar-check: listings on another host sharing the same payTo are not graded as defects', async () => {
  const { bazaarCheck } = await import('../lib/bazaar.mjs');
  const realFetch = globalThis.fetch;
  const PAYTO = '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f';
  const challenge = (amount) => Buffer.from(JSON.stringify({ x402Version: 2, accepts: [{ scheme: 'exact', network: 'eip155:8453', amount, payTo: PAYTO }] })).toString('base64');
  globalThis.fetch = async (url) => {
    const u = new URL(String(url));
    if (u.pathname === '/.well-known/x402.json') return new Response(JSON.stringify({ accepts: [{ payTo: PAYTO }] }), { status: 200 });
    if (u.pathname === '/platform/v2/x402/discovery/merchant') {
      return new Response(JSON.stringify({ pagination: { limit: 20, offset: 0, total: 2 }, resources: [
        { resource: 'https://other.example.com/api/thing', tags: [], accepts: [{ amount: '5000', payTo: PAYTO, network: 'eip155:8453' }], quality: {}, lastUpdated: '2027-01-01T00:00:00Z' },
        { resource: 'https://example.com/ping', tags: ['x402 ping'], accepts: [{ amount: '1000', payTo: PAYTO, network: 'eip155:8453' }], quality: {}, lastUpdated: '2027-01-01T00:00:00Z' },
      ] }), { status: 200 });
    }
    if (u.pathname === '/platform/v2/x402/discovery/search') return new Response(JSON.stringify({ resources: [{ resource: 'https://example.com/ping', accepts: [{ payTo: PAYTO }] }] }), { status: 200 });
    if (u.pathname === '/ping') return new Response('{}', { status: 402, headers: { 'payment-required': challenge('1000') } });
    return new Response('{}', { status: 200 });
  };
  try {
    const res = await bazaarCheck({ url: 'https://example.com' });
    assert.equal(res.listings.length, 1);
    assert.equal(res.other_host_listings.length, 1);
    assert.equal(res.other_host_listings[0].resource, 'https://other.example.com/api/thing');
    assert.equal(res.grade, 'A');
    assert.equal(res.findings.length, 0);
    assert.equal(res.search[0].found, true);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('bazaar-check: zero listings on the origin host but listings on another host => ORIGIN_NOT_LISTED', async () => {
  const { bazaarCheck } = await import('../lib/bazaar.mjs');
  const realFetch = globalThis.fetch;
  const PAYTO = '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f';
  globalThis.fetch = async (url) => {
    const u = new URL(String(url));
    if (u.pathname === '/.well-known/x402.json') return new Response(JSON.stringify({ accepts: [{ payTo: PAYTO }] }), { status: 200 });
    if (u.pathname === '/platform/v2/x402/discovery/merchant') {
      return new Response(JSON.stringify({ pagination: { limit: 20, offset: 0, total: 1 }, resources: [
        { resource: 'https://other.example.com/api/thing', tags: ['x'], accepts: [{ amount: '5000', payTo: PAYTO }], quality: {}, lastUpdated: '2027-01-01T00:00:00Z' },
      ] }), { status: 200 });
    }
    if (u.pathname === '/platform/v2/x402/discovery/search') return new Response(JSON.stringify({ resources: [] }), { status: 200 });
    return new Response('{}', { status: 200 });
  };
  try {
    const res = await bazaarCheck({ url: 'https://example.com' });
    assert.equal(res.listings.length, 0);
    assert.equal(res.other_host_listings.length, 1);
    assert.equal(res.grade, 'C');
    assert.ok(res.findings.some((f) => f.code === 'ORIGIN_NOT_LISTED'));
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('x402 dependency guard: a legacy v1 X-PAYMENT envelope gets a 402 challenge, never a 500', async () => {
  // @x402/core 2.17.0 findMatchingRequirements read paymentPayload.accepted.scheme for
  // x402Version 1 without a guard -> TypeError -> HTTP 500 for every legacy v1 client.
  // 2.30.0 guards `if (!paymentPayload.accepted) return undefined` -> honest 402 challenge.
  const v1 = Buffer.from(JSON.stringify({
    x402Version: 1,
    scheme: 'exact',
    network: 'base',
    payload: {
      signature: '0x' + '00'.repeat(65),
      authorization: {
        from: '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f',
        to: '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f',
        value: '1000',
        validAfter: '0',
        validBefore: '9999999999',
        nonce: '0x' + '00'.repeat(32),
      },
    },
  })).toString('base64');
  const res = await router.fetch(new Request('http://localhost:3000/api/ping', { headers: { 'X-PAYMENT': v1 } }));
  assert.equal(res.status, 402, 'legacy v1 X-PAYMENT must get a 402 challenge, not a 500');
  const b64 = res.headers.get('payment-required');
  assert.ok(b64, 'PAYMENT-REQUIRED header present on the v1 fallback challenge');
  const challenge = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
  assert.equal(challenge.accepts[0].payTo.toLowerCase(), '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f');
  assert.equal(challenge.accepts[0].network, 'eip155:8453');
});

test('x402 dependency guard: a v2 PAYMENT-SIGNATURE without an accepted object gets a 402, never a 500', async () => {
  // @agentcash/router findVerifiableRequirements -> matchesStableFields reads
  // accepted.scheme without a guard. lib/router.mjs strips a malformed /
  // accepted-less PAYMENT-SIGNATURE so the route answers its normal challenge.
  const noAccepted = Buffer.from(JSON.stringify({
    x402Version: 2,
    scheme: 'exact',
    network: 'eip155:8453',
    payload: { signature: '0x' + '00'.repeat(65) },
  })).toString('base64');
  const garbage = 'not-base64-json';
  for (const [label, value] of [['no accepted', noAccepted], ['garbage', garbage]]) {
    const res = await router.fetch(new Request('http://localhost:3000/api/ping', { headers: { 'PAYMENT-SIGNATURE': value } }));
    assert.equal(res.status, 402, `${label}: must be a 402 challenge, not a 500`);
    const b64 = res.headers.get('payment-required');
    assert.ok(b64, `${label}: PAYMENT-REQUIRED header present`);
    const challenge = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
    assert.equal(challenge.accepts[0].payTo.toLowerCase(), '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f');
  }
});

test('402 payment_instructions tell the buyer to retry with PAYMENT-SIGNATURE (v2), not only legacy x-payment', async () => {
  const res = await call('/api/ping');
  assert.equal(res.status, 402);
  const body = await res.json();
  assert.ok(body.payment_instructions, 'payment_instructions present');
  assert.match(body.payment_instructions.step_2, /PAYMENT-SIGNATURE/, 'step_2 names the x402 v2 PAYMENT-SIGNATURE header');
  assert.match(body.payment_instructions.step_2, /payTo|original request/, 'step_2 still describes the retry');
});
