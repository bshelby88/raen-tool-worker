// CDP Bazaar visibility audit: is a seller's x402 origin listed in the CDP
// Bazaar catalog, do its listings match the live 402 challenge, and does
// Bazaar search find it? Read-only, deterministic, never pays, SSRF-guarded.
//
// Bazaar mechanics (verified 2027-01-01):
//  - GET /platform/v2/x402/discovery/merchant?payTo=<addr> lists every indexed
//    resource for a payee ({resources, pagination:{limit,offset,total}}).
//  - GET /platform/v2/x402/discovery/search?query=<q>&limit=20 (max 20)
//    returns {resources, partialResults, searchMethod, meta}.
//  - Bazaar indexes a route only after a payment settles through the CDP
//    Facilitator and drops routes with no settlement for 30 days.
import { assertPublicUrl } from './scan.mjs';

const TIMEOUT_MS = 8000;
const MAX_BYTES = 524288;
const UA = 'raen-bazaar-check/1.0 (+https://raen-tool-worker.fly.dev/llms.txt)';
const SPEC = 'raen.bazaar-check/v1';
const CDP_BASE = 'https://api.cdp.coinbase.com/platform/v2/x402/discovery';
const USDC_BASE = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
const MAX_LISTINGS = 60;
const MAX_PAGES = 5;
const MAX_PROBES = 20;
const MAX_SEARCH_QUERIES = 4;
const PROBE_CONCURRENCY = 6;

function badInput(code, message) {
  const e = new Error(`${code}: ${message}`);
  e.status = 400;
  e.code = code;
  return e;
}

async function readCapped(res, cap = MAX_BYTES) {
  if (!res.body) return { text: '', truncated: false };
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  let truncated = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const buf = Buffer.from(value);
      chunks.push(buf);
      total += buf.length;
      if (total > cap) {
        truncated = true;
        try { await reader.cancel(); } catch { /* ignore */ }
        break;
      }
    }
  } catch { /* keep what was read */ }
  return { text: Buffer.concat(chunks).subarray(0, cap).toString('utf8'), truncated };
}

async function get(url, accept = 'application/json, text/plain, */*') {
  const t0 = Date.now();
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'user-agent': UA, accept },
    });
    const { text } = await readCapped(res);
    let json = null;
    try { json = JSON.parse(text); } catch { /* not json */ }
    return { status: res.status, ok: res.status >= 200 && res.status < 300, text, json, headers: res.headers, latency_ms: Date.now() - t0 };
  } catch (err) {
    return { status: 0, ok: false, text: '', json: null, headers: null, latency_ms: Date.now() - t0, error: String(err?.message ?? err).slice(0, 160) };
  }
}

function collectPayTos(obj, out = new Set(), depth = 0) {
  if (!obj || depth > 7) return out;
  if (Array.isArray(obj)) {
    for (const it of obj) collectPayTos(it, out, depth + 1);
    return out;
  }
  if (typeof obj === 'object') {
    if (typeof obj.payTo === 'string' && /^0x[0-9a-fA-F]{40}$/.test(obj.payTo)) out.add(obj.payTo.toLowerCase());
    for (const v of Object.values(obj)) collectPayTos(v, out, depth + 1);
  }
  return out;
}

function decodeChallenge(headers, text) {
  let doc = null;
  const hdr = headers?.get?.('payment-required') ?? headers?.get?.('x-payment-required');
  if (hdr) {
    try { doc = JSON.parse(Buffer.from(hdr, 'base64').toString('utf8')); } catch { /* fall through */ }
  }
  if (!doc) {
    try { doc = JSON.parse(text); } catch { /* not json */ }
  }
  if (!doc || typeof doc !== 'object') return null;
  const accepts = Array.isArray(doc.accepts) ? doc.accepts : [];
  const first = accepts[0] && typeof accepts[0] === 'object' ? accepts[0] : null;
  return {
    x402Version: doc.x402Version ?? null,
    payTo: first?.payTo ?? null,
    amount: first?.amount != null ? String(first.amount) : (first?.maxAmountRequired != null ? String(first.maxAmountRequired) : null),
    asset: first?.asset ?? null,
    network: first?.network ?? null,
    scheme: first?.scheme ?? null,
    resourceTags: doc?.resource && typeof doc.resource === 'object' && Array.isArray(doc.resource.tags) ? doc.resource.tags : null,
  };
}

function usdc(atomic) {
  const n = Number(atomic);
  if (!Number.isFinite(n)) return null;
  return (n / 1e6).toFixed(6).replace(/\.?0+$/, '') || '0';
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return out;
}

async function fetchMerchantCatalog(payTo) {
  const listings = [];
  let total = null;
  let error = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const url = `${CDP_BASE}/merchant?payTo=${encodeURIComponent(payTo)}&limit=20&offset=${page * 20}`;
    const r = await get(url);
    if (!r.ok || !r.json) {
      error = r.error || `HTTP ${r.status}`;
      break;
    }
    const items = Array.isArray(r.json.resources) ? r.json.resources : [];
    if (r.json.pagination && typeof r.json.pagination.total === 'number') total = r.json.pagination.total;
    for (const it of items) {
      if (listings.length >= MAX_LISTINGS) break;
      listings.push(it);
    }
    if (items.length === 0) break;
    if (total != null && (page + 1) * 20 >= total) break;
  }
  return { listings, total: total ?? listings.length, error };
}

export async function bazaarCheck(input) {
  const rawUrl = typeof input?.url === 'string' ? input.url.trim() : '';
  if (!rawUrl) throw badInput('MISSING_URL', 'Pass a public seller origin, e.g. https://seller.example');
  let u;
  try {
    u = await assertPublicUrl(rawUrl);
  } catch (e) {
    throw badInput(String(e?.message ?? e), 'url must be a public http(s) origin or endpoint');
  }
  const origin = u.origin;
  const checkedAt = new Date().toISOString();

  // ---- 1. Resolve payTo(s) from the input (optional), the manifest and a live 402 ----
  const payTos = new Set();
  const sources = new Set();
  if (typeof input?.pay_to === 'string' && /^0x[0-9a-fA-F]{40}$/.test(input.pay_to.trim())) {
    payTos.add(input.pay_to.trim().toLowerCase());
    sources.add('input');
  }
  const manifestUrl = `${origin}/.well-known/x402.json`;
  const manifestRes = await get(manifestUrl);
  if (manifestRes.ok && manifestRes.json) {
    const before = payTos.size;
    collectPayTos(manifestRes.json, payTos);
    if (payTos.size > before) sources.add('manifest');
  }
  const liveRes = await get(u.href, 'application/json');
  let liveChallenge = null;
  if (liveRes.status === 402) {
    liveChallenge = decodeChallenge(liveRes.headers, liveRes.text);
    if (liveChallenge?.payTo && /^0x[0-9a-fA-F]{40}$/.test(liveChallenge.payTo)) {
      payTos.add(liveChallenge.payTo.toLowerCase());
      sources.add('live_402');
    }
  }
  const payToList = [...payTos].slice(0, 5);

  // ---- 2. Merchant catalog per payTo ----
  const listings = [];
  let catalogError = null;
  let catalogTotal = 0;
  for (const p of payToList) {
    const r = await fetchMerchantCatalog(p);
    if (r.error) catalogError = r.error;
    catalogTotal += r.total;
    for (const it of r.listings) {
      const acc = Array.isArray(it.accepts) && it.accepts[0] ? it.accepts[0] : null;
      listings.push({
        resource: it.resource ?? null,
        service_name: it.serviceName ?? null,
        tags: Array.isArray(it.tags) ? it.tags : null,
        description: typeof it.description === 'string' ? it.description : null,
        listing_amount_atomic: acc?.amount != null ? String(acc.amount) : null,
        listing_amount_usdc: acc?.amount != null ? usdc(acc.amount) : null,
        listing_pay_to: acc?.payTo ?? null,
        listing_network: acc?.network ?? null,
        listing_updated_at: it.lastUpdated ?? null,
        last_called_at: it?.quality?.lastCalledAt ?? null,
        l30_days_calls: it?.quality?.l30DaysTotalCalls ?? null,
        l30_days_unique_payers: it?.quality?.l30DaysUniquePayers ?? null,
      });
    }
  }
  // dedupe by resource URL
  const seenRes = new Set();
  const catalogListings = listings.filter((l) => {
    if (!l.resource || seenRes.has(l.resource)) return false;
    seenRes.add(l.resource);
    return true;
  });
  // A payTo can be shared by several services/hosts. Only listings whose
  // resource hostname equals the requested origin belong to this check;
  // listings for other hosts on the same payTo are reported separately and
  // never counted as defects of this origin.
  const hostOf = (res) => { try { return new URL(res).hostname.toLowerCase(); } catch { return null; } };
  const uniqListings = catalogListings.filter((l) => hostOf(l.resource) === u.hostname.toLowerCase());
  const otherHostListings = catalogListings.filter((l) => hostOf(l.resource) !== u.hostname.toLowerCase());

  // ---- 3. Probe each listing's live 402 and compare ----
  const toProbe = uniqListings.slice(0, MAX_PROBES);
  const probed = await mapLimit(toProbe, PROBE_CONCURRENCY, async (l) => {
    const r = await get(l.resource);
    const ch = r.status === 402 ? decodeChallenge(r.headers, r.text) : null;
    const liveOk = r.status === 402 && !!ch;
    const amountOk = liveOk ? (ch.amount != null && l.listing_amount_atomic != null && String(ch.amount) === String(l.listing_amount_atomic)) : null;
    const payToOk = liveOk ? (ch.payTo && l.listing_pay_to && ch.payTo.toLowerCase() === l.listing_pay_to.toLowerCase()) : null;
    let defect = null;
    if (r.status === 0) defect = 'unreachable';
    else if (r.status >= 300 && r.status < 400) defect = 'redirect_not_followed';
    else if (r.status !== 402) defect = `expected_402_got_${r.status}`;
    else if (!ch) defect = '402_without_challenge';
    else if (amountOk === false) defect = 'amount_mismatch';
    else if (payToOk === false) defect = 'payto_mismatch';
    return {
      resource: l.resource,
      status: r.status,
      ok: liveOk && amountOk !== false && payToOk !== false,
      live_amount_atomic: ch?.amount ?? null,
      live_amount_usdc: ch?.amount != null ? usdc(ch.amount) : null,
      live_pay_to: ch?.payTo ?? null,
      live_x402_version: ch?.x402Version ?? null,
      defect,
    };
  });
  const probeByResource = new Map(probed.map((p) => [p.resource, p]));
  for (const l of uniqListings) l.live = probeByResource.get(l.resource) ?? null;

  const defects = probed.filter((p) => !p.ok);

  // ---- 4. Bazaar search recall ----
  const queries = [];
  for (const l of uniqListings) {
    if (queries.length >= MAX_SEARCH_QUERIES) break;
    if (Array.isArray(l.tags) && l.tags.length) {
      const q = String(l.tags[0]).trim().slice(0, 40);
      if (q && !queries.includes(q)) queries.push(q);
    }
  }
  if (queries.length === 0 && uniqListings.length) {
    const first = uniqListings[0];
    const words = String(first.description ?? first.service_name ?? '').replace(/[^\w\s-]/g, ' ').trim().split(/\s+/).slice(0, 4).join(' ');
    if (words) queries.push(words.slice(0, 40));
  }
  if (queries.length === 0) queries.push(u.hostname);
  const listingHosts = new Set(uniqListings.map((l) => { try { return new URL(l.resource).hostname.toLowerCase(); } catch { return null; } }).filter(Boolean));
  const listingResources = new Set(uniqListings.map((l) => l.resource));
  const search = await mapLimit(queries.slice(0, MAX_SEARCH_QUERIES), 3, async (q) => {
    const r = await get(`${CDP_BASE}/search?query=${encodeURIComponent(q)}&limit=20`);
    if (!r.ok || !r.json) {
      return { query: q, ok: false, error: r.error || `HTTP ${r.status}`, results: 0, found: false, rank: null, matched_resource: null };
    }
    const res = Array.isArray(r.json.resources) ? r.json.resources : [];
    let rank = null;
    let matched = null;
    for (let i = 0; i < res.length; i++) {
      const ru = res[i]?.resource;
      if (!ru) continue;
      if (listingResources.has(ru)) { rank = i + 1; matched = ru; break; }
      try {
        const h = new URL(ru).hostname.toLowerCase();
        const acceptPayTos = collectPayTos(res[i]?.accepts);
        if (listingHosts.has(h) || payToList.some((p) => acceptPayTos.has(p))) { rank = i + 1; matched = ru; break; }
      } catch { /* ignore */ }
    }
    return { query: q, ok: true, results: res.length, found: rank != null, rank, matched_resource: matched };
  });
  const searchHits = search.filter((s) => s.found).length;

  // ---- 5. Findings + grade ----
  const findings = [];
  let grade = 'A';
  if (payToList.length === 0) {
    findings.push({
      code: 'PAY_TO_NOT_FOUND',
      severity: 'critical',
      detail: `No payTo could be resolved from ${manifestUrl} or a live 402 at ${u.href}.`,
      fix: 'Pass pay_to (0x + 40 hex) explicitly, or make GET /.well-known/x402.json and the unpaid 402 challenge include accepts[].payTo.',
    });
    grade = 'F';
  }
  if (payToList.length > 0 && uniqListings.length === 0) {
    if (otherHostListings.length > 0) {
      const hosts = [...new Set(otherHostListings.map((l) => hostOf(l.resource)))].slice(0, 5);
      findings.push({
        code: 'ORIGIN_NOT_LISTED',
        severity: 'critical',
        detail: `payTo ${payToList.join(', ')} has ${otherHostListings.length} Bazaar listing(s), but none on ${u.hostname} (other hosts on this payTo: ${hosts.join(', ')}).`,
        fix: `Settle one call per paid route on https://${u.hostname} through the CDP Facilitator (or pass a pay_to whose listings are on this host), then re-run this check. Bazaar indexes a route after a payment settles and drops routes with no settlement for 30 days.`,
      });
    } else {
      findings.push({
        code: 'NO_BAZAAR_LISTINGS',
        severity: 'critical',
        detail: `CDP Bazaar merchant catalog returned 0 listings for payTo ${payToList.join(', ')}${catalogError ? ` (catalog error: ${catalogError})` : ''}.`,
        fix: 'CDP Bazaar indexes a route only after a payment settles through the CDP Facilitator. Settle one call per route with a CDP-facilitator x402 payment (or route through the CDP facilitator), then re-run this check.',
      });
    }
    if (grade === 'A') grade = 'C';
  }
  if (catalogError && uniqListings.length > 0) {
    findings.push({
      code: 'BAZAAR_API_ERROR',
      severity: 'warning',
      detail: `CDP Bazaar merchant API error while paginating: ${catalogError}.`,
      fix: 'Retry later; the CDP Bazaar discovery API is public and occasionally rate-limits.',
    });
  }
  for (const d of defects) {
    const code = d.defect === 'amount_mismatch' ? 'LISTING_AMOUNT_MISMATCH'
      : d.defect === 'payto_mismatch' ? 'LISTING_PAYTO_MISMATCH'
        : d.defect === 'unreachable' ? 'LISTING_UNREACHABLE'
          : d.defect === 'redirect_not_followed' ? 'LISTING_REDIRECT_NOT_FOLLOWED'
            : d.defect === '402_without_challenge' ? 'LISTING_402_WITHOUT_CHALLENGE'
              : 'LISTING_NOT_402';
    findings.push({
      code,
      severity: 'error',
      resource: d.resource,
      detail: `Listing ${d.resource} probed live: status ${d.status}, defect ${d.defect} (listing amount vs live amount differ or non-402).`,
      fix: code === 'LISTING_AMOUNT_MISMATCH'
        ? 'Align the 402 accepts[0].amount with the priced listing, then settle one call so Bazaar refreshes the listing.'
        : code === 'LISTING_PAYTO_MISMATCH'
          ? 'The 402 challenge pays a different address than the listing. Fix accepts[0].payTo, then settle one call to refresh.'
          : code === 'LISTING_NOT_402' || code === 'LISTING_UNREACHABLE'
            ? 'Make the listed URL answer HTTP 402 with a payment-required header (or failover the host). Bazaar drops dead routes after 30 days without a settlement.'
            : 'Fix the redirect so the listed URL itself answers the 402 challenge.',
    });
    if (grade === 'A' || grade === 'B') grade = 'C';
  }
  if (payToList.length > 0 && uniqListings.length > 0) {
    const noTags = uniqListings.filter((l) => !Array.isArray(l.tags) || l.tags.length === 0);
    if (noTags.length) {
      findings.push({
        code: 'LISTING_TAGS_MISSING',
        severity: 'warning',
        detail: `${noTags.length} listing(s) have no tags in the Bazaar catalog (e.g. ${noTags[0].resource}).`,
        fix: 'Add 5 buyer-intent tags (each <= 32 printable ASCII chars) to the 402 resource.tags object, then settle one call per route to refresh the listing.',
      });
      if (grade === 'A') grade = 'B';
    }
    if (searchHits === 0) {
      findings.push({
        code: 'NOT_FOUND_IN_SEARCH',
        severity: 'warning',
        detail: `Bazaar search returned 0 of your listings in the top 20 for the queries tried: ${search.map((s) => `"${s.query}"`).join(', ')}.`,
        fix: 'Put the exact buyer phrases in the 402 resource.tags and resource.description, then settle one call per route to refresh the Bazaar listing (search lags the catalog by minutes).',
      });
      if (grade === 'A') grade = 'B';
    }
  }
  if (grade === 'A' && payToList.length > 0 && uniqListings.length > 0 && defects.length === 0 && searchHits === 0) grade = 'B';

  const total = 5;
  const pass =
    (payToList.length > 0 ? 1 : 0) +
    (uniqListings.length > 0 ? 1 : 0) +
    (uniqListings.length > 0 && defects.length === 0 ? 1 : 0) +
    (uniqListings.length > 0 && uniqListings.every((l) => Array.isArray(l.tags) && l.tags.length > 0) ? 1 : 0) +
    (searchHits > 0 ? 1 : 0);
  const meanings = {
    A: 'listed and visible: payTo resolved, Bazaar listings answer live 402 challenges that match, and search finds at least one listing',
    B: 'listed but not discoverable: listings are valid, but Bazaar search did not return them for the queries tried (tags/description or ranking gap)',
    C: 'listed with defects, or not listed: a listing is stale/mismatched or the payTo has no Bazaar listing yet',
    F: 'not checkable: no payTo could be resolved from the origin or input',
  };
  const summary = `grade ${grade}: ${pass}/${total} checks passed (${payToList.length} payTo, ${uniqListings.length} Bazaar listings, ${defects.length} listing defects, ${searchHits}/${search.length} search queries found)`;
  const nextStep = findings.length
    ? `Fix the ${findings.length} finding(s) listed in findings[]; re-run this check after each fix.`
    : 'No action needed: listings match live 402 challenges and Bazaar search finds them.';
  return {
    ok: true,
    spec: SPEC,
    url: u.href,
    origin,
    checked_at: checkedAt,
    pay_to: payToList,
    pay_to_source: [...sources],
    manifest: { url: manifestUrl, status: manifestRes.status, ok: manifestRes.ok && !!manifestRes.json },
    live_probe: {
      url: u.href,
      status: liveRes.status,
      x402_version: liveChallenge?.x402Version ?? null,
      amount_atomic: liveChallenge?.amount ?? null,
      amount_usdc: liveChallenge?.amount != null ? usdc(liveChallenge.amount) : null,
      pay_to: liveChallenge?.payTo ?? null,
      tags: liveChallenge?.resourceTags ?? null,
    },
    catalog_total_reported: catalogTotal,
    listings: uniqListings,
    other_host_listings: otherHostListings.map((l) => ({ resource: l.resource, service_name: l.service_name, tags: l.tags })),
    search,
    grade,
    pass,
    total,
    summary,
    meaning: meanings[grade],
    next_step: nextStep,
    findings,
    notes: [
      'CDP Bazaar indexes a route only after a payment settles through the CDP Facilitator and drops routes with no settlement for 30 days.',
      'The Bazaar merchant catalog is the authoritative listing set; search results lag the catalog by minutes.',
      'Only Bazaar listings whose resource hostname equals the requested origin are graded; listings on other hosts sharing the same payTo are returned in other_host_listings.',
      'This check is read-only: it never pays and never modifies your origin.',
    ],
  };
}

export const BAZAAR_SPEC = SPEC;
export const BAZAAR_USDC_BASE = USDC_BASE;
