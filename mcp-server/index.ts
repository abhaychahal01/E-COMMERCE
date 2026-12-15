import fs from 'node:fs';
import path from 'node:path';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import express, { type Request, type Response } from 'express';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod/v4';

// Load the project root .env for local development. Hosting providers inject env vars directly.
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    const raw = match[2];
    process.env[match[1]] = ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'")))
      ? raw.slice(1, -1)
      : raw.replace(/\s+#.*$/, '');
  }
}

const PORT = Number(process.env.MCP_PORT || (process.env.NODE_ENV === 'production' ? process.env.PORT : undefined) || 3002);
const backendUrl = (process.env.BACKEND_API_URL || 'http://localhost:3001').replace(/\/$/, '');
const callerKeys = [
  { key: process.env.MCP_READ_KEY || 'local-mcp-read-key-replace-before-deploy-001', permission: 'read' as const },
  { key: process.env.MCP_WRITE_KEY || 'local-mcp-write-key-replace-before-deploy-002', permission: 'write' as const },
];

if (process.env.NODE_ENV === 'production') {
  for (const key of ['MCP_READ_KEY', 'MCP_WRITE_KEY', 'BACKEND_AGENT_READ_KEY', 'BACKEND_AGENT_WRITE_KEY']) {
    if (!process.env[key] || process.env[key]!.length < 32) throw new Error(`${key} must be at least 32 characters in production.`);
  }
  if (!process.env.BACKEND_API_URL) throw new Error('BACKEND_API_URL is required in production.');
}

type Permission = 'read' | 'write';
interface Session {
  server: McpServer;
  transport: StreamableHTTPServerTransport;
  permission: Permission;
  lastSeen: number;
}
const sessions = new Map<string, Session>();
const SESSION_TTL = 30 * 60 * 1000;

function keyPermission(req: Request): Permission | null {
  const header = req.header('authorization') || '';
  const key = header.startsWith('Bearer ') ? header.slice(7) : req.header('x-agent-key') || '';
  const candidate = Buffer.from(key);
  return callerKeys.find((entry) => {
    const expected = Buffer.from(entry.key);
    return candidate.length === expected.length && timingSafeEqual(candidate, expected);
  })?.permission ?? null;
}

async function backendRequest(permission: Permission, route: string, init?: RequestInit) {
  const backendKey = permission === 'write'
    ? (process.env.BACKEND_AGENT_WRITE_KEY || 'local-agent-write-key-replace-before-deploy-002')
    : (process.env.BACKEND_AGENT_READ_KEY || 'local-agent-read-key-replace-before-deploy-001');
  const response = await fetch(`${backendUrl}/api/agent/v1${route}`, {
    ...init,
    headers: { Authorization: `Bearer ${backendKey}`, ...(init?.headers || {}) },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body.error === 'string' ? body.error : `Backend request failed (${response.status}).`);
  return body as Record<string, any>;
}

const asText = (value: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] });

function createServer(permission: Permission) {
  const server = new McpServer({ name: 'nova-inventory-mcp', version: '1.0.0' });
  server.registerTool('products_list', {
    title: 'List products', description: 'Search the product catalog by SKU or product name.',
    inputSchema: { query: z.string().optional(), limit: z.number().int().min(1).max(100).default(25) },
  }, async ({ query, limit }) => {
    const q = query ? `?q=${encodeURIComponent(query)}` : '';
    const result = await backendRequest(permission, `/products${q}`);
    const products = (result.products || []).slice(0, limit);
    return asText({ count: products.length, products });
  });
  server.registerTool('inventory_low_stock', {
    title: 'Find low stock items', description: 'List products at or below their reorder point.',
    inputSchema: { warehouse: z.string().optional() },
  }, async ({ warehouse }) => {
    const query = warehouse ? `?warehouse=${encodeURIComponent(warehouse)}` : '';
    return asText(await backendRequest(permission, `/inventory/low-stock${query}`));
  });
  server.registerTool('inventory_summary', {
    title: 'Inventory summary', description: 'Summarize stock count, units, value, and low-stock totals.', inputSchema: {},
  }, async () => asText(await backendRequest(permission, '/inventory/summary')));
  server.registerTool('sales_summary', {
    title: 'Sales summary', description: 'Summarize order revenue and fulfillment without customer details.', inputSchema: {},
  }, async () => asText(await backendRequest(permission, '/sales/summary')));
  if (permission === 'write') {
    server.registerTool('inventory_adjust_stock', {
      title: 'Adjust stock', description: 'Add or remove stock for a SKU; stock cannot become negative.',
      inputSchema: { sku: z.string().min(1), delta: z.number().int().min(-100_000).max(100_000).refine((n) => n !== 0) },
    }, async ({ sku, delta }) => {
      const result = await backendRequest(permission, `/inventory/${encodeURIComponent(sku)}/adjust`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ delta }),
      });
      return asText(result);
    });
  }
  server.registerResource('inventory_catalog', 'inventory://products', {
    title: 'Product catalog', mimeType: 'application/json', description: 'Current catalog and stock data.',
  }, async () => {
    const result = await backendRequest(permission, '/products');
    return { contents: [{ uri: 'inventory://products', mimeType: 'application/json', text: JSON.stringify(result.products || []) }] };
  });
  server.registerPrompt('inventory_review', {
    title: 'Review inventory', description: 'Review low stock and prioritize replenishment.',
  }, async () => ({ messages: [{ role: 'user', content: { type: 'text', text: 'Call inventory_low_stock and inventory_summary. Identify the highest replenishment risks and explain the priorities.' } }] }));
  return server;
}

const app = express();
app.use(express.json({ limit: '1mb' }));
app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/mcp', (req, res, next) => {
  const permission = keyPermission(req);
  if (!permission) { res.setHeader('WWW-Authenticate', 'Bearer'); res.status(401).json({ error: 'A valid MCP key is required.' }); return; }
  res.locals.permission = permission;
  next();
});
function fail(res: Response, status: number, message: string) {
  return res.status(status).json({ jsonrpc: '2.0', error: { code: -32000, message }, id: null });
}
app.post('/mcp', async (req, res) => {
  const permission = res.locals.permission as Permission;
  const id = req.header('mcp-session-id');
  if (id) {
    const session = sessions.get(id);
    if (!session) return fail(res, 404, 'Unknown session. Initialize a new MCP session.');
    if (session.permission !== permission) return fail(res, 403, 'Session permission does not match this key.');
    session.lastSeen = Date.now();
    await session.transport.handleRequest(req, res, req.body);
    return;
  }
  if (!isInitializeRequest(req.body)) return fail(res, 400, 'Initialize an MCP session before calling tools.');
  if (sessions.size >= 1000) return fail(res, 503, 'MCP server is at session capacity.');
  const server = createServer(permission);
  let session!: Session;
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: () => randomUUID(), enableJsonResponse: true,
    onsessioninitialized: (sessionId) => { sessions.set(sessionId, session); },
  });
  session = { server, transport, permission, lastSeen: Date.now() };
  transport.onclose = () => { if (transport.sessionId) sessions.delete(transport.sessionId); void server.close(); };
  try { await server.connect(transport); await transport.handleRequest(req, res, req.body); }
  catch (error) { await transport.close(); await server.close(); if (!res.headersSent) fail(res, 500, error instanceof Error ? error.message : 'MCP request failed.'); }
});
app.get('/mcp', async (req, res) => {
  const session = sessions.get(req.header('mcp-session-id') || '');
  if (!session) return fail(res, 404, 'Unknown MCP session.');
  if (session.permission !== res.locals.permission) return fail(res, 403, 'Session permission does not match this key.');
  session.lastSeen = Date.now();
  await session.transport.handleRequest(req, res);
});
app.delete('/mcp', async (req, res) => {
  const session = sessions.get(req.header('mcp-session-id') || '');
  if (!session) return fail(res, 404, 'Unknown MCP session.');
  if (session.permission !== res.locals.permission) return fail(res, 403, 'Session permission does not match this key.');
  await session.transport.handleRequest(req, res);
});
setInterval(() => {
  const cutoff = Date.now() - SESSION_TTL;
  for (const [id, session] of sessions) if (session.lastSeen < cutoff) { sessions.delete(id); void session.transport.close(); void session.server.close(); }
}, 60_000).unref();
app.listen(PORT, () => console.log(`NOVA MCP server listening on port ${PORT}; backend: ${backendUrl}`));
