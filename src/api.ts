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
} from '../shared/types';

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

async function req<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json() as Promise<T>;
}

export const api = {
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
