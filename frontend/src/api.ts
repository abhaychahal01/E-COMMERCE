import type {
  AppSettings,
  AgentConfig,
  AgentLog,
  ChatMessage,
  DateRangeKey,
  NotificationItem,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  WarehouseName,
} from '../../backend/shared/types';

export interface DashboardData {
  kpis: {
    totalProducts: number;
    inventoryValue: number;
    totalSales: number;
    salesDelta: string;
    salesNote: string;
    lowStockCount: number;
    criticalCount: number;
  };
  salesSeries: { label: string; sales: number; target: number }[];
  distribution: { category: ProductCategory; percentage: number; count: number }[];
  recentOrders: Order[];
  lowStockAlerts: Product[];
  pendingOrdersCount: number;
  totalOrdersCount: number;
}

export interface WarehouseSummary {
  id: string;
  code: string;
  name: WarehouseName;
  displayName: string;
  role: string;
  status: 'Active' | 'Maintenance';
  maxUnits: number;
  skuCount: number;
  totalUnits: number;
  lowCount: number;
  capacityPct: number;
}

export interface AnalyticsData {
  summary: {
    grossRevenue: number;
    avgOrderValue: number;
    fulfillmentRate: number;
    activeOrders: number;
  };
  byChannel: { channel: string; orders: number; revenue: number; share: number }[];
  byCategory: { category: ProductCategory; skuCount: number; estMonthlyUnits: number; estRevenue: number }[];
  topProducts: (Product & { status: string; estWeeklyRevenue: number })[];
}

export interface AuthUser {
  email: string;
  role: 'Admin' | 'Inventory Manager' | 'Analyst';
}

const AUTH_TOKEN_KEY = 'nova-auth-token';
const AUTH_USER_KEY = 'nova-auth-user';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const resolveApiUrl = (url: string) => `${API_BASE}${url}`;

export function saveAuth(token: string, user: AuthUser) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
  window.dispatchEvent(new Event('nova-auth-cleared'));
}

export function hasAuthToken() { return Boolean(localStorage.getItem(AUTH_TOKEN_KEY)); }

export function getSavedUser(): AuthUser | null {
  try { return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || 'null') as AuthUser | null; }
  catch { return null; }
}

async function req<T>(url: string, options?: RequestInit): Promise<T> {
  const headers = new Headers(options?.headers);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(resolveApiUrl(url), {
    ...options,
    headers,
  });
  if (!res.ok) {
    if (res.status === 401 && !url.endsWith('/auth/login')) clearAuth();
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json() as Promise<T>;
}

export const api = {
  login: (email: string, password: string) =>
    req<{ token: string; user: AuthUser }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => req<AuthUser>('/api/auth/me'),
  importInventoryCsv: (csv: string) =>
    req<{ updated: number; errors: string[] }>('/api/import/inventory', {
      method: 'POST', headers: { 'Content-Type': 'text/csv' }, body: csv,
    }),
  downloadCsv: async (url: string) => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    const res = await fetch(resolveApiUrl(url), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new Error('Could not download CSV.');
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = url.includes('sales') ? 'nova-sales.csv' : 'nova-inventory.csv';
    link.click();
    URL.revokeObjectURL(objectUrl);
  },
  getDashboard: (range: DateRangeKey = '30d') => req<DashboardData>(`/api/dashboard?range=${range}`),
  search: (q: string) =>
    req<{ products: Product[]; orders: Order[]; warehouses: { id: string; displayName: string; code: string }[] }>(
      `/api/search?q=${encodeURIComponent(q)}`
    ),
  getProducts: () => req<{ products: Product[]; totalCatalogCount: number }>('/api/products'),
  createProduct: (data: Partial<Product>) =>
    req<Product>('/api/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id: number, data: Partial<Product>) =>
    req<Product>(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProduct: (id: number) => req<{ deleted: boolean }>(`/api/products/${id}`, { method: 'DELETE' }),
  bulkRestock: (ids: number[], delta = 25) =>
    req<{ updated: Product[] }>('/api/products/bulk-restock', {
      method: 'POST',
      body: JSON.stringify({ ids, delta }),
    }),
  getInventory: () =>
    req<{ warehouses: WarehouseSummary[]; items: Product[]; lowStockTotal: number }>('/api/inventory'),
  adjustInventory: (id: number, payload: { delta?: number; reorderPoint?: number }) =>
    req<Product>(`/api/inventory/${id}/adjust`, { method: 'POST', body: JSON.stringify(payload) }),
  getOrders: () => req<{ orders: Order[] }>('/api/orders'),
  createOrder: (payload: {
    customer: string;
    email?: string;
    city: string;
    channel?: Order['channel'];
    productId: number;
    qty: number;
  }) => req<Order>('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  updateOrderStatus: (id: string, status: OrderStatus) =>
    req<Order>(`/api/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getAnalytics: () => req<AnalyticsData>('/api/analytics'),
  getChat: () => req<{ messages: ChatMessage[] }>('/api/ai/chat'),
  sendChat: (prompt: string) =>
    req<{ userMsg: ChatMessage; assistantMsg: ChatMessage; messages: ChatMessage[] }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ prompt }),
    }),
  clearChat: () => req<{ cleared: boolean }>('/api/ai/chat', { method: 'DELETE' }),
  getAgents: () => req<{ agents: AgentConfig[]; logs: AgentLog[] }>('/api/agents'),
  updateAgent: (id: string, patch: Partial<Pick<AgentConfig, 'enabled' | 'autoApproveThreshold'>>) =>
    req<AgentConfig>(`/api/agents/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  scanAgents: () =>
    req<{ agents: AgentConfig[]; logs: AgentLog[]; lowCount: number }>('/api/agents/scan', { method: 'POST' }),
  getNotifications: () => req<{ notifications: NotificationItem[] }>('/api/notifications'),
  readAllNotifications: () =>
    req<{ notifications: NotificationItem[] }>('/api/notifications/read-all', { method: 'POST' }),
  getSettings: () => req<AppSettings>('/api/settings'),
  updateSettings: (patch: Partial<AppSettings>) =>
    req<AppSettings>('/api/settings', { method: 'PUT', body: JSON.stringify(patch) }),
  resetDemo: () => req<{ reset: boolean; settings: AppSettings }>('/api/reset', { method: 'POST' }),
};
