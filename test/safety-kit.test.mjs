import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { CATALOG, USDC_BASE, NETWORK } from '../lib/catalog.mjs';
import { rootIndex } from '../lib/root-index.mjs';

process.env.EVM_PAYEE_ADDRESS = '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f';
process.env.CDP_API_KEY_ID = 'local-placeholder';
process.env.CDP_API_KEY_SECRET = 'local-placeholder';
process.env.BASE_URL = 'http://localhost:3000';

const ROOT = new URL('../', import.meta.url);
const CANON = '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f';
const read = (rel) => readFileSync(new URL(rel, ROOT), 'utf8');
const kit = JSON.parse(read('public/safety-kit.json'));

let router;
before(async () => {
  await import('../lib/routes.mjs');
  ({ router } = await import('../lib/router.mjs'));
});

test('safety-kit.json: identity, payee, network, asset and pricing are canonical', () => {
  assert.equal(kit.spec, 'raen.base-usdc-safety-kit/v1');
  assert.equal(kit.name, 'Base USDC Safety Kit');
  assert.equal(kit.payTo.toLowerCase(), CANON);
  assert.equal(kit.network, NETWORK);
  assert.equal(kit.asset.address.toLowerCase(), USDC_BASE.toLowerCase());
  assert.equal(kit.asset.decimals, 6);
  assert.equal(kit.pricing.per_check_usd, 0.001);
  assert.equal(kit.pricing.per_check_atomic, '1000');
  assert.equal(kit.pricing.kit_total_usd, 0.005);
  assert.equal(kit.pricing.check_count, kit.checks.length);
  assert.equal(kit.checks.length, 5);
});

test('safety-kit.json: the five checks cover exactly the Base USDC pre/post-flight routes', () => {
  assert.deepEqual(kit.checks.map((c) => c.id), [
    'address-check', 'usdc-balance', 'gas-price', 'allowance-check', 'receipt-check',
  ]);
  kit.checks.forEach((c, i) => {
    assert.equal(c.step, i + 1);
    assert.equal(c.method, 'GET');
    assert.equal(c.url, `https://raen-tool-worker.fly.dev/api/${c.id}`);
    assert.equal(c.price_usd, 0.001);
    assert.equal(c.price_atomic, '1000');
    assert.ok(Array.isArray(c.returns) && c.returns.length > 0, `${c.id} returns[]`);
    assert.ok(c.example_response && typeof c.example_response === 'object', `${c.id} example_response`);
    for (const k of Object.keys(c.example_response)) {
      assert.ok(c.returns.includes(k), `${c.id}: example_response key ${k} is listed in returns[]`);
    }
  });
});

test('safety-kit.json: every check matches the live CATALOG route, price and output fields', () => {
  for (const c of kit.checks) {
    const entry = CATALOG.find((r) => r.path === c.id && r.method === 'GET');
    assert.ok(entry, `${c.id} GET exists in lib/catalog.mjs`);
    assert.equal(entry.price, '0.001', `${c.id} catalog price is $0.001`);
    for (const f of c.returns) {
      assert.ok(entry.output.includes(f), `${c.id}: returns field ${f} is in the catalog output`);
    }
    if (c.input.query) {
      for (const k of Object.keys(c.input.query)) {
        assert.ok(entry.input[k], `${c.id}: query param ${k} is in the catalog input`);
      }
    }
  }
});

test('safety-kit: each check route returns a canonical 402 challenge at 1000 atomic USDC', async () => {
  const calls = {
    'address-check': '/api/address-check?address=0x9b8a27e03ceba490953cda8ab1291c0e13baf72f&compare=0x9b8a00000000000000000000000000000000f72f',
    'usdc-balance': '/api/usdc-balance?address=0x9b8a27e03ceba490953cda8ab1291c0e13baf72f',
    'gas-price': '/api/gas-price',
    'allowance-check': '/api/allowance-check?owner=0xfbc0eb7811d477e55261d956df39f0046e192240&spender=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    'receipt-check': '/api/receipt-check?tx=0x510327bf0795127c0b5441fddacf2613a3a0edb2ef3c8a36ebbc3b25846dbcca',
  };
  for (const c of kit.checks) {
    const res = await router.fetch(new Request(`http://localhost:3000${calls[c.id]}`));
    assert.equal(res.status, 402, `${c.id} answers 402`);
    const b64 = res.headers.get('payment-required');
    assert.ok(b64, `${c.id} PAYMENT-REQUIRED header`);
    const ch = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
    const acc = ch.accepts?.[0];
    assert.ok(acc, `${c.id} accepts[0]`);
    assert.equal(String(acc.amount), '1000', `${c.id} amount $0.001`);
    assert.equal(acc.payTo.toLowerCase(), CANON, `${c.id} payTo canonical`);
    assert.equal(acc.scheme, 'exact');
    assert.equal(acc.network, NETWORK);
  }
});

test('safety-kit: landing page, skill and machine docs exist and cross-link', () => {
  const html = read('public/safety-kit.html');
  const skill = read('public/skills/base-usdc-safety-kit.md');
  const sitemap = read('public/sitemap.xml');
  assert.match(html, /Base USDC Safety Kit/);
  assert.match(html, /\/safety-kit\.json/);
  assert.match(html, /\/skills\/base-usdc-safety-kit\.md/);
  assert.match(skill, /^---\nname: base-usdc-safety-kit/);
  for (const c of kit.checks) {
    assert.match(skill, new RegExp(`/api/${c.id}`), `skill documents ${c.id}`);
    assert.match(html, new RegExp(`/api/${c.id}`), `landing page documents ${c.id}`);
  }
  for (const p of ['/safety-kit.html', '/safety-kit.json', '/skills/base-usdc-safety-kit.md']) {
    assert.ok(sitemap.includes(`https://raen-tool-worker.fly.dev${p}`), `sitemap lists ${p}`);
  }
});

test('root handshake publishes the Safety Kit and the ai-tool index', () => {
  const root = rootIndex();
  assert.equal(root.discovery.safety_kit, 'https://raen-tool-worker.fly.dev/safety-kit.html');
  assert.equal(root.discovery.safety_kit_json, 'https://raen-tool-worker.fly.dev/safety-kit.json');
  assert.equal(root.discovery.safety_kit_skill, 'https://raen-tool-worker.fly.dev/skills/base-usdc-safety-kit.md');
  assert.equal(root.discovery.ai_tool_index, 'https://raen-tool-worker.fly.dev/.well-known/ai-tool/index.json');
  const routes = Object.fromEntries(root.paid_routes.map((r) => [r.path, r]));
  for (const c of kit.checks) {
    assert.equal(routes[`/api/${c.id}`]?.price_usd, 0.001, `root index price for ${c.id}`);
  }
});

test('ai-tool manifests are listed in x402.json and the index, and the files exist', () => {
  const x402 = JSON.parse(read('public/.well-known/x402.json'));
  const index = JSON.parse(read('public/.well-known/ai-tool/index.json'));
  assert.ok(Array.isArray(x402.ai_tool_manifests) && x402.ai_tool_manifests.length >= 5);
  assert.deepEqual(x402.ai_tool_manifests, index.manifests);
  for (const slug of index.manifests) {
    const f = new URL(`public/.well-known/ai-tool/${slug}.json`, ROOT);
    assert.ok(existsSync(f), `manifest file exists for ${slug}`);
    const m = JSON.parse(readFileSync(f, 'utf8'));
    assert.ok(m.name || m.title, `${slug} manifest has a name`);
  }
  assert.ok(index.manifests.includes('raen-tool-worker'), 'service-level ai-tool manifest is in the index');
});
