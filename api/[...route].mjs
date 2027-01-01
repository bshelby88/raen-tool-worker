import '../lib/routes.mjs';
import { router } from '../lib/router.mjs';

// Vercel Node runtime (web-standard handlers). One catch-all serves every route,
// including /api/openapi.json and /api/llms.txt. The public-scheme fix lives in
// lib/router.mjs so it applies to every caller.
export const GET = (request) => router.fetch(request);
export const POST = (request) => router.fetch(request);
export const PUT = (request) => router.fetch(request);
export const PATCH = (request) => router.fetch(request);
export const DELETE = (request) => router.fetch(request);
