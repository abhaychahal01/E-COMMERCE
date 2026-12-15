export type ProductCategory = 'Footwear' | 'Audio & Tech' | 'Wearables' | 'Workspace';
export type WarehouseName = 'Mumbai Central' | 'Bengaluru Tech Park' | 'Delhi NCR';
export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';
export type OrderStatus = 'Processing' | 'Shipped' | 'Fulfilled' | 'Cancelled';
export type DateRangeKey = '30d' | '7d' | 'q4' | 'ytd';

export interface Product {
  id: number;
  name: string;
  sku: string;
  category: ProductCategory;
  price: number;
  stock: number;
  reorderPoint: number;
  warehouse: WarehouseName;
  velocityPerDay: number;
  image: string;
  updatedAt: string;
}

export interface Warehouse {
  id: string;
  code: string;
  name: WarehouseName;
  displayName: string;
  role: string;
  status: 'Active' | 'Maintenance';
  maxUnits: number;
}

export interface OrderItem {
  productId: number;
  productName: string;
  sku: string;
  qty: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  customer: string;
  email: string;
  city: string;
  warehouse: WarehouseName;
  channel: 'Web Store' | 'Mobile App' | 'B2B Portal';
  status: OrderStatus;
  items: OrderItem[];
  total: number;
  createdAt: string;
}

export interface AgentConfig {
  id: string;
  name: string;
  role: string;
  description: string;
  enabled: boolean;
  autoApproveThreshold: number;
  schedule: string;
  lastRun: string;
  actionsExecuted: number;
}

export interface AgentLog {
  id: string;
  agentId: string;
  agentName: string;
  action: string;
  detail: string;
  severity: 'info' | 'warning' | 'success';
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'warning' | 'success' | 'info' | 'error';
  read: boolean;
  timestamp: string;
  link?: string;
}

export interface ChatTableRow {
  product: string;
  warehouse: string;
  remaining: string;
  remainingTone?: 'error' | 'warning' | 'success';
  suggestedOrder: string;
}

export interface ChatAction {
  label: string;
  prompt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  badge?: string;
  badgeVariant?: 'warning' | 'success' | 'info' | 'error';
  tableHeaders?: string[];
  tableRows?: ChatTableRow[];
  footerNote?: string;
  action?: ChatAction;
  timestamp: string;
}

export interface AppSettings {
  storeName: string;
  currency: 'INR';
  defaultReorderPoint: number;
  defaultRestockQty: number;
  theme: 'light' | 'dark';
  autoRestockEnabled: boolean;
  lowStockEmailAlerts: boolean;
  ownerName: string;
  ownerRole: string;
}

export interface DatabaseState {
  products: Product[];
  warehouses: Warehouse[];
  orders: Order[];
  agents: AgentConfig[];
  agentLogs: AgentLog[];
  notifications: NotificationItem[];
  chatMessages: ChatMessage[];
  settings: AppSettings;
}

export function getStockStatus(stock: number, reorderPoint = 10): StockStatus {
  if (stock <= 0) return 'Out of Stock';
  if (stock <= reorderPoint) return 'Low Stock';
  return 'In Stock';
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
