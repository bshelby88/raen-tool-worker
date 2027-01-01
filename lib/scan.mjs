// x402 correctness scan: probe any public x402 endpoint (unpaid) and grade its 402.
// Same defect taxonomy as ops/correctness-bureau/probe.mjs, condensed for a paid call.
import { lookup as dnsLookup } from 'node:dns/promises';

const USDC_BASE = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
const BASE_NET = 'eip155:8453';
const TIMEOUT_MS = 8000;

const MEANINGS = {
  A: 'clean: well-formed 402, USDC on Base offered, advertised terms plausible',
  B: 'works, with warnings (unit / latency)',
  C: 'broken or misleading 402',
  F: 'dead: no 402 at all',
};

// SSRF guard: public http(s) hosts only. Rejects literal private hosts AND
// hostnames whose DNS resolution returns any private/loopback/link-local IP.
function ipv6Hextets(address) {
  const parts = address.split('::');
  if (parts.length > 2) return null;
  const head = parts[0] ? parts[0].split(':') : [];
  const tail = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
  for (const seg of [head, tail]) {
    if (seg.length && seg[seg.length - 1].includes('.')) {
      const v4 = seg[seg.length - 1].split('.').map(Number);
      if (v4.length !== 4 || v4.some((x) => Number.isNaN(x) || x > 255)) return null;
      seg.splice(seg.length - 1, 1, ((v4[0] << 8) | v4[1]).toString(16), ((v4[2] << 8) | v4[3]).toString(16));
    }
  }
  const missing = 8 - head.length - tail.length;
  if (parts.length === 1 ? head.length !== 8 : missing < 0) return null;
  const nums = (parts.length === 2 ? [...head, ...Array(missing).fill('0'), ...tail] : head).map((h) => parseInt(h || '0', 16));
  if (nums.length !== 8 || nums.some(Number.isNaN)) return null;
  return nums;
}

export function isPrivateAddress(address) {
  const a = String(address ?? '').trim().toLowerCase();
  if (!a) return true;
  if (a.includes(':')) {
    const h = ipv6Hextets(a);
    if (!h) return true;
    const [h0, h1, h2, h3, h4, h5, h6, h7] = h;
    const isZero = (x, i) => x === 0;
    if (h.every((x) => x === 0)) return true; // ::
    if (h.slice(0, 6).every(isZero)) return true; // ::1 loopback and ::a.b.c.d (IPv4-compatible)
    if (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0 && h5 === 0xffff) {
      return isPrivateAddress(`${h6 >> 8}.${h6 & 255}.${h7 >> 8}.${h7 & 255}`); // IPv4-mapped
    }
    if ((h0 & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
    if ((h0 & 0xffc0) === 0xfe80) return true; // fe80::/10 link local
    if ((h0 & 0xff00) === 0xff00) return true; // multicast
    return false;
  }
  const parts = a.split('.');
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p) || Number(p) > 255)) return true;
  const [a1, a2] = parts.map(Number);
  return (
    a1 === 0 || a1 === 10 || a1 === 127 ||
    (a1 === 100 && a2 >= 64 && a2 <= 127) || // CGNAT 100.64.0.0/10
    (a1 === 169 && a2 === 254) ||
    (a1 === 172 && a2 >= 16 && a2 <= 31) ||
    (a1 === 192 && a2 === 168) ||
    a1 >= 224
  );
}

export async function assertPublicUrl(raw, lookup = dnsLookup) {
  let u;
  try { u = new URL(raw); } catch { throw new Error('INVALID_URL'); }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('INVALID_URL');
  const h = u.hostname.toLowerCase();
  const blocked =
    h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.internal') || h.endsWith('.local') ||
    /^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) || h === '0.0.0.0' || h === '[::1]' || h === '::1' || h.startsWith('[');
  if (blocked) throw new Error('PRIVATE_HOST');
  // Resolve the hostname and reject any private IP it points at.
  let addrs;
  try {
    addrs = await lookup(h, { all: true, verbatim: true });
  } catch {
    throw new Error('DNS_FAILED');
  }
  if (!Array.isArray(addrs) || addrs.length === 0) throw new Error('DNS_FAILED');
  if (addrs.some((x) => isPrivateAddress(typeof x === 'string' ? x : x.address))) throw new Error('PRIVATE_HOST');
  return u;
}

function parseChallenge(body, headers) {
  const accepts = [];
  let x402Version = null;
  const take = (o) => {
    if (!o) return;
    accepts.push({
      scheme: o.scheme ?? null,
      network: o.network ?? null,
      amount: o.maxAmountRequired != null ? String(o.maxAmountRequired) : (o.amount != null ? String(o.amount) : null),
      asset: o.asset ?? null,
      payTo: o.payTo ?? null,
    });
  };
  try {
    const j = JSON.parse(body);
    x402Version = j.x402Version ?? null;
    for (const a of j.accepts ?? []) take(a);
    if (j.paymentRequirements) take(j.paymentRequirements);
  } catch { /* not json */ }
  const hdr = headers.get('payment-required') ?? headers.get('x-payment-required');
  if (hdr) {
    try {
      const h = JSON.parse(Buffer.from(hdr, 'base64').toString('utf8'));
      for (const a of h.accepts ?? []) take(a);
      if (x402Version == null) x402Version = h.x402Version ?? null;
    } catch { /* undecodable */ }
  }
  const seen = new Set(), uniq = [];
  for (const a of accepts) {
    const k = `${a.network}|${a.asset}|${a.amount}|${a.payTo}`.toLowerCase();
    if (!seen.has(k)) { seen.add(k); uniq.push(a); }
  }
  return { x402Version, accepts: uniq };
}

function grade(defects) {
  if (defects.includes('DEAD')) return 'F';
  if (defects.some((d) => ['MALFORMED_402', 'NO_JSON', 'WRONG_NETWORK', 'NON_USDC_ASSET', 'PAYEE_MISMATCH', 'PRICE_DRIFT'].includes(d))) return 'C';
  if (defects.length) return 'B';
  return 'A';
}

export async function scanEndpoint(raw, { timeoutMs = TIMEOUT_MS } = {}) {
  const url = await assertPublicUrl(raw);
  const t0 = Date.now();
  const row = { url: String(url), method_used: 'GET', defects: [], accepts: [] };
  try {
    const doFetch = (method) => fetch(String(url), {
      method,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: method === 'POST'
        ? { 'user-agent': 'raen-correctness-scan/1.0', accept: 'application/json, */*', 'content-type': 'application/json' }
        : { 'user-agent': 'raen-correctness-scan/1.0', accept: 'application/json, */*' },
      body: method === 'POST' ? '{}' : undefined,
    });
    let res = await doFetch('GET');
    if (res.status === 405) { res = await doFetch('POST'); row.method_used = 'POST'; }
    row.status = res.status;
    row.latency_ms = Date.now() - t0;
    const body = (await res.text()).slice(0, 65536);
    row.content_type = res.headers.get('content-type');
    if (res.status !== 402) {
      row.defects.push('DEAD');
      row.note = `http ${res.status}`;
    } else {
      const ch = parseChallenge(body, res.headers);
      row.x402_version = ch.x402Version;
      row.accepts = ch.accepts.slice(0, 6);
      row.n_options = ch.accepts.length;
      const jsonLike = (row.content_type ?? '').includes('json') || body.trim().startsWith('{');
      if (!jsonLike && ch.accepts.length === 0) row.defects.push('NO_JSON');
      if (ch.accepts.length === 0) row.defects.push('MALFORMED_402');
      const onBase = ch.accepts.filter((a) => a.network === BASE_NET);
      if (ch.accepts.length && onBase.length === 0) row.defects.push('WRONG_NETWORK');
      const baseUsdc = onBase.filter((a) => (a.asset ?? '').toLowerCase() === USDC_BASE);
      if (onBase.length && baseUsdc.length === 0) row.defects.push('NON_USDC_ASSET');
      for (const a of baseUsdc) {
        const n = Number(a.amount);
        if (!Number.isFinite(n) || n < 1 || n > 100e6) row.defects.push('UNIT_SUSPECT');
      }
    }
    if (row.latency_ms > 5000) row.defects.push('SLOW');
  } catch (e) {
    row.status = null;
    row.latency_ms = Date.now() - t0;
    row.defects.push('DEAD');
    row.note = e.name === 'TimeoutError' ? `timeout after ${timeoutMs}ms` : String(e.message ?? e).slice(0, 120);
  }
  row.defects = [...new Set(row.defects)];
  row.grade = grade(row.defects);
  row.meaning = MEANINGS[row.grade];
  row.next_step = row.grade === 'A'
    ? 'Nothing to fix in the 402 itself. Consider the paid deep audit for pricing/payee/discovery review.'
    : 'The paid fix report (raen-crown-run correctness-bureau) turns this into a ranked repair list. Free repair hint: ensure the 402 body is JSON, offers at least one Base-USDC accept, and keeps payTo/prices matching your directory listing.';
  return row;
}
