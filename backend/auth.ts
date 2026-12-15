import { createHmac, timingSafeEqual } from 'node:crypto';

export type UserRole = 'Admin' | 'Inventory Manager' | 'Analyst';
export interface AuthUser { email: string; role: UserRole }

const SESSION_TTL_SECONDS = 60 * 60 * 12;
const secret = process.env.AUTH_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'local-development-secret-change-before-deploy');

const users: Array<AuthUser & { password: string }> = [
  { email: process.env.ADMIN_EMAIL || 'admin@nova.local', password: process.env.ADMIN_PASSWORD || 'admin12345', role: 'Admin' },
  { email: process.env.MANAGER_EMAIL || 'manager@nova.local', password: process.env.MANAGER_PASSWORD || 'manager12345', role: 'Inventory Manager' },
  { email: process.env.ANALYST_EMAIL || 'analyst@nova.local', password: process.env.ANALYST_PASSWORD || 'analyst12345', role: 'Analyst' },
];

export type AgentPermission = 'read' | 'write';
const agentKeys: Array<{ key: string; permission: AgentPermission }> = [
  { key: process.env.AGENT_READ_KEY || 'local-agent-read-key-replace-before-deploy-001', permission: 'read' },
  { key: process.env.AGENT_WRITE_KEY || 'local-agent-write-key-replace-before-deploy-002', permission: 'write' },
];

export function validateAuthConfig() {
  if (!secret || secret.length < 32) throw new Error('AUTH_SECRET must be set to at least 32 characters in production.');
  if (process.env.NODE_ENV === 'production') {
    for (const key of ['ADMIN_PASSWORD', 'MANAGER_PASSWORD', 'ANALYST_PASSWORD']) {
      if (!process.env[key] || process.env[key]!.length < 12) throw new Error(`${key} must be set to at least 12 characters in production.`);
    }
    for (const key of ['AGENT_READ_KEY', 'AGENT_WRITE_KEY']) {
      if (!process.env[key] || process.env[key]!.length < 32) throw new Error(`${key} must be set to at least 32 characters in production.`);
    }
  }
}

export function authenticateAgentKey(key: string): AgentPermission | null {
  return agentKeys.find((entry) => safeEqual(entry.key, key))?.permission ?? null;
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function authenticate(email: string, password: string): { user: AuthUser; token: string } | null {
  const found = users.find((item) => safeEqual(item.email.toLowerCase(), email.trim().toLowerCase()) && safeEqual(item.password, password));
  if (!found) return null;
  const user: AuthUser = { email: found.email, role: found.role };
  const payload = Buffer.from(JSON.stringify({ ...user, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS })).toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return { user, token: `${payload}.${signature}` };
}

export function verifyToken(token: string): AuthUser | null {
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  if (!safeEqual(signature, expected)) return null;
  try {
    const value = JSON.parse(Buffer.from(payload, 'base64url').toString()) as AuthUser & { exp: number };
    if (value.exp < Date.now() / 1000 || !users.some((u) => u.email === value.email && u.role === value.role)) return null;
    return { email: value.email, role: value.role };
  } catch {
    return null;
  }
}
