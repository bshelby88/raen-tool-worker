import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const CANON = '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f';

function paidRoutesFromRouterSource() {
  const src = readFileSync(new URL('lib/routes.mjs', ROOT), 'utf8');
  const re = /\.route\(\{\s*path:\s*'([^']+)',\s*method:\s*'([A-Z]+)'\s*\}\)/g;
  const hits = [...src.matchAll(re)];
  const out = [];
  for (let i = 0; i < hits.length; i++) {
    const start = hits[i].index;
    const end = i + 1 < hits.length ? hits[i + 1].index : src.length;
    const block = src.slice(start, end);
    if (/\.paid\(/.test(block)) out.push(`${hits[i][2]} /api/${hits[i][1]}`);
  }
  return out;
}

function routesFromGeneratorSource() {
  const src = readFileSync(new URL('scripts/make-x402-json.mjs', ROOT), 'utf8');
  const re = /\['(GET|POST)',\s*'(\/api\/[^']+)'\]/g;
  return [...src.matchAll(re)].map((m) => `${m[1]} ${m[2]}`);
}

test('make-x402-json.mjs lists every paid route in lib/routes.mjs (no drift)', () => {
  const paid = paidRoutesFromRouterSource().sort();
  const listed = routesFromGeneratorSource().sort();
  assert.ok(paid.length >= 18, `expected at least 18 paid routes, got ${paid.length}`);
  assert.deepEqual(listed, paid, 'scripts/make-x402-json.mjs route list must equal the .paid() routes in lib/routes.mjs');
});

test('public/.well-known/x402.json covers every paid route with canonical payTo and an amount', () => {
  const doc = JSON.parse(readFileSync(new URL('public/.well-known/x402.json', ROOT), 'utf8'));
  const paid = paidRoutesFromRouterSource().sort();
  assert.ok(Array.isArray(doc.resources) && doc.resources.length > 0, 'resources[] present');
  const listed = doc.resources
    .map((r) => {
      const path = new URL(r.resource).pathname;
      return `${r.method} ${path}`;
    })
    .sort();
  assert.deepEqual(listed, paid, 'served manifest must name every paid route exactly once');
  for (const r of doc.resources) {
    const acc = r.accepts?.[0];
    assert.ok(acc, `${r.resource} has accepts[0]`);
    assert.equal(String(acc.payTo).toLowerCase(), CANON, `${r.resource} payTo canonical`);
    assert.equal(acc.scheme, 'exact');
    assert.equal(acc.network, 'eip155:8453');
    assert.ok(Number(acc.amount) > 0, `${r.resource} amount > 0`);
    // Agent402's seller crawler reads a manifest entry's description (and the
    // router ranks on slug + name + description): every resource must carry
    // the same description its live 402 publishes.
    assert.ok(typeof r.description === 'string' && r.description.length > 0,
      `${r.method} ${r.resource} carries a description`);
    assert.ok(Array.isArray(r.tags) && r.tags.length > 0,
      `${r.method} ${r.resource} carries tags`);
  }
});
