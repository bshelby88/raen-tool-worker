import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './lib/facilitator-override.mjs';
import { rootIndex, wantsJson } from './lib/root-index.mjs';
await import('./lib/routes.mjs');
const { router } = await import('./lib/router.mjs');

const port = Number(process.env.PORT ?? 3000);
const PUBLIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
};
function staticFile(pathname) {
  let rel = pathname === '/' ? '/index.html' : pathname;
  // Bare /sample is an alias for /sample.json (x402-discovery-surface skill).
  if (rel === '/sample') rel = '/sample.json';
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return null;
  try {
    if (fs.statSync(file).isFile()) return file;
  } catch { /* not found */ }
  return null;
}
http.createServer(async (req, res) => {
  try {
    const url = `http://${req.headers.host}${req.url}`;
    // [PHOENIX 2027-01-01] Root-level health aliases: the paid router mounts its
    // health route at /api/health, so /health and /healthz fell through to the
    // router's route_not_found 404 and monitors/schedulers could not see the app.
    if ((req.method === 'GET' || req.method === 'HEAD') && /^\/(healthz?)$/.test(new URL(url).pathname)) {
      res.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      });
      res.end(req.method === 'HEAD' ? undefined : JSON.stringify({ status: 'ok', service: 'raen-tool-worker' }));
      return;
    }
    const chunks = [];
    for await (const c of req) chunks.push(c);
    // [PHOENIX 2027-01-01] HTTP forbids a body on GET/HEAD: passing one to the
    // Request constructor throws (500 internal_error) for clients that send
    // `curl -X GET -d '{}'`. Drop any bytes on GET/HEAD so those still get the
    // normal route response (402 quote / static / JSON index).
    const noBody = req.method === 'GET' || req.method === 'HEAD';
    const body = !noBody && chunks.length ? Buffer.concat(chunks) : undefined;
    const request = new Request(url, { method: req.method, headers: req.headers, body });
    const response = await router.fetch(request);
    // Static files from public/ (icon.png, services.html, .well-known/*, ...) only
    // when the router itself does not handle the path.
    if (response.status === 404 && (req.method === 'GET' || req.method === 'HEAD')) {
      const parsedUrl = new URL(url);
      const pathname = decodeURIComponent(parsedUrl.pathname);
      // Root JSON handshake: GET / with Accept: application/json returns the
      // machine service index; every other Accept (browsers) still gets index.html.
      if (pathname === '/' && wantsJson(req.headers.accept)) {
        const proto = /^(localhost|127\.|\[::1\])/.test(parsedUrl.hostname) ? parsedUrl.protocol : 'https:';
        const body = JSON.stringify(rootIndex(`${proto}//${parsedUrl.host}`), null, 2);
        res.writeHead(200, {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'public, max-age=300',
          'x-content-type-options': 'nosniff',
        });
        res.end(req.method === 'HEAD' ? undefined : body);
        return;
      }
      const file = staticFile(pathname);
      if (file) {
        const ext = path.extname(file).toLowerCase();
        res.writeHead(200, {
          'content-type': MIME[ext] || 'application/octet-stream',
          'cache-control': 'public, max-age=300',
          'x-content-type-options': 'nosniff',
        });
        res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(file));
        return;
      }
    }
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (err) {
    console.error('[worker] request error', err);
    res.writeHead(500, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'internal_error' }));
  }
}).listen(port, () => console.log(`worker on http://localhost:${port}`));
