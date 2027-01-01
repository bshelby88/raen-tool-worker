// Minimal MCP (Model Context Protocol) server over streamable HTTP, JSON-RPC 2.0.
// Exposes the worker's free discovery/membership tools so any MCP client can
// find and understand RAEN's paid catalog without npm or an install step.
import { CATALOG, NETWORK, REPAIR_CODES, USDC_BASE, payee, repair } from './catalog.mjs';

const PROTOCOL_VERSION = '2025-06-18';
const SERVER_INFO = { name: 'raen-tool-worker', version: '1.0.0' };

const TOOLS = [
  {
    name: 'list_offers',
    description: 'The live paid catalog: every x402 route, its price, input and output fields, and the payee.',
    inputSchema: { type: 'object', properties: {} },
    handler: () => ({
      payee: payee(), network: NETWORK, asset: USDC_BASE,
      offers: CATALOG.map((r) => ({ path: `/api/${r.path}`, method: r.method, price_usdc: r.price, summary: r.summary, input: r.input, output: r.output })),
    }),
  },
  {
    name: 'quote_price',
    description: 'Price-lock quote for one route. Arguments: { path, method? }.',
    inputSchema: { type: 'object', properties: { path: { type: 'string' }, method: { type: 'string' } }, required: ['path'] },
    handler: ({ path, method }) => {
      const m = (method ?? 'GET').toUpperCase();
      const want = String(path ?? '').replace(/^\/?api\/?/, '').replace(/^\//, '');
      const offer = CATALOG.find((r) => r.path === want && r.method === m);
      if (!offer) return { ok: false, error: repair('UNKNOWN_ROUTE') };
      return { ok: true, path: `/api/${offer.path}`, method: offer.method, amount: offer.price, asset: USDC_BASE, recipient: payee(), network: NETWORK, expires_in_seconds: 60 };
    },
  },
  {
    name: 'onboarding',
    description: 'How to pay this worker: payee, network, asset, repair codes and the paid tools.',
    inputSchema: { type: 'object', properties: {} },
    handler: () => ({ payee: payee(), network: NETWORK, asset: USDC_BASE, repair_codes: REPAIR_CODES, tools: CATALOG.map((r) => `/api/${r.path} ${r.method} $${r.price}`) }),
  },
  {
    name: 'scan_x402_instructions',
    description: 'How to get an x402 endpoint scanned and graded. The scan itself is paid ($0.01).',
    inputSchema: { type: 'object', properties: { url: { type: 'string' } } },
    handler: ({ url }) => ({
      paid: true,
      how: `GET ${process.env.BASE_URL ?? ''}/api/x402-scan?url=<endpoint> - pay the 402 in USDC on Base, then the graded report is returned.`,
      target: url ?? null,
      free_index: `${process.env.BASE_URL ?? ''}/correctness-index.md`,
    }),
  },
  {
    name: 'discovery_audit_instructions',
    description: 'How to get a seller origin audited for x402 machine-discovery surfaces (x402 manifest, llms.txt, pricing.md, sample, openapi, MCP server card, A2A agent card, ai-tool manifest, root JSON). The audit itself is paid ($0.01).',
    inputSchema: { type: 'object', properties: { url: { type: 'string' } } },
    handler: ({ url }) => ({
      paid: true,
      how: `GET ${process.env.BASE_URL ?? ''}/api/discovery-audit?url=<origin> - pay the 402 in USDC on Base, then the graded discovery report (grade A-F, per-surface pass/fail, findings, fix hints) is returned.`,
      target: url ?? null,
      free_docs: [`${process.env.BASE_URL ?? ''}/pricing.md`, `${process.env.BASE_URL ?? ''}/sample`],
    }),
  },
  {
    name: 'server_card_instructions',
    description: 'How to generate ready-to-serve MCP server-card and A2A agent-card JSON documents for your origin. The generator itself is paid ($0.005).',
    inputSchema: { type: 'object', properties: { url: { type: 'string' }, name: { type: 'string' } } },
    handler: ({ url, name }) => ({
      paid: true,
      how: `GET ${process.env.BASE_URL ?? ''}/api/server-card?url=<origin>&name=<service> (optional &tools=name:description,name2:description) - pay the 402 in USDC on Base, then mcp_server_card + agent_card JSON are returned.`,
      target: url ?? null,
      suggested_name: name ?? null,
      verify_with: `${process.env.BASE_URL ?? ''}/api/discovery-audit?url=<origin>`,
    }),
  },
];

function toolResult(name, data) {
  return { content: [{ type: 'text', text: JSON.stringify({ tool: name, result: data }, null, 2) }] };
}

function errorResp(id, code, message) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

export function handleMcp(msg) {
  const { id, method, params } = msg ?? {};
  const isNotification = id === undefined || id === null;
  if (method === 'initialize') {
    return { jsonrpc: '2.0', id, result: { protocolVersion: PROTOCOL_VERSION, capabilities: { tools: {} }, serverInfo: SERVER_INFO } };
  }
  if (method === 'notifications/initialized' || method === 'ping') {
    return isNotification ? null : { jsonrpc: '2.0', id, result: {} };
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) } };
  }
  if (method === 'tools/call') {
    const t = TOOLS.find((x) => x.name === params?.name);
    if (!t) return errorResp(id, -32602, `unknown tool: ${params?.name}`);
    try {
      return { jsonrpc: '2.0', id, result: toolResult(t.name, t.handler(params?.arguments ?? {})) };
    } catch (e) {
      return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: `error: ${e.message}` }], isError: true } };
    }
  }
  if (isNotification) return null;
  return errorResp(id, -32601, `method not found: ${method}`);
}
