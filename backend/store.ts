import fs from 'node:fs';
import path from 'node:path';
import type {
  DatabaseState,
  Product,
  Order,
  OrderStatus,
  NotificationItem,
  AgentLog,
  AppSettings,
} from './shared/types.ts';

const DATA_DIR = process.env.DATABASE_FILE
  ? path.dirname(path.resolve(process.cwd(), process.env.DATABASE_FILE))
  : path.resolve(process.cwd(), 'backend', 'data');
const DB_PATH = process.env.DATABASE_FILE
  ? path.resolve(process.cwd(), process.env.DATABASE_FILE)
  : path.join(DATA_DIR, 'db.json');

export function createSeedData(): DatabaseState {
  const now = new Date().toISOString();
  return {
    products: [
      {
        id: 1,
        name: 'Nike Air Max 270',
        sku: 'NK-AM270-BLK',
        category: 'Footwear',
        price: 12995,
        stock: 6,
        reorderPoint: 15,
        warehouse: 'Mumbai Central',
        velocityPerDay: 14.2,
        image: '/images/prod_nike_air_max.jpg',
        updatedAt: now,
      },
      {
        id: 2,
        name: 'Sony WH-1000XM5',
        sku: 'SN-XM5-MID',
        category: 'Audio & Tech',
        price: 29990,
        stock: 4,
        reorderPoint: 12,
        warehouse: 'Bengaluru Tech Park',
        velocityPerDay: 7.5,
        image: '/images/prod_sony_wh1000.jpg',
        updatedAt: now,
      },
      {
        id: 3,
        name: 'Apple Watch Series 9',
        sku: 'AP-WS9-45M',
        category: 'Wearables',
        price: 41900,
        stock: 38,
        reorderPoint: 15,
        warehouse: 'Mumbai Central',
        velocityPerDay: 9.8,
        image: '/images/prod_apple_watch.jpg',
        updatedAt: now,
      },
      {
        id: 4,
        name: 'Wool & Leather Sleeve',
        sku: 'WL-SLV-14P',
        category: 'Workspace',
        price: 4490,
        stock: 64,
        reorderPoint: 20,
        warehouse: 'Bengaluru Tech Park',
        velocityPerDay: 5.4,
        image: '/images/prod_macbook_sleeve.jpg',
        updatedAt: now,
      },
      {
        id: 5,
        name: 'Keychron Q1 Pro',
        sku: 'KC-Q1P-IND',
        category: 'Audio & Tech',
        price: 18500,
        stock: 0,
        reorderPoint: 10,
        warehouse: 'Delhi NCR',
        velocityPerDay: 6.2,
        image: '/images/prod_mech_keyboard.jpg',
        updatedAt: now,
      },
      {
        id: 6,
        name: 'BenQ ScreenBar Halo',
        sku: 'BQ-SBH-ALU',
        category: 'Workspace',
        price: 14990,
        stock: 29,
        reorderPoint: 12,
        warehouse: 'Mumbai Central',
        velocityPerDay: 4.1,
        image: '/images/prod_desk_lamp.jpg',
        updatedAt: now,
      },
      {
        id: 7,
        name: 'Garmin Forerunner 265',
        sku: 'GM-FR265-NVY',
        category: 'Wearables',
        price: 46990,
        stock: 8,
        reorderPoint: 12,
        warehouse: 'Delhi NCR',
        velocityPerDay: 3.9,
        image: '/images/prod_apple_watch.jpg',
        updatedAt: now,
      },
      {
        id: 8,
        name: 'Adidas Ultraboost Light',
        sku: 'AD-UBL-WHT',
        category: 'Footwear',
        price: 16999,
        stock: 42,
        reorderPoint: 15,
        warehouse: 'Mumbai Central',
        velocityPerDay: 6.7,
        image: '/images/prod_nike_air_max.jpg',
        updatedAt: now,
      },
      {
        id: 9,
        name: 'Bose QuietComfort Ultra',
        sku: 'BS-QCU-BLK',
        category: 'Audio & Tech',
        price: 35900,
        stock: 7,
        reorderPoint: 10,
        warehouse: 'Bengaluru Tech Park',
        velocityPerDay: 5.1,
        image: '/images/prod_sony_wh1000.jpg',
        updatedAt: now,
      },
      {
        id: 10,
        name: 'New Balance 990v6',
        sku: 'NB-990V6-GRY',
        category: 'Footwear',
        price: 21499,
        stock: 19,
        reorderPoint: 12,
        warehouse: 'Delhi NCR',
        velocityPerDay: 4.8,
        image: '/images/prod_nike_air_max.jpg',
        updatedAt: now,
      },
      {
        id: 11,
        name: 'Logitech MX Master 3S',
        sku: 'LG-MX3S-GRY',
        category: 'Workspace',
        price: 9995,
        stock: 52,
        reorderPoint: 18,
        warehouse: 'Bengaluru Tech Park',
        velocityPerDay: 8.3,
        image: '/images/prod_mech_keyboard.jpg',
        updatedAt: now,
      },
      {
        id: 12,
        name: 'Nothing Watch Pro 2',
        sku: 'NT-WP2-ASH',
        category: 'Wearables',
        price: 5999,
        stock: 5,
        reorderPoint: 15,
        warehouse: 'Mumbai Central',
        velocityPerDay: 7.0,
        image: '/images/prod_apple_watch.jpg',
        updatedAt: now,
      },
    ],
    warehouses: [
      {
        id: 'wh-bom',
        code: 'WH-BOM-01',
        name: 'Mumbai Central',
        displayName: 'Mumbai Central Hub',
        role: 'Primary',
        status: 'Active',
        maxUnits: 160,
      },
      {
        id: 'wh-blr',
        code: 'WH-BLR-02',
        name: 'Bengaluru Tech Park',
        displayName: 'Bengaluru Tech Park',
        role: 'South Hub',
        status: 'Active',
        maxUnits: 185,
      },
      {
        id: 'wh-del',
        code: 'WH-DEL-03',
        name: 'Delhi NCR',
        displayName: 'Delhi NCR Fulfillment',
        role: 'North Hub',
        status: 'Active',
        maxUnits: 60,
      },
    ],
    orders: [
      {
        id: '#SP-9482',
        customer: 'Aarav Mehta',
        email: 'aarav.mehta@example.in',
        city: 'Mumbai',
        warehouse: 'Mumbai Central',
        channel: 'Web Store',
        status: 'Fulfilled',
        items: [
          { productId: 1, productName: 'Nike Air Max 270', sku: 'NK-AM270-BLK', qty: 1, unitPrice: 12995 },
          { productId: 4, productName: 'Wool & Leather Sleeve', sku: 'WL-SLV-14P', qty: 1, unitPrice: 1255 },
        ],
        total: 14250,
        createdAt: '2026-12-15T10:15:00Z',
      },
      {
        id: '#SP-9481',
        customer: 'Priya Nair',
        email: 'priya.nair@example.in',
        city: 'Bengaluru',
        warehouse: 'Bengaluru Tech Park',
        channel: 'Mobile App',
        status: 'Shipped',
        items: [
          { productId: 2, productName: 'Sony WH-1000XM5', sku: 'SN-XM5-MID', qty: 1, unitPrice: 24990 },
        ],
        total: 24990,
        createdAt: '2026-12-15T09:42:00Z',
      },
      {
        id: '#SP-9480',
        customer: 'Vikram Joshi',
        email: 'vikram.joshi@example.in',
        city: 'Pune',
        warehouse: 'Mumbai Central',
        channel: 'B2B Portal',
        status: 'Processing',
        items: [
          { productId: 6, productName: 'BenQ ScreenBar Halo', sku: 'BQ-SBH-ALU', qty: 2, unitPrice: 14990 },
          { productId: 4, productName: 'Wool & Leather Sleeve', sku: 'WL-SLV-14P', qty: 1, unitPrice: 8420 },
        ],
        total: 38400,
        createdAt: '2026-12-15T08:30:00Z',
      },
      {
        id: '#SP-9479',
        customer: 'Sneha Kulkarni',
        email: 'sneha.kulkarni@example.in',
        city: 'Mumbai',
        warehouse: 'Mumbai Central',
        channel: 'Web Store',
        status: 'Fulfilled',
        items: [
          { productId: 1, productName: 'Nike Air Max 270', sku: 'NK-AM270-BLK', qty: 1, unitPrice: 12995 },
        ],
        total: 12995,
        createdAt: '2026-12-14T18:20:00Z',
      },
      {
        id: '#SP-9478',
        customer: 'Kabir Malhotra',
        email: 'kabir.m@example.in',
        city: 'Gurugram',
        warehouse: 'Delhi NCR',
        channel: 'Web Store',
        status: 'Processing',
        items: [
          { productId: 7, productName: 'Garmin Forerunner 265', sku: 'GM-FR265-NVY', qty: 1, unitPrice: 46990 },
        ],
        total: 46990,
        createdAt: '2026-12-14T16:10:00Z',
      },
      {
        id: '#SP-9477',
        customer: 'Ananya Iyer',
        email: 'ananya.iyer@example.in',
        city: 'Chennai',
        warehouse: 'Bengaluru Tech Park',
        channel: 'Mobile App',
        status: 'Shipped',
        items: [
          { productId: 9, productName: 'Bose QuietComfort Ultra', sku: 'BS-QCU-BLK', qty: 1, unitPrice: 35900 },
          { productId: 11, productName: 'Logitech MX Master 3S', sku: 'LG-MX3S-GRY', qty: 1, unitPrice: 9995 },
        ],
        total: 45895,
        createdAt: '2026-12-14T14:05:00Z',
      },
      {
        id: '#SP-9476',
        customer: 'Devansh Verma',
        email: 'devansh.v@example.in',
        city: 'New Delhi',
        warehouse: 'Delhi NCR',
        channel: 'B2B Portal',
        status: 'Fulfilled',
        items: [
          { productId: 10, productName: 'New Balance 990v6', sku: 'NB-990V6-GRY', qty: 2, unitPrice: 21499 },
        ],
        total: 42998,
        createdAt: '2026-12-13T17:45:00Z',
      },
      {
        id: '#SP-9475',
        customer: 'Meera Deshmukh',
        email: 'meera.d@example.in',
        city: 'Mumbai',
        warehouse: 'Mumbai Central',
        channel: 'Web Store',
        status: 'Fulfilled',
        items: [
          { productId: 3, productName: 'Apple Watch Series 9', sku: 'AP-WS9-45M', qty: 1, unitPrice: 41900 },
        ],
        total: 41900,
        createdAt: '2026-12-13T11:30:00Z',
      },
      {
        id: '#SP-9474',
        customer: 'Rishabh Bansal',
        email: 'rishabh.b@example.in',
        city: 'Hyderabad',
        warehouse: 'Bengaluru Tech Park',
        channel: 'Web Store',
        status: 'Processing',
        items: [
          { productId: 11, productName: 'Logitech MX Master 3S', sku: 'LG-MX3S-GRY', qty: 3, unitPrice: 9995 },
        ],
        total: 29985,
        createdAt: '2026-12-12T15:18:00Z',
      },
      {
        id: '#SP-9473',
        customer: 'Tara Sengupta',
        email: 'tara.s@example.in',
        city: 'Kolkata',
        warehouse: 'Delhi NCR',
        channel: 'Mobile App',
        status: 'Fulfilled',
        items: [
          { productId: 8, productName: 'Adidas Ultraboost Light', sku: 'AD-UBL-WHT', qty: 2, unitPrice: 16999 },
        ],
        total: 33998,
        createdAt: '2026-12-12T09:50:00Z',
      },
      {
        id: '#SP-9472',
        customer: 'Siddharth Rao',
        email: 'siddharth.rao@example.in',
        city: 'Bengaluru',
        warehouse: 'Bengaluru Tech Park',
        channel: 'Web Store',
        status: 'Shipped',
        items: [
          { productId: 4, productName: 'Wool & Leather Sleeve', sku: 'WL-SLV-14P', qty: 2, unitPrice: 4490 },
          { productId: 12, productName: 'Nothing Watch Pro 2', sku: 'NT-WP2-ASH', qty: 1, unitPrice: 5999 },
        ],
        total: 14979,
        createdAt: '2026-12-11T16:40:00Z',
      },
      {
        id: '#SP-9471',
        customer: 'Nandini Shah',
        email: 'nandini.shah@example.in',
        city: 'Ahmedabad',
        warehouse: 'Mumbai Central',
        channel: 'B2B Portal',
        status: 'Fulfilled',
        items: [
          { productId: 3, productName: 'Apple Watch Series 9', sku: 'AP-WS9-45M', qty: 2, unitPrice: 41900 },
          { productId: 6, productName: 'BenQ ScreenBar Halo', sku: 'BQ-SBH-ALU', qty: 2, unitPrice: 14990 },
        ],
        total: 113780,
        createdAt: '2026-12-10T12:00:00Z',
      },
    ],
    agents: [
      {
        id: 'agent-restock',
        name: 'Auto-Restock Sentinel',
        role: 'Replenishment & PO Drafting',
        description: 'Monitors SKU stock against safety thresholds and drafts replenishment purchase orders.',
        enabled: true,
        autoApproveThreshold: 25,
        schedule: 'Every 15 mins',
        lastRun: '2m ago',
        actionsExecuted: 42,
      },
      {
        id: 'agent-velocity',
        name: 'Demand Forecaster',
        role: 'Sell-Through Velocity Analysis',
        description: 'Calculates 7-day and 30-day SKU velocity to project stockout windows across hubs.',
        enabled: true,
        autoApproveThreshold: 10,
        schedule: 'Hourly',
        lastRun: '18m ago',
        actionsExecuted: 128,
      },
      {
        id: 'agent-orders',
        name: 'Order Triage Agent',
        role: 'Warehouse Routing & Fulfillment',
        description: 'Routes incoming Web, Mobile, and B2B orders to the nearest hub with available stock.',
        enabled: true,
        autoApproveThreshold: 50,
        schedule: 'Real-time',
        lastRun: 'Just now',
        actionsExecuted: 312,
      },
      {
        id: 'agent-risk',
        name: 'Stockout Risk Monitor',
        role: 'Critical Escalation Alerts',
        description: 'Flags zero-stock or <72h runway SKUs and triggers high-priority notifications.',
        enabled: false,
        autoApproveThreshold: 5,
        schedule: 'Every 30 mins',
        lastRun: '1h ago',
        actionsExecuted: 19,
      },
    ],
    agentLogs: [
      {
        id: 'log-1',
        agentId: 'agent-restock',
        agentName: 'Auto-Restock Sentinel',
        action: 'Drafted PO #PO-4092',
        detail: 'Nike Air Max 270 (NK-AM270-BLK) dropped to 6 units at Mumbai Central. Suggested +50 units.',
        severity: 'warning',
        timestamp: '2m ago',
      },
      {
        id: 'log-2',
        agentId: 'agent-orders',
        agentName: 'Order Triage Agent',
        action: 'Routed Order #SP-9482',
        detail: 'Assigned Aarav Mehta order (₹14,250) to Mumbai Central Hub for same-day dispatch.',
        severity: 'success',
        timestamp: '14m ago',
      },
      {
        id: 'log-3',
        agentId: 'agent-risk',
        agentName: 'Stockout Risk Monitor',
        action: 'Critical Stockout Alert',
        detail: 'Keychron Q1 Pro (KC-Q1P-IND) reached 0 units at Delhi NCR Fulfillment.',
        severity: 'warning',
        timestamp: '42m ago',
      },
      {
        id: 'log-4',
        agentId: 'agent-velocity',
        agentName: 'Demand Forecaster',
        action: 'Velocity Spike Detected',
        detail: 'Nike Air Max 270 velocity rose +18% to 14.2 units/day over last 7 days.',
        severity: 'info',
        timestamp: '1h ago',
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        title: 'Out of Stock: Keychron Q1 Pro',
        message: 'SKU KC-Q1P-IND at Delhi NCR has 0 units remaining.',
        type: 'error',
        read: false,
        timestamp: '12m ago',
        link: '/inventory',
      },
      {
        id: 'notif-2',
        title: 'Critical Low Stock: Sony WH-1000XM5',
        message: '4 units left at Bengaluru Tech Park (threshold: 12).',
        type: 'warning',
        read: false,
        timestamp: '28m ago',
        link: '/ai-assistant',
      },
      {
        id: 'notif-3',
        title: 'Low Stock: Nike Air Max 270',
        message: '6 units left at Mumbai Central. Projected stockout in < 24h.',
        type: 'warning',
        read: false,
        timestamp: '45m ago',
        link: '/ai-assistant',
      },
      {
        id: 'notif-4',
        title: 'Order #SP-9482 Fulfilled',
        message: 'Aarav Mehta (₹14,250) dispatched from Mumbai Central Hub.',
        type: 'success',
        read: true,
        timestamp: '2h ago',
        link: '/orders',
      },
    ],
    chatMessages: [
      {
        id: 'msg-seed-1',
        role: 'user',
        text: 'Show products with low stock',
        timestamp: '10:12 AM',
      },
      {
        id: 'msg-seed-2',
        role: 'assistant',
        title: 'Products Below Safety Threshold',
        subtitle: 'Urgent SKUs projected to stock out within 72 hours',
        badge: 'Action Needed',
        badgeVariant: 'warning',
        tableHeaders: ['Product', 'Warehouse', 'Remaining', 'Suggested Order'],
        tableRows: [
          { product: 'Keychron Q1 Pro', warehouse: 'Delhi NCR', remaining: '0 units', remainingTone: 'error', suggestedOrder: '+25 units' },
          { product: 'Sony WH-1000XM5', warehouse: 'Bengaluru Tech Park', remaining: '4 units', remainingTone: 'error', suggestedOrder: '+30 units' },
          { product: 'Nike Air Max 270', warehouse: 'Mumbai Central', remaining: '6 units', remainingTone: 'error', suggestedOrder: '+50 units' },
        ],
        footerNote: 'Estimated PO total: ₹1,84,500',
        action: {
          label: 'Restock Nike Air Max (+50)',
          prompt: 'Add 50 units to Nike Air Max',
        },
        timestamp: '10:12 AM',
      },
    ],
    settings: {
      storeName: 'StockPilot India Ops',
      currency: 'INR',
      defaultReorderPoint: 12,
      defaultRestockQty: 25,
      theme: 'light',
      autoRestockEnabled: true,
      lowStockEmailAlerts: true,
      ownerName: 'Rohan Kapoor',
      ownerRole: 'Operations Lead',
    },
  };
}

export function loadDb(): DatabaseState {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  return JSON.parse(raw) as DatabaseState;
}

export function saveDb(db: DatabaseState): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

export function addNotification(
  db: DatabaseState,
  notif: Omit<NotificationItem, 'id' | 'read' | 'timestamp'>
): void {
  db.notifications.unshift({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    read: false,
    timestamp: 'Just now',
    ...notif,
  });
  if (db.notifications.length > 25) {
    db.notifications = db.notifications.slice(0, 25);
  }
}

export function addAgentLog(
  db: DatabaseState,
  log: Omit<AgentLog, 'id' | 'timestamp'>
): void {
  db.agentLogs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: 'Just now',
    ...log,
  });
  if (db.agentLogs.length > 40) {
    db.agentLogs = db.agentLogs.slice(0, 40);
  }
}

export function resetDb(): DatabaseState {
  const seed = createSeedData();
  saveDb(seed);
  return seed;
}

export function updateProductStock(
  db: DatabaseState,
  productId: number,
  delta: number,
  reason = 'Manual adjustment'
): Product | null {
  const prod = db.products.find((p) => p.id === productId);
  if (!prod) return null;
  prod.stock = Math.max(0, prod.stock + delta);
  prod.updatedAt = new Date().toISOString();

  addAgentLog(db, {
    agentId: 'agent-restock',
    agentName: 'Auto-Restock Sentinel',
    action: delta >= 0 ? `Restocked +${delta} units` : `Adjusted ${delta} units`,
    detail: `${prod.name} (${prod.sku}) at ${prod.warehouse}: now ${prod.stock} units. (${reason})`,
    severity: prod.stock <= prod.reorderPoint ? 'warning' : 'success',
  });

  if (delta > 0 && prod.stock > prod.reorderPoint) {
    addNotification(db, {
      title: `Restocked: ${prod.name}`,
      message: `Added +${delta} units at ${prod.warehouse}. Current stock: ${prod.stock} units.`,
      type: 'success',
      link: '/inventory',
    });
  }

  return prod;
}

export function updateOrderStatus(
  db: DatabaseState,
  orderId: string,
  status: OrderStatus
): Order | null {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return null;
  order.status = status;
  addAgentLog(db, {
    agentId: 'agent-orders',
    agentName: 'Order Triage Agent',
    action: `Order ${order.id} → ${status}`,
    detail: `${order.customer} (${order.warehouse}) updated to ${status}.`,
    severity: status === 'Cancelled' ? 'warning' : 'success',
  });
  addNotification(db, {
    title: `Order ${order.id} ${status}`,
    message: `${order.customer}'s order is now marked as ${status}.`,
    type: status === 'Cancelled' ? 'warning' : 'info',
    link: '/orders',
  });
  return order;
}

export function updateSettings(db: DatabaseState, patch: Partial<AppSettings>): AppSettings {
  db.settings = { ...db.settings, ...patch };
  return db.settings;
}
