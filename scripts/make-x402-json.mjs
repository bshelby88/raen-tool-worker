#!/usr/bin/env node
// Build public/.well-known/x402.json from the LIVE 402 responses, so the
// discovery document can never drift from what the worker actually charges.
import { writeFileSync } from 'node:fs';

const BASE = process.argv[2] ?? 'https://raen-tool-worker.fly.dev';
const OUT = process.argv[3] ?? 'public/.well-known/x402.json';

// MUST list every `.paid()` route in lib/routes.mjs (GET and POST variants).
// test/x402-manifest.test.mjs fails if this list and lib/routes.mjs diverge.
const routes = [
  ['GET', '/api/ping'],
  ['GET', '/api/address-check'],
  ['POST', '/api/address-check'],
  ['GET', '/api/receipt-check'],
  ['POST', '/api/receipt-check'],
  ['GET', '/api/usdc-balance'],
  ['POST', '/api/usdc-balance'],
  ['GET', '/api/gas-price'],
  ['GET', '/api/allowance-check'],
  ['POST', '/api/allowance-check'],
  ['GET', '/api/x402-scan'],
  ['POST', '/api/x402-scan'],
  ['GET', '/api/discovery-audit'],
  ['POST', '/api/discovery-audit'],
  ['GET', '/api/server-card'],
  ['POST', '/api/server-card'],
  ['GET', '/api/discovery-fix-pack'],
  ['POST', '/api/discovery-fix-pack'],
  ['GET', '/api/bazaar-check'],
  ['POST', '/api/bazaar-check'],
];

const resources = [];
for (const [method, path] of routes) {
  const r = await fetch(BASE + path, { method, headers: method === 'POST' ? { 'content-type': 'application/json' } : {}, body: method === 'POST' ? '{}' : undefined });
  if (r.status !== 402) {
    console.error(`SKIP ${method} ${path}: status ${r.status} (expected 402)`);
    continue;
  }
  // The canonical payment requirements ride in the base64 PAYMENT-REQUIRED header;
  // the JSON body may carry only a stub.
  let pr = null;
  const hdr = r.headers.get('payment-required');
  if (hdr) {
    try { pr = JSON.parse(Buffer.from(hdr, 'base64').toString('utf8')); } catch { /* fall through */ }
  }
  if (!pr) {
    try { pr = await r.json(); } catch { pr = {}; }
  }
  // Carry the route description the live 402 already publishes: Agent402's
  // seller crawler reads a manifest entry's `description` (fallback `summary`)
  // and the router ranks on slug + name + description, so omitting it left all
  // 30 tools with description:null in the index.
  const description = typeof pr?.resource?.description === 'string' ? pr.resource.description.trim() : '';
  const tags = Array.isArray(pr?.resource?.tags) ? pr.resource.tags.filter((t) => typeof t === 'string' && t.trim()) : [];
  resources.push({
    resource: pr?.resource?.url ?? BASE + path,
    method,
    type: 'http',
    x402Version: pr?.x402Version ?? 2,
    ...(description ? { description } : {}),
    ...(tags.length ? { tags } : {}),
    accepts: pr?.accepts ?? [],
    extensions: pr?.extensions ?? {},
  });
}

// ERC-8257 ai-tool manifests served from public/.well-known/ai-tool/.
// Published here so discovery auditors find them without probing every slug
// (lib/discovery.mjs reads ai_tool_manifests[] first).
const aiToolManifests = [
  'raen-tool-worker',
  'raen-address-guard',
  'raen-receipt-verifier',
  'raen-x402-scanner',
  'raen-members-pass',
];

writeFileSync(OUT, JSON.stringify({ version: 2, ai_tool_manifests: aiToolManifests, resources }, null, 2));
console.log(`wrote ${OUT}: ${resources.length} resources, ${aiToolManifests.length} ai-tool manifests`);
