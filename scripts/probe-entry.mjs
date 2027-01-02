// Probe: does the api entry rewrite an http request URL to https?
import { GET } from '../api/%5B...route%5D.mjs';

const r = await GET(new Request('http://raen-tool-worker.fly.dev/api/ping'));
const h = r.headers.get('payment-required');
const j = JSON.parse(Buffer.from(h, 'base64').toString());
console.log('status', r.status, '| resource url:', j.resource?.url);
