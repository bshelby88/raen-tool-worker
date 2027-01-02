// Discovery-surface audit + server-card generator (x402-discovery-surface skill).
// Probes a public seller origin for the machine-discovery surfaces agent buyers
// and directory crawlers look for, and returns a graded JSON report with per-surface
// pass/fail, findings and fix hints. Deterministic, never pays, SSRF-guarded.
import { assertPublicUrl } from './scan.mjs';

const TIMEOUT_MS = 8000;
// 512 KB: a /.well-known/x402.json manifest that carries the bazaar info+schema
// for every paid route can exceed 64 KB (raen-tool-worker's is ~114 KB across 18
// resources). A 64 KB cap truncated the manifest, JSON.parse failed, and the audit
// falsely reported X402_MANIFEST_MISSING (mandatory fail) for a healthy origin.
const MAX_BYTES = 524288;
// Bounded budget for the optional ERC-8257 ai-tool manifest surface: candidate
// slugs are discovered from the origin's own free docs, so a long route list
// must not turn the audit into an unbounded probe loop.
const MAX_AI_TOOL_SLUGS = 24;
const MAX_AI_TOOL_PATHS = MAX_AI_TOOL_SLUGS * 2;
const UA = 'raen-discovery-audit/1.0 (+https://raen-tool-worker.fly.dev/llms.txt)';
const SPEC = 'raen.discovery-audit/v1';

const MANDATORY = [
  { id: 'x402_manifest', label: 'x402 manifest', paths: ['/.well-known/x402.json', '/.well-known/x402'], code: 'X402_MANIFEST_MISSING', fix: 'Serve GET /.well-known/x402.json returning JSON with accepts[] (or resources[]/endpoints[]) naming eip155:8453, canonical USDC asset and payTo.' },
  { id: 'llms_txt', label: 'llms.txt', paths: ['/llms.txt', '/.well-known/llms.txt'], code: 'LLMS_TXT_MISSING', fix: 'Serve GET /llms.txt (text/plain) listing every paid route with its price, the payee, the facilitator and the manifest URL.' },
  { id: 'pricing_md', label: 'pricing.md', paths: ['/pricing.md', '/.well-known/pricing.md'], code: 'PRICING_MD_MISSING', fix: 'Serve GET /pricing.md (text/markdown) rendered from the same price constants your 402 challenge uses, with "live challenge is authoritative".' },
  { id: 'sample', label: 'sample', paths: ['/sample', '/sample.json'], code: 'SAMPLE_MISSING', fix: 'Serve GET /sample (JSON) returning the exact paid-response shape so agents can validate their parser before paying.' },
];

const OPTIONAL = [
  { id: 'openapi', label: 'OpenAPI spec', paths: ['/openapi.json'], code: 'OPENAPI_MISSING', fix: 'Serve GET /openapi.json (OpenAPI 3.x) with per-operation x-payment-info and 402 responses; x402scan requires it.' },
  { id: 'mcp_server_card', label: 'MCP server card', paths: ['/.well-known/mcp/server-card.json'], code: 'MCP_SERVER_CARD_MISSING', fix: 'Serve GET /.well-known/mcp/server-card.json with name, server{name,version,title}, remotes[{type:"streamable-http",url}], capabilities and tools[].' },
  { id: 'agent_card', label: 'A2A agent card', paths: ['/.well-known/agent-card.json', '/.well-known/agent.json'], code: 'AGENT_CARD_MISSING', fix: 'Serve GET /.well-known/agent-card.json with protocolVersion, name, description, url, provider, capabilities and skills[].' },
];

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

async function probe(url, accept = 'application/json, text/plain, */*') {
  const t0 = Date.now();
  try {
    // redirect: 'manual' — a buyer-supplied public origin must never be able to
    // bounce this probe into 127.0.0.1 / 6PN / cloud metadata. assertPublicUrl
    // only vets the origin, so redirects are reported, not followed.
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'user-agent': UA, accept },
    });
    const isRedirect = res.status >= 300 && res.status < 400;
    const read = isRedirect ? { text: '', truncated: false } : await readCapped(res);
    const body = read.text;
    return {
      url,
      status: res.status,
      ok: res.status >= 200 && res.status < 300,
      content_type: res.headers.get('content-type') || null,
      bytes: Buffer.byteLength(body),
      truncated: read.truncated,
      latency_ms: Date.now() - t0,
      final_url: res.url || url,
      redirect_not_followed: isRedirect
        ? { status: res.status, location: res.headers.get('location') || null }
        : undefined,
      body,
    };
  } catch (e) {
    return {
      url,
      status: null,
      ok: false,
      content_type: null,
      bytes: 0,
      latency_ms: Date.now() - t0,
      error: e?.name === 'TimeoutError' ? `timeout after ${TIMEOUT_MS}ms` : String(e?.message ?? e).slice(0, 160),
      body: '',
    };
  }
}

export async function normalizeOrigin(raw) {
  const s = String(raw ?? '').trim();
  if (!s) throw badInput('MISSING_URL', 'url is required (e.g. https://seller.example)');
  let u;
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    throw badInput('INVALID_URL', `not a parseable URL: ${s.slice(0, 120)}`);
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw badInput('INVALID_URL', 'only http(s) origins are supported');
  const origin = `${u.protocol}//${u.host}`;
  try {
    await assertPublicUrl(origin);
  } catch (e) {
    const code = String(e?.message ?? e);
    throw badInput(code === 'DNS_FAILED' ? 'DNS_FAILED' : code === 'INVALID_URL' ? 'INVALID_URL' : 'PRIVATE_HOST', `target rejected by SSRF guard (${code}); only public http(s) hosts can be probed`);
  }
  return origin;
}

function parseJson(text) {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, value: null };
  }
}

function hasEntries(v) {
  if (Array.isArray(v)) return v.length > 0;
  if (v && typeof v === 'object') return Object.keys(v).length > 0;
  return false;
}

function validateX402Manifest(j) {
  if (!j || typeof j !== 'object') return 'manifest is not a JSON object';
  // RAEN fleet manifests conventionally key endpoints by path:
  //   { endpoints: { "/api/x": { method, accepts, description } } }
  // Accept a non-empty object for any of these entry containers as well as an array.
  const present = ['accepts', 'resources', 'endpoints', 'items'].some((k) => hasEntries(j[k]));
  if (!present) return 'no accepts[]/resources[]/endpoints[]/items[] found';
  return null;
}

function validateOpenApi(j) {
  if (!j || typeof j !== 'object') return 'not a JSON object';
  if (!j.openapi && !j.swagger) return 'missing openapi/swagger version field';
  if (!j.paths || typeof j.paths !== 'object' || Object.keys(j.paths).length === 0) return 'missing paths{}';
  return null;
}

function validateMcpCard(j) {
  if (!j || typeof j !== 'object') return 'not a JSON object';
  if (!j.name && !j.server) return 'missing name/server';
  if (!Array.isArray(j.remotes) && !j.url && !j.endpoint) return 'missing remotes[]/url';
  return null;
}

function validateAgentCard(j) {
  if (!j || typeof j !== 'object') return 'not a JSON object';
  if (!j.name && !j.title) return 'missing name';
  if (!j.url && !j.endpoint && !j.skills) return 'missing url/skills';
  return null;
}

function validateAiTool(j) {
  if (!j || typeof j !== 'object') return 'not a JSON object';
  if (!j.name && !j.title) return 'missing name';
  return null;
}

async function probeSurface(origin, spec, expect) {
  const attempts = [];
  let found = null;
  let last = null;
  for (const p of spec.paths) {
    const r = await probe(origin + p);
    last = r;
    attempts.push({
      path: p,
      status: r.status,
      error: r.error || (r.redirect_not_followed
        ? `redirect not followed (HTTP ${r.redirect_not_followed.status} -> ${r.redirect_not_followed.location ?? 'no location'})`
        : undefined),
    });
    if (r.ok) { found = { ...r, path: p }; break; }
    // A 401/403/5xx is a real answer; keep probing alternate paths only on 404/405/network errors.
    if (r.status !== 404 && r.status !== 405 && r.status !== null) break;
  }
  const surface = {
    id: spec.id,
    label: spec.label,
    required: spec.required === true,
    path: found?.path ?? null,
    url: found?.url ?? origin + spec.paths[0],
    status: found?.status ?? attempts[attempts.length - 1]?.status ?? null,
    ok: false,
    content_type: found?.content_type ?? null,
    bytes: found?.bytes ?? 0,
    latency_ms: found?.latency_ms ?? null,
    redirect_not_followed: (found ?? last)?.redirect_not_followed ?? null,
    attempts,
  };
  if (!found) {
    surface.error = attempts.map((a) => (a.error ? `${a.path}: ${a.error}` : `${a.path}: ${a.status ?? 'error'}`)).join('; ');
    return { surface, json: null, body: '' };
  }
  let json = null;
  let body = found.body;
  if (expect === 'json') {
    const parsed = parseJson(found.body);
    if (!parsed.ok) {
      surface.error = found.truncated
        ? `HTTP 200 but body exceeds the ${MAX_BYTES}-byte probe limit (truncated, not valid JSON)`
        : 'HTTP 200 but body is not valid JSON';
      return { surface, json: null, body };
    }
    json = parsed.value;
  }
  return { surface, json, body };
}

function cleanSlug(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  return s.replace(/[^a-z0-9-]+/gi, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);
}

// Accepts a bare slug, a /path, or a full manifest URL and returns a slug.
function slugFromRef(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  const m = s.match(/\/\.well-known\/ai-tool\/([^/?#]+?)(?:\.json)?\/?(?:[?#].*)?$/i);
  if (m) return cleanSlug(m[1]);
  if (/^https?:\/\//i.test(s)) {
    try { return cleanSlug(new URL(s).pathname); } catch { return ''; }
  }
  return cleanSlug(s);
}

// Derive candidate slugs from a route path:
//   /api/nft-signal      -> api-nft-signal, nft-signal
//   /api/escrow/create   -> api-escrow-create, escrow-create, create
//   /summarize            -> summarize
function slugFormsForPath(rawPath) {
  let p = String(rawPath ?? '').trim();
  if (!p) return [];
  if (/^https?:\/\//i.test(p)) {
    try { p = new URL(p).pathname; } catch { return []; }
  }
  p = p.split(/[?#]/)[0];
  const segs = p.split('/').map((x) => x.trim()).filter(Boolean);
  if (!segs.length) return [];
  const forms = [];
  const pushSegs = (arr) => {
    const s = cleanSlug(arr.join('-'));
    if (s && !forms.includes(s)) forms.push(s);
  };
  pushSegs(segs);
  if (segs[0].toLowerCase() === 'api') {
    const rest = segs.slice(1);
    if (rest.length) {
      pushSegs(rest);
      pushSegs(rest.slice(-1));
    }
  }
  if (segs.length >= 2) pushSegs(segs.slice(-2));
  pushSegs(segs.slice(-1));
  return forms.slice(0, 4);
}

function addPathLike(out, v) {
  if (typeof v !== 'string' || !v.trim()) return;
  let p = v.trim();
  if (/^https?:\/\//i.test(p)) {
    try { p = new URL(p).pathname; } catch { return; }
  }
  if (p.startsWith('/')) out.push(p);
}

function endpointPathsFromManifest(j) {
  const out = [];
  if (!j || typeof j !== 'object') return out;
  if (j.endpoints && typeof j.endpoints === 'object') {
    if (Array.isArray(j.endpoints)) {
      for (const e of j.endpoints) {
        if (typeof e === 'string') addPathLike(out, e);
        else if (e && typeof e === 'object') for (const k of ['path', 'route', 'url', 'resource']) addPathLike(out, e[k]);
      }
    } else {
      for (const k of Object.keys(j.endpoints)) addPathLike(out, k);
    }
  }
  for (const key of ['resources', 'accepts', 'items']) {
    const val = j[key];
    const arr = Array.isArray(val) ? val : (val && typeof val === 'object' ? [val] : []);
    for (const e of arr) {
      if (typeof e === 'string') addPathLike(out, e);
      else if (e && typeof e === 'object') for (const k of ['resource', 'url', 'path', 'route']) addPathLike(out, e[k]);
    }
  }
  addPathLike(out, j.resource);
  return out;
}

function explicitAiToolSlugs(j) {
  const out = [];
  if (!j || typeof j !== 'object') return out;
  const push = (v) => {
    if (typeof v === 'string') { out.push(v); return; }
    if (Array.isArray(v)) { for (const x of v) push(x); return; }
    if (v && typeof v === 'object') {
      for (const k of ['slug', 'id', 'name', 'path', 'url', 'manifest']) if (typeof v[k] === 'string') out.push(v[k]);
    }
  };
  for (const k of ['ai_tool_manifests', 'ai_tool_manifest', 'ai_tool_slugs', 'ai_tool_slug', 'ai_tools', 'aiToolManifests', 'aiToolSlug']) {
    if (j[k] !== undefined) push(j[k]);
  }
  return out;
}

function slugsFromIndex(j) {
  const out = [];
  if (typeof j === 'string') return [j];
  const containers = Array.isArray(j)
    ? j
    : (j && typeof j === 'object'
      ? ['manifests', 'tools', 'slugs', 'ai_tools', 'aiToolManifests', 'items', 'entries']
        .map((k) => j[k]).filter((v) => v !== undefined)
      : []);
  for (const c of containers) {
    if (typeof c === 'string') { out.push(c); continue; }
    if (Array.isArray(c)) {
      for (const e of c) {
        if (typeof e === 'string') out.push(e);
        else if (e && typeof e === 'object') for (const k of ['slug', 'id', 'path', 'url']) if (typeof e[k] === 'string') out.push(e[k]);
      }
      continue;
    }
    if (c && typeof c === 'object') {
      for (const [k, v] of Object.entries(c)) {
        if (v && typeof v === 'object') out.push(v.slug ?? v.path ?? v.url ?? k);
        else out.push(k);
      }
    }
  }
  return out;
}

function pathsFromText(text, host) {
  const out = [];
  const s = typeof text === 'string' ? text : '';
  if (!s) return out;
  const isDocPath = (p) => /^\/\.well-known(?:\/|$)/i.test(p) || /\.(?:txt|md|markdown|json|ya?ml|xml|html?)$/i.test(p);
  for (const m of s.matchAll(/https?:\/\/[^\s<>"'`)\]]+/g)) {
    try {
      const u = new URL(m[0]);
      if ((!host || u.hostname.toLowerCase() === host) && !isDocPath(u.pathname)) out.push(u.pathname);
    } catch { /* ignore malformed URLs */ }
  }
  // Explicit route mentions: "POST /api/x" or backticked `/api/x`.
  for (const m of s.matchAll(/(?:\b(?:GET|POST|PUT|PATCH|DELETE)\s+|`)(\/[A-Za-z0-9._~/-]+)/g)) {
    if (!isDocPath(m[1])) out.push(m[1]);
  }
  return out;
}

async function discoverAiToolSlugs(origin, docs = {}) {
  const host = new URL(origin).hostname.toLowerCase();
  const slugs = [];
  const seen = new Set();
  const add = (s) => {
    const clean = slugFromRef(s);
    if (clean && !seen.has(clean) && slugs.length < MAX_AI_TOOL_SLUGS) {
      seen.add(clean);
      slugs.push(clean);
    }
  };

  // 1. Explicit slugs published in the x402 manifest (ai_tool_manifests[] / ai_tool_slug).
  for (const s of explicitAiToolSlugs(docs.x402_manifest)) add(s);

  // 2. Optional /.well-known/ai-tool/index.json listing slugs or manifests.
  const indexProbe = await probe(`${origin}/.well-known/ai-tool/index.json`);
  if (indexProbe.ok) {
    const parsed = parseJson(indexProbe.body);
    if (parsed.ok) for (const s of slugsFromIndex(parsed.value)) add(s);
  }

  // 3. Endpoint paths from the origin's own free docs -> path-derived slugs.
  const endpointPaths = [];
  if (docs.x402_manifest) endpointPaths.push(...endpointPathsFromManifest(docs.x402_manifest));
  if (docs.openapi && docs.openapi.paths && typeof docs.openapi.paths === 'object') {
    endpointPaths.push(...Object.keys(docs.openapi.paths));
  }
  const textDocs = [
    docs.llms_txt,
    docs.pricing_md,
    docs.agent_card?.description,
    ...((Array.isArray(docs.agent_card?.skills) ? docs.agent_card.skills : []).map((sk) => sk?.description)),
  ];
  for (const text of textDocs) endpointPaths.push(...pathsFromText(text, host));
  for (const p of endpointPaths) {
    for (const form of slugFormsForPath(p)) add(form);
  }
  return slugs.slice(0, MAX_AI_TOOL_SLUGS);
}

function aiToolCandidates(origin, slug, discovered = []) {
  const host = new URL(origin).hostname.toLowerCase();
  const base = host.replace(/\.fly\.dev$/, '');
  const slugs = [];
  const addSlug = (s) => {
    const clean = cleanSlug(s);
    if (clean && !slugs.includes(clean) && slugs.length < MAX_AI_TOOL_SLUGS) slugs.push(clean);
  };
  if (slug) addSlug(slug);
  for (const s of discovered) addSlug(s);
  addSlug(base);
  addSlug(base.replace(/-x402$/, ''));
  addSlug(base.split('-')[0]);
  const out = [];
  for (const s of slugs) {
    for (const p of [`/.well-known/ai-tool/${s}.json`, `/.well-known/ai-tool/${s}`]) if (!out.includes(p)) out.push(p);
  }
  return out.slice(0, MAX_AI_TOOL_PATHS);
}

function findingFor(surface, code, fix, extra) {
  return {
    code,
    severity: surface.required ? 'error' : 'warning',
    surface: surface.id,
    message: `${surface.label} not available at ${surface.url}${surface.status ? ` (HTTP ${surface.status})` : surface.error ? ` (${surface.error})` : ''}${extra ? ` — ${extra}` : ''}`,
    fix,
  };
}

export async function discoveryAudit(rawUrl, { timeoutMs = TIMEOUT_MS, aiToolSlug } = {}) {
  const origin = await normalizeOrigin(rawUrl);
  const checked_at = new Date().toISOString();
  const findings = [];
  const surfaces = [];
  const evidence = {};
  const docs = {};

  // Mandatory four surfaces (x402-discovery-surface skill)
  for (const spec of MANDATORY) {
    const expect = spec.id === 'llms_txt' || spec.id === 'pricing_md' ? 'text' : 'json';
    const { surface, json, body } = await probeSurface(origin, { ...spec, required: true }, expect);
    if (spec.id === 'llms_txt') docs.llms_txt = body;
    if (spec.id === 'pricing_md') docs.pricing_md = body;
    if (spec.id === 'x402_manifest' && json !== null) docs.x402_manifest = json;
    if (surface.status === 200 && expect === 'text' && body.trim().length === 0) {
      surface.error = 'HTTP 200 but empty body';
    } else if (surface.status === 200 && expect === 'json' && json !== null) {
      const problem = spec.id === 'x402_manifest' ? validateX402Manifest(json) : null;
      if (problem) surface.error = problem;
      else surface.ok = true;
    } else if (surface.status === 200 && expect === 'text') {
      surface.ok = true;
    }
    evidence[spec.id] = { status: surface.status, path: surface.path, content_type: surface.content_type, bytes: surface.bytes };
    surfaces.push(surface);
    if (!surface.ok) findings.push(findingFor(surface, spec.code, spec.fix, surface.error));
  }

  // Optional recommended surfaces
  for (const spec of OPTIONAL) {
    const { surface, json } = await probeSurface(origin, { ...spec, required: false }, 'json');
    if (spec.id === 'openapi' && json !== null) docs.openapi = json;
    if (spec.id === 'agent_card' && json !== null) docs.agent_card = json;
    if (surface.status === 200 && json !== null) {
      const problem = spec.id === 'openapi' ? validateOpenApi(json) : spec.id === 'mcp_server_card' ? validateMcpCard(json) : validateAgentCard(json);
      if (problem) surface.error = problem;
      else surface.ok = true;
    }
    evidence[spec.id] = { status: surface.status, path: surface.path, content_type: surface.content_type, bytes: surface.bytes };
    surfaces.push(surface);
    if (!surface.ok) findings.push(findingFor(surface, spec.code, spec.fix, surface.error));
  }

  // ERC-8257 ai-tool manifest (explicit slug, slugs published or derived from
  // the origin's own free docs, or conventional hostname slugs)
  {
    const discovered = await discoverAiToolSlugs(origin, docs);
    const paths = aiToolCandidates(origin, aiToolSlug, discovered);
    const spec = {
      id: 'ai_tool_manifest',
      label: 'ERC-8257 ai-tool manifest',
      required: false,
      paths,
      code: 'AI_TOOL_MANIFEST_MISSING',
      fix: 'Serve GET /.well-known/ai-tool/<slug>.json (ERC-8257 tool manifest with name, endpoint, inputs/outputs and pricing) and list slugs in /.well-known/x402.json (ai_tool_manifests[]) or /.well-known/ai-tool/index.json; endpoint paths in the x402 manifest/OpenAPI are probed automatically.',
    };
    const { surface, json } = await probeSurface(origin, spec, 'json');
    if (surface.status === 200 && json !== null) {
      const problem = validateAiTool(json);
      if (problem) surface.error = problem;
      else surface.ok = true;
    }
    evidence.ai_tool_manifest = { status: surface.status, path: surface.path, content_type: surface.content_type, bytes: surface.bytes };
    surfaces.push(surface);
    if (!surface.ok) findings.push(findingFor(surface, spec.code, spec.fix, surface.error));
  }

  // Root handshake: agents probe GET / with Accept: application/json (skill: front-door handshake)
  {
    const r = await probe(`${origin}/`, 'application/json');
    const parsed = r.ok ? parseJson(r.body) : { ok: false };
    const surface = {
      id: 'root_handshake',
      label: 'root JSON handshake',
      required: false,
      path: '/',
      url: `${origin}/`,
      status: r.status,
      ok: r.ok && parsed.ok && parsed.value !== null && typeof parsed.value === 'object',
      content_type: r.content_type,
      bytes: r.bytes,
      latency_ms: r.latency_ms,
      redirect_not_followed: r.redirect_not_followed ?? null,
      attempts: [{
        path: '/',
        status: r.status,
        error: r.error || (r.redirect_not_followed
          ? `redirect not followed (HTTP ${r.redirect_not_followed.status} -> ${r.redirect_not_followed.location ?? 'no location'})`
          : undefined),
      }],
    };
    if (!surface.ok) {
      surface.error = r.ok
        ? 'HTTP 200 but root did not return JSON for Accept: application/json'
        : (r.redirect_not_followed
          ? `redirect not followed (HTTP ${r.redirect_not_followed.status} -> ${r.redirect_not_followed.location ?? 'no location'})`
          : (r.error || `HTTP ${r.status}`));
      findings.push(findingFor(surface, 'ROOT_NOT_MACHINE_JSON', 'Negotiate on GET /: return a JSON service index when Accept: application/json (keep HTML for Accept: text/html).', surface.error));
    }
    evidence.root_handshake = { status: surface.status, path: '/', content_type: surface.content_type, bytes: surface.bytes };
    surfaces.push(surface);
  }

  const mandatory = surfaces.filter((s) => s.required);
  const mandatoryPass = mandatory.filter((s) => s.ok).length;
  const pass = surfaces.filter((s) => s.ok).length;
  const reachable = surfaces.some((s) => s.status !== null);
  let grade;
  if (!reachable) grade = 'F';
  else if (mandatoryPass === mandatory.length && pass === surfaces.length) grade = 'A';
  else if (mandatoryPass === mandatory.length) grade = 'B';
  else if (mandatoryPass >= 2) grade = 'C';
  else grade = 'F';

  const meanings = {
    A: 'complete: all mandatory and recommended machine-discovery surfaces answer 200 with valid content',
    B: 'usable: all mandatory discovery surfaces present; one or more recommended surfaces missing',
    C: 'incomplete: some mandatory discovery surfaces missing (llms.txt / pricing.md / sample / x402 manifest)',
    F: 'not machine-discoverable: origin unreachable or fewer than 2 mandatory surfaces present',
  };
  const summary = `grade ${grade}: ${pass}/${surfaces.length} surfaces present (${mandatoryPass}/${mandatory.length} mandatory)`;
  const next_step = grade === 'A'
    ? 'All machine-discovery surfaces respond 200. Re-run after each deploy; to grade an x402 paid route use /api/x402-scan ($0.01).'
    : grade === 'B'
      ? `Close the ${findings.length} recommended finding(s); generate missing card files with /api/server-card ($0.005).`
      : `Fix the mandatory findings first (${findings.filter((f) => f.severity === 'error').map((f) => f.code).join(', ') || 'none'}); generate missing card files with /api/server-card ($0.005).`;

  return {
    ok: true,
    spec: SPEC,
    url: String(rawUrl),
    origin,
    checked_at,
    grade,
    pass,
    total: surfaces.length,
    mandatory_pass: mandatoryPass,
    mandatory_total: mandatory.length,
    summary,
    meaning: meanings[grade],
    next_step,
    surfaces,
    findings,
    grading_rubric: {
      A: 'all mandatory + recommended surfaces 200/valid',
      B: 'all 4 mandatory surfaces pass; >=1 recommended missing',
      C: '2-3 mandatory surfaces pass',
      F: 'origin unreachable or <=1 mandatory surface passes',
    },
    spec_note: 'Surfaces per the RAEN x402-discovery-surface skill: mandatory /.well-known/x402.json, /llms.txt, /pricing.md, /sample; recommended /openapi.json, /.well-known/mcp/server-card.json, /.well-known/agent-card.json, /.well-known/ai-tool/<slug>.json, root JSON handshake.',
  };
}

function cleanName(raw) {
  const s = String(raw ?? '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (!s) throw badInput('MISSING_NAME', 'name is required (e.g. "Acme x402")');
  return s;
}

function parseTools(raw) {
  const items = Array.isArray(raw) ? raw : String(raw ?? '').split(/[\n,;]+/);
  const out = [];
  for (const item of items) {
    const s = String(item ?? '').trim();
    if (!s) continue;
    const [namePart, ...descParts] = s.split(/[:|]/);
    const name = namePart.trim().replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 48);
    if (!name) continue;
    const description = descParts.join(':').trim().slice(0, 160) || `Call the ${name} tool.`;
    out.push({ name, description });
    if (out.length >= 50) break;
  }
  return out;
}

export async function generateServerCard(input = {}) {
  const origin = await normalizeOrigin(input.url);
  const name = cleanName(input.name);
  const version = String(input.version ?? '1.0.0').trim().slice(0, 24) || '1.0.0';
  const description = String(input.description ?? '').trim().slice(0, 400) || `${name} — paid tools served over x402 on Base (eip155:8453).`;
  const tools = parseTools(input.tools);
  const generated_at = new Date().toISOString();

  const mcp_server_card = {
    name,
    version,
    description,
    websiteUrl: origin,
    server: { name, version, title: name },
    remotes: [{ type: 'streamable-http', url: `${origin}/mcp` }],
    capabilities: { tools: {} },
    tools: tools.length ? tools : [{ name: 'list_tools', description: 'Placeholder — replace with your real tools.' }],
    resources: [`${origin}/openapi.json`, `${origin}/llms.txt`],
    generated_by: 'https://raen-tool-worker.fly.dev/api/server-card',
    generated_at,
  };

  const agent_card = {
    protocolVersion: '0.3.0',
    name,
    description,
    url: `${origin}/mcp`,
    version,
    provider: { organization: name, url: origin },
    capabilities: { streaming: false, pushNotifications: false, stateTransitionHistory: false },
    defaultInputModes: ['application/json'],
    defaultOutputModes: ['application/json', 'text/plain'],
    skills: (tools.length ? tools : [{ name: 'list_tools', description: 'Replace with your real skills.' }]).map((t) => ({
      id: t.name,
      name: t.name,
      description: t.description,
      tags: ['x402'],
    })),
    generated_by: 'https://raen-tool-worker.fly.dev/api/server-card',
    generated_at,
  };

  return {
    ok: true,
    spec: 'raen.server-card/v1',
    generated_at,
    name,
    origin,
    mcp_server_card,
    agent_card,
    serve_at: {
      mcp_server_card: `GET ${origin}/.well-known/mcp/server-card.json`,
      agent_card: `GET ${origin}/.well-known/agent-card.json`,
    },
    verify_with: `GET https://raen-tool-worker.fly.dev/api/discovery-audit?url=${encodeURIComponent(origin)} ($0.01, x402) grades all discovery surfaces of this origin.`,
    notes: [
      'These are ready-to-serve JSON documents: write each object to the path under serve_at and return content-type application/json.',
      'Edit the placeholder tools before publishing; the generator never fetches or modifies your origin.',
      'Live 402 challenges remain the source of truth for prices.',
    ],
  };
}

// Fix pack: run the full discovery audit, then generate every file we can
// generate safely for the surfaces that are missing, plus an ordered checklist.
export async function generateFixPack(input = {}) {
  const origin = await normalizeOrigin(input.url);
  const name = cleanName(input.name);
  const audit = await discoveryAudit(input.url, { aiToolSlug: input.ai_tool_slug });
  const card = await generateServerCard({
    url: origin,
    name,
    description: input.description,
    tools: input.tools,
    version: input.version,
  });
  const tools = card.mcp_server_card.tools || [];

  const byId = Object.fromEntries(audit.surfaces.map((s) => [s.id, s]));
  const missing = (id) => !(byId[id] && byId[id].ok);
  const files = {};
  if (missing('mcp_server_card')) files['/.well-known/mcp/server-card.json'] = card.mcp_server_card;
  if (missing('agent_card')) files['/.well-known/agent-card.json'] = card.agent_card;
  if (missing('pricing_md')) {
    files['/pricing.md'] = [
      `# ${name} — pricing`,
      '',
      `All prices in USDC on Base (eip155:8453). The live 402 challenge is authoritative; this sheet is generated and must not drift from your price constants.`,
      '',
      '| Tool | Price (USDC) | Notes |',
      '|---|---|---|',
      ...tools.map((t) => `| \`${t.name}\` | <price_usdc> | ${t.description} |`),
      '',
      '- Network: eip155:8453 (Base)',
      '- Asset: USDC 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
      '- Payee: <your payTo address>',
      '- Facilitator: <your facilitator URL>',
      '',
      'Discovery: /openapi.json, /llms.txt, /pricing.md, /sample, /.well-known/x402.json, /.well-known/mcp/server-card.json, /.well-known/agent-card.json',
      '',
      'Replace every <placeholder> with your real constants before publishing.',
    ].join('\n');
  }
  if (missing('llms_txt')) {
    files['/llms.txt'] = [
      `${name} — x402 paid tools on Base (USDC).`,
      '',
      ...tools.map((t) => `GET/POST /${t.name} — ${t.description}`),
      '',
      'Pay the 402 challenge with any x402 client. The live 402 challenge is the source of truth for prices.',
      'Discovery: /openapi.json, /llms.txt, /pricing.md, /sample, /.well-known/x402.json, /.well-known/mcp/server-card.json, /.well-known/agent-card.json',
      `Origin: ${origin}`,
      '',
      'Replace route paths and prices with your real ones before publishing.',
    ].join('\n');
  }
  if (missing('sample')) {
    files['/sample.json'] = {
      service: name,
      note: 'Replace each entry with the exact shape of your paid response before publishing. Free route: must return HTTP 200 without payment.',
      samples: tools.map((t) => ({
        route: `/${t.name}`,
        method: 'POST',
        request: { example: 'input matching your published schema' },
        response: { ok: true, result: { example: 'exact paid-response shape, values vary' } },
      })),
    };
  }

  const checklist = [
    '1. Serve every file in `files` at its exact path with content-type application/json (JSON) or text/markdown / text/plain (text), ABOVE any payment middleware — these MUST answer HTTP 200 without payment.',
    '2. Replace every <placeholder> (prices, payee, facilitator, route paths) with the same constants your 402 challenge uses.',
    '3. Write /sample.json to /sample (same body) so agents probing either path get HTTP 200.',
    '4. Ensure /.well-known/x402.json returns JSON with accepts[] naming eip155:8453, the USDC asset and your payTo (this audit never generates the manifest for you).',
    '5. Ensure /openapi.json exists (OpenAPI 3.x with per-operation x-payment-info) — x402scan requires it.',
    `6. Re-run the audit: GET https://raen-tool-worker.fly.dev/api/discovery-audit?url=${encodeURIComponent(origin)} ($0.01, x402) until grade A/B.`,
  ];

  return {
    ok: true,
    spec: 'raen.discovery-fix-pack/v1',
    generated_at: new Date().toISOString(),
    name,
    origin,
    audit_summary: {
      grade: audit.grade,
      pass: audit.pass,
      total: audit.total,
      mandatory_pass: audit.mandatory_pass,
      mandatory_total: audit.mandatory_total,
      summary: audit.summary,
      findings: audit.findings.map((f) => ({ code: f.code, severity: f.severity, surface: f.surface, fix: f.fix })),
    },
    files,
    checklist,
    verify_with: `GET https://raen-tool-worker.fly.dev/api/discovery-audit?url=${encodeURIComponent(origin)} ($0.01, x402) grades all discovery surfaces of this origin.`,
    notes: [
      'The fix pack never fetches, writes to or modifies your origin.',
      'Only files for surfaces that failed the audit are included; passing surfaces are left alone.',
      'Generated templates contain <placeholders> and must be reviewed before publishing.',
      'Live 402 challenges remain the source of truth for prices.',
    ],
  };
}
