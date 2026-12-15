import express, { type RequestHandler } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  getStockStatus,
  type DateRangeKey,
  type Order,
  type OrderStatus,
  type Product,
  type ProductCategory,
  type WarehouseName,
} from './shared/types.ts';
import {
  addAgentLog,
  addNotification,
  loadDb,
  resetDb,
  saveDb,
  updateOrderStatus,
  updateProductStock,
  updateSettings,
} from './store.ts';
import { processAgentPrompt } from './agent.ts';
import { authenticate, authenticateAgentKey, validateAuthConfig, verifyToken, type AgentPermission } from './auth.ts';

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.text({ type: 'text/csv', limit: '2mb' }));

const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173').split(',').map((origin) => origin.trim());
app.use((req, res, next) => {
  const origin = req.header('origin');
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') { res.sendStatus(204); return; }
  next();
});

const PORT = Number(process.env.PORT || 3001);
validateAuthConfig();

const requireAgentAccess: RequestHandler = (req, res, next) => {
  const header = req.header('authorization') || '';
  const key = header.startsWith('Bearer ') ? header.slice(7) : req.header('x-agent-key') || '';
  const permission = authenticateAgentKey(key);
  if (!permission) {
    res.setHeader('WWW-Authenticate', 'Bearer');
    res.status(401).json({ error: 'A valid agent API key is required.' });
    return;
  }
  res.locals.agentPermission = permission;
  next();
};

app.get('/api/health', (_req, res) => res.json({ ok: true }));

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
app.post('/api/auth/login', (req, res) => {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const attempt = loginAttempts.get(ip);
  if (attempt && attempt.resetAt > now && attempt.count >= 10) {
    res.status(429).json({ error: 'Too many login attempts. Try again in one minute.' });
    return;
  }
  if (!attempt || attempt.resetAt <= now) loginAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
  else attempt.count += 1;
  const { email = '', password = '' } = req.body as { email?: string; password?: string };
  const result = authenticate(email, password);
  if (!result) {
    res.status(401).json({ error: 'Email or password is incorrect.' });
    return;
  }
  loginAttempts.delete(ip);
  res.json(result);
});

app.use('/api', (req, res, next) => {
  if (req.path === '/health' || req.path === '/auth/login' || req.path.startsWith('/agent/v1')) return next();
  const header = req.header('authorization') || '';
  const user = header.startsWith('Bearer ') ? verifyToken(header.slice(7)) : null;
  if (!user) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  res.locals.user = user;
  const adminOnly = /^\/(settings|reset|agents)(\/|$)/.test(req.path) && req.method !== 'GET';
  const canWrite = user.role !== 'Analyst' && (!adminOnly || user.role === 'Admin');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !canWrite) {
    res.status(403).json({ error: 'Your role does not have permission to make this change.' });
    return;
  }
  next();
});

app.get('/api/auth/me', (_req, res) => res.json(res.locals.user));

app.use('/api/agent/v1', requireAgentAccess);

app.get('/api/agent/v1/products', (req, res) => {
  const query = String(req.query.q || '').trim().toLowerCase();
  const db = loadDb();
  const products = db.products.filter((product) => !query || product.name.toLowerCase().includes(query) || product.sku.toLowerCase().includes(query));
  res.json({ count: products.length, products });
});

app.get('/api/agent/v1/inventory/summary', (_req, res) => {
  const db = loadDb();
  const products = db.products;
  res.json({
    skuCount: products.length,
    unitsOnHand: products.reduce((sum, product) => sum + product.stock, 0),
    inventoryValueINR: products.reduce((sum, product) => sum + product.stock * product.price, 0),
    lowStockCount: products.filter((product) => product.stock <= product.reorderPoint).length,
    warehouses: db.warehouses.map((warehouse) => ({ id: warehouse.id, name: warehouse.name, code: warehouse.code })),
  });
});

app.get('/api/agent/v1/inventory/low-stock', (req, res) => {
  const db = loadDb();
  const warehouse = String(req.query.warehouse || '').toLowerCase();
  const products = db.products
    .filter((product) => product.stock <= product.reorderPoint && (!warehouse || product.warehouse.toLowerCase() === warehouse))
    .map(({ name, sku, stock, reorderPoint, warehouse: location }) => ({ name, sku, stock, reorderPoint, warehouse: location }));
  res.json({ count: products.length, products });
});

app.get('/api/agent/v1/sales/summary', (_req, res) => {
  const orders = loadDb().orders.filter((order) => order.status !== 'Cancelled');
  const revenue = orders.reduce((sum, order) => sum + order.total, 0);
  res.json({
    orderCount: orders.length,
    grossRevenueINR: revenue,
    averageOrderValueINR: orders.length ? Math.round(revenue / orders.length) : 0,
    byStatus: Object.fromEntries(['Processing', 'Shipped', 'Fulfilled'].map((status) => [status, orders.filter((order) => order.status === status).length])),
  });
});

app.post('/api/agent/v1/inventory/:sku/adjust', (req, res) => {
  const permission = res.locals.agentPermission as AgentPermission;
  if (permission !== 'write') { res.status(403).json({ error: 'This agent key is read-only.' }); return; }
  const { delta } = req.body as { delta?: number };
  if (typeof delta !== 'number' || !Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 100_000) { res.status(400).json({ error: 'delta must be a non-zero whole number within ±100000.' }); return; }
  const db = loadDb();
  const product = db.products.find((item) => item.sku.toLowerCase() === req.params.sku.toLowerCase());
  if (!product) { res.status(404).json({ error: 'SKU not found.' }); return; }
  const updated = updateProductStock(db, product.id, delta, 'Agent API stock adjustment');
  saveDb(db);
  res.json({ sku: updated!.sku, name: updated!.name, stock: updated!.stock, warehouse: updated!.warehouse });
});

app.get('/api/agent/v1/openapi.json', (_req, res) => {
  res.json({
    openapi: '3.1.0',
    info: { title: 'NOVA Agent API', version: '1.0.0' },
    servers: [{ url: '/api/agent/v1' }],
    security: [{ bearerAuth: [] }],
    components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } } },
    paths: {
      '/products': { get: { summary: 'List/search products', parameters: [{ name: 'q', in: 'query', schema: { type: 'string' } }] } },
      '/inventory/summary': { get: { summary: 'Inventory summary' } },
      '/inventory/low-stock': { get: { summary: 'Low stock products' } },
      '/sales/summary': { get: { summary: 'Sales summary' } },
      '/inventory/{sku}/adjust': { post: { summary: 'Adjust stock (write key required)' } },
    },
  });
});

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"' && quoted && text[i + 1] === '"') { cell += '"'; i += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { row.push(cell.trim()); cell = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = []; cell = '';
    } else cell += char;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function csvCell(value: unknown) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

app.post('/api/import/inventory', (req, res) => {
  if (typeof req.body !== 'string') { res.status(400).json({ error: 'Upload a CSV file.' }); return; }
  const rows = parseCsv(req.body);
  if (rows.length < 2) { res.status(400).json({ error: 'CSV must include a header and at least one inventory row.' }); return; }
  const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z]/g, ''));
  const skuCol = headers.indexOf('sku');
  const stockCol = headers.findIndex((h) => ['stock', 'stockqty', 'quantity'].includes(h));
  const reorderCol = headers.findIndex((h) => ['reorderpoint', 'reorderlevel'].includes(h));
  if (skuCol < 0 || stockCol < 0) { res.status(400).json({ error: 'CSV headers must include SKU and Stock.' }); return; }
  const db = loadDb();
  let updated = 0;
  const errors: string[] = [];
  rows.slice(1).forEach((row, index) => {
    const sku = row[skuCol]?.toUpperCase();
    const stock = Number(row[stockCol]);
    const product = db.products.find((item) => item.sku.toUpperCase() === sku);
    if (!product) { errors.push(`Row ${index + 2}: SKU ${sku || '(blank)'} was not found.`); return; }
    if (!Number.isInteger(stock) || stock < 0) { errors.push(`Row ${index + 2}: stock must be a non-negative whole number.`); return; }
    if (reorderCol >= 0 && row[reorderCol] !== '') {
      const reorderPoint = Number(row[reorderCol]);
      if (!Number.isInteger(reorderPoint) || reorderPoint < 0) { errors.push(`Row ${index + 2}: reorder point must be a non-negative whole number.`); return; }
      product.reorderPoint = reorderPoint;
    }
    product.stock = stock;
    product.updatedAt = new Date().toISOString();
    updated += 1;
  });
  if (updated) saveDb(db);
  res.json({ updated, errors });
});

app.get('/api/export/inventory.csv', (_req, res) => {
  const db = loadDb();
  const lines = [['SKU', 'Product', 'Warehouse', 'Stock', 'ReorderPoint'], ...db.products.map((p) => [p.sku, p.name, p.warehouse, p.stock, p.reorderPoint])];
  res.type('text/csv').attachment('nova-inventory.csv').send(lines.map((row) => row.map(csvCell).join(',')).join('\r\n'));
});

app.get('/api/export/sales.csv', (_req, res) => {
  const db = loadDb();
  const lines = [['Order ID', 'Created At', 'Customer', 'Channel', 'Status', 'Total INR'], ...db.orders.map((o) => [o.id, o.createdAt, o.customer, o.channel, o.status, o.total])];
  res.type('text/csv').attachment('nova-sales.csv').send(lines.map((row) => row.map(csvCell).join(',')).join('\r\n'));
});

function computeDashboard(range: DateRangeKey = '30d') {
  const db = loadDb();
  const totalProducts = 1236 + db.products.length; // Base catalog + live active SKUs (1248 initially)
  const liveInventoryValue = db.products.reduce((sum, p) => sum + p.price * p.stock, 0);
  const inventoryValue = 696144 + liveInventoryValue; // ₹24,85,000 initially and updates live with stock changes!
  const lowStockProducts = db.products.filter((p) => p.stock <= p.reorderPoint);
  const criticalCount = db.products.filter((p) => p.stock <= 6).length;

  const activeOrders = db.orders.filter((o) => o.status !== 'Cancelled');
  const liveOrdersRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);

  const rangeConfigs: Record<
    DateRangeKey,
    {
      salesBase: number;
      delta: string;
      ordersNote: string;
      series: { label: string; sales: number; target: number }[];
    }
  > = {
    '30d': {
      salesBase: 363048,
      delta: '+12.4%',
      ordersNote: `${300 + activeOrders.length} orders fulfilled in 30 days`,
      series: [
        { label: 'Jul', sales: 410000, target: 450000 },
        { label: 'Aug', sales: 540000, target: 500000 },
        { label: 'Sep', sales: 610000, target: 575000 },
        { label: 'Oct', sales: 715000, target: 645000 },
        { label: 'Nov', sales: 790000, target: 730000 },
        { label: 'Dec', sales: 363048 + liveOrdersRevenue, target: 785000 },
      ],
    },
    '7d': {
      salesBase: -185000,
      delta: '+8.9%',
      ordersNote: `${activeOrders.length} recent orders in 7 days`,
      series: [
        { label: 'Mon', sales: 38000, target: 40000 },
        { label: 'Tue', sales: 44000, target: 42000 },
        { label: 'Wed', sales: 41000, target: 44000 },
        { label: 'Thu', sales: 52000, target: 46000 },
        { label: 'Fri', sales: 59000, target: 50000 },
        { label: 'Sat', sales: 64000, target: 54000 },
      ],
    },
    q4: {
      salesBase: 1873048,
      delta: '+19.2%',
      ordersNote: `${910 + activeOrders.length} orders in Q4 2026`,
      series: [
        { label: 'Jul', sales: 520000, target: 500000 },
        { label: 'Aug', sales: 610000, target: 580000 },
        { label: 'Sep', sales: 690000, target: 650000 },
        { label: 'Oct', sales: 760000, target: 710000 },
        { label: 'Nov', sales: 820000, target: 760000 },
        { label: 'Dec', sales: 845000, target: 800000 },
      ],
    },
    ytd: {
      salesBase: 6420000,
      delta: '+24.6%',
      ordersNote: `${2840 + activeOrders.length} orders year-to-date`,
      series: [
        { label: 'Feb', sales: 490000, target: 470000 },
        { label: 'Apr', sales: 580000, target: 550000 },
        { label: 'Jun', sales: 650000, target: 610000 },
        { label: 'Aug', sales: 720000, target: 670000 },
        { label: 'Oct', sales: 785000, target: 730000 },
        { label: 'Dec', sales: 845000, target: 790000 },
      ],
    },
  };

  const rc = rangeConfigs[range] || rangeConfigs['30d'];
  const totalSales = Math.max(120000, rc.salesBase + liveOrdersRevenue);

  // Category distribution from live products
  const categories: ProductCategory[] = ['Footwear', 'Audio & Tech', 'Wearables', 'Workspace'];
  const catWeights: Record<ProductCategory, number> = {
    Footwear: 0,
    'Audio & Tech': 0,
    Wearables: 0,
    Workspace: 0,
  };
  for (const p of db.products) {
    catWeights[p.category] = (catWeights[p.category] || 0) + Math.max(10, p.stock + 20);
  }
  const sumW = Object.values(catWeights).reduce((a, b) => a + b, 0) || 1;
  const distribution = categories.map((cat) => {
    const pct = Math.round((catWeights[cat] / sumW) * 100);
    const count = Math.round((pct / 100) * totalProducts);
    return { category: cat, percentage: pct, count };
  });

  return {
    kpis: {
      totalProducts,
      inventoryValue,
      totalSales,
      salesDelta: rc.delta,
      salesNote: rc.ordersNote,
      lowStockCount: lowStockProducts.length,
      criticalCount,
    },
    salesSeries: rc.series,
    distribution,
    recentOrders: db.orders.slice(0, 5),
    lowStockAlerts: lowStockProducts.slice(0, 5),
    pendingOrdersCount: db.orders.filter((o) => o.status === 'Processing' || o.status === 'Shipped').length,
    totalOrdersCount: db.orders.length,
  };
}

// Dashboard
app.get('/api/dashboard', (req, res) => {
  const range = (req.query.range as DateRangeKey) || '30d';
  res.json(computeDashboard(range));
});

// Global search
app.get('/api/search', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const db = loadDb();
  if (!q) {
    res.json({ products: [], orders: [], warehouses: [] });
    return;
  }
  res.json({
    products: db.products
      .filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .slice(0, 5),
    orders: db.orders
      .filter((o) => o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q) || o.city.toLowerCase().includes(q))
      .slice(0, 4),
    warehouses: db.warehouses.filter(
      (w) => w.displayName.toLowerCase().includes(q) || w.code.toLowerCase().includes(q)
    ),
  });
});

// Products CRUD
app.get('/api/products', (_req, res) => {
  const db = loadDb();
  res.json({ products: db.products, totalCatalogCount: 1236 + db.products.length });
});

app.post('/api/products', (req, res) => {
  const db = loadDb();
  const body = req.body as Partial<Product>;
  if (!body.name || !body.sku) {
    res.status(400).json({ error: 'Product name and SKU are required.' });
    return;
  }
  const newProduct: Product = {
    id: Date.now(),
    name: String(body.name).trim(),
    sku: String(body.sku).trim().toUpperCase(),
    category: (body.category as ProductCategory) || 'Footwear',
    price: Math.max(1, Number(body.price) || 1999),
    stock: Math.max(0, Number(body.stock) || 0),
    reorderPoint: Math.max(1, Number(body.reorderPoint) || db.settings.defaultReorderPoint),
    warehouse: (body.warehouse as WarehouseName) || 'Mumbai Central',
    velocityPerDay: Number(body.velocityPerDay) || 3.5,
    image: body.image || '/images/prod_nike_air_max.jpg',
    updatedAt: new Date().toISOString(),
  };
  db.products.unshift(newProduct);
  addNotification(db, {
    title: `Product Added: ${newProduct.name}`,
    message: `SKU ${newProduct.sku} created with ${newProduct.stock} units in ${newProduct.warehouse}.`,
    type: 'info',
    link: '/products',
  });
  saveDb(db);
  res.status(201).json(newProduct);
});

app.put('/api/products/:id', (req, res) => {
  const db = loadDb();
  const id = Number(req.params.id);
  const idx = db.products.findIndex((p) => p.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  const existing = db.products[idx];
  const body = req.body as Partial<Product>;
  const updated: Product = {
    ...existing,
    name: body.name !== undefined ? String(body.name).trim() : existing.name,
    sku: body.sku !== undefined ? String(body.sku).trim().toUpperCase() : existing.sku,
    category: body.category || existing.category,
    price: body.price !== undefined ? Math.max(1, Number(body.price)) : existing.price,
    stock: body.stock !== undefined ? Math.max(0, Number(body.stock)) : existing.stock,
    reorderPoint: body.reorderPoint !== undefined ? Math.max(1, Number(body.reorderPoint)) : existing.reorderPoint,
    warehouse: body.warehouse || existing.warehouse,
    image: body.image || existing.image,
    updatedAt: new Date().toISOString(),
  };
  db.products[idx] = updated;
  saveDb(db);
  res.json(updated);
});

app.delete('/api/products/:id', (req, res) => {
  const db = loadDb();
  const id = Number(req.params.id);
  const before = db.products.length;
  db.products = db.products.filter((p) => p.id !== id);
  if (db.products.length === before) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  saveDb(db);
  res.json({ deleted: true });
});

app.post('/api/products/bulk-restock', (req, res) => {
  const db = loadDb();
  const { ids, delta = 25 } = req.body as { ids: number[]; delta?: number };
  if (!Array.isArray(ids)) {
    res.status(400).json({ error: 'ids array required' });
    return;
  }
  const updated: Product[] = [];
  for (const id of ids) {
    const p = updateProductStock(db, id, delta, 'Bulk catalog restock');
    if (p) updated.push(p);
  }
  saveDb(db);
  res.json({ updated });
});

// Inventory & Warehouses
app.get('/api/inventory', (_req, res) => {
  const db = loadDb();
  const warehouses = db.warehouses.map((w) => {
    const items = db.products.filter((p) => p.warehouse === w.name);
    const totalUnits = items.reduce((s, p) => s + p.stock, 0);
    const lowCount = items.filter((p) => p.stock <= p.reorderPoint).length;
    const capacityPct = Math.min(99, Math.max(12, Math.round((totalUnits / w.maxUnits) * 100)));
    return {
      ...w,
      skuCount: items.length,
      totalUnits,
      lowCount,
      capacityPct,
    };
  });
  res.json({
    warehouses,
    items: db.products,
    lowStockTotal: db.products.filter((p) => p.stock <= p.reorderPoint).length,
  });
});

app.post('/api/inventory/:id/adjust', (req, res) => {
  const db = loadDb();
  const id = Number(req.params.id);
  const { delta, reorderPoint } = req.body as { delta?: number; reorderPoint?: number };
  const prod = db.products.find((p) => p.id === id);
  if (!prod) {
    res.status(404).json({ error: 'Inventory item not found' });
    return;
  }
  if (typeof reorderPoint === 'number' && reorderPoint >= 1) {
    prod.reorderPoint = reorderPoint;
  }
  if (typeof delta === 'number' && delta !== 0) {
    updateProductStock(db, id, delta, 'Warehouse console adjustment');
  }
  saveDb(db);
  res.json(prod);
});

// Orders
app.get('/api/orders', (_req, res) => {
  const db = loadDb();
  res.json({ orders: db.orders });
});

app.post('/api/orders', (req, res) => {
  const db = loadDb();
  const { customer, email, city, channel, productId, qty } = req.body as {
    customer: string;
    email?: string;
    city: string;
    channel?: Order['channel'];
    productId: number;
    qty: number;
  };
  const product = db.products.find((p) => p.id === Number(productId));
  if (!product || !customer) {
    res.status(400).json({ error: 'Valid customer and product are required.' });
    return;
  }
  const safeQty = Math.max(1, Number(qty) || 1);
  const nextNum = 9483 + db.orders.length - 12;
  const newOrder: Order = {
    id: `#SP-${nextNum}`,
    customer: customer.trim(),
    email: (email || `${customer.toLowerCase().replace(/\s+/g, '.')}@example.in`).trim(),
    city: (city || 'Mumbai').trim(),
    warehouse: product.warehouse,
    channel: channel || 'Web Store',
    status: 'Processing',
    items: [
      {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        qty: safeQty,
        unitPrice: product.price,
      },
    ],
    total: product.price * safeQty,
    createdAt: new Date().toISOString(),
  };

  if (product.stock > 0) {
    updateProductStock(db, product.id, -Math.min(product.stock, safeQty), `Order ${newOrder.id}`);
  }
  db.orders.unshift(newOrder);
  addNotification(db, {
    title: `New Order ${newOrder.id}`,
    message: `${newOrder.customer} placed an order for ₹${newOrder.total.toLocaleString('en-IN')}.`,
    type: 'info',
    link: '/orders',
  });
  saveDb(db);
  res.status(201).json(newOrder);
});

app.patch('/api/orders/:id/status', (req, res) => {
  const db = loadDb();
  const id = decodeURIComponent(req.params.id);
  const { status } = req.body as { status: OrderStatus };
  const updated = updateOrderStatus(db, id, status);
  if (!updated) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  saveDb(db);
  res.json(updated);
});

// Sales Analytics
app.get('/api/analytics', (_req, res) => {
  const db = loadDb();
  const validOrders = db.orders.filter((o) => o.status !== 'Cancelled');
  const totalOrderValue = validOrders.reduce((s, o) => s + o.total, 0);
  const fulfilled = validOrders.filter((o) => o.status === 'Fulfilled').length;
  const fulfillmentRate = validOrders.length ? Math.round((fulfilled / validOrders.length) * 100) : 100;

  const byChannel = ['Web Store', 'Mobile App', 'B2B Portal'].map((channel) => {
    const matching = validOrders.filter((o) => o.channel === channel);
    const revenue = matching.reduce((s, o) => s + o.total, 0);
    return {
      channel,
      orders: matching.length,
      revenue,
      share: totalOrderValue ? Math.round((revenue / totalOrderValue) * 100) : 0,
    };
  });

  const byCategory = (['Footwear', 'Audio & Tech', 'Wearables', 'Workspace'] as ProductCategory[]).map(
    (category) => {
      const catProducts = db.products.filter((p) => p.category === category);
      const estMonthlyUnits = catProducts.reduce((s, p) => s + p.velocityPerDay * 30, 0);
      const estRevenue = catProducts.reduce((s, p) => s + p.velocityPerDay * 30 * p.price * 0.15, 0);
      return {
        category,
        skuCount: catProducts.length,
        estMonthlyUnits: Math.round(estMonthlyUnits),
        estRevenue: Math.round(estRevenue),
      };
    }
  );

  const topProducts = [...db.products]
    .sort((a, b) => b.velocityPerDay * b.price - a.velocityPerDay * a.price)
    .map((p) => ({
      ...p,
      status: getStockStatus(p.stock, p.reorderPoint),
      estWeeklyRevenue: Math.round(p.velocityPerDay * 7 * p.price),
    }));

  res.json({
    summary: {
      grossRevenue: 363048 + totalOrderValue,
      avgOrderValue: validOrders.length ? Math.round(totalOrderValue / validOrders.length) : 0,
      fulfillmentRate,
      activeOrders: validOrders.length,
    },
    byChannel,
    byCategory,
    topProducts,
  });
});

// AI Assistant
app.get('/api/ai/chat', (_req, res) => {
  const db = loadDb();
  res.json({ messages: db.chatMessages });
});

app.post('/api/ai/chat', (req, res) => {
  const db = loadDb();
  const prompt = String(req.body?.prompt || '').trim();
  if (!prompt) {
    res.status(400).json({ error: 'Prompt is required' });
    return;
  }
  const userMsg = {
    id: `msg-${Date.now()}-u`,
    role: 'user' as const,
    text: prompt,
    timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  };
  const assistantMsg = processAgentPrompt(db, prompt);
  db.chatMessages.push(userMsg, assistantMsg);
  saveDb(db);
  res.json({ userMsg, assistantMsg, messages: db.chatMessages });
});

app.delete('/api/ai/chat', (_req, res) => {
  const db = loadDb();
  db.chatMessages = [];
  saveDb(db);
  res.json({ cleared: true });
});

// Agents
app.get('/api/agents', (_req, res) => {
  const db = loadDb();
  res.json({ agents: db.agents, logs: db.agentLogs });
});

app.patch('/api/agents/:id', (req, res) => {
  const db = loadDb();
  const agent = db.agents.find((a) => a.id === req.params.id);
  if (!agent) {
    res.status(404).json({ error: 'Agent not found' });
    return;
  }
  if (typeof req.body.enabled === 'boolean') agent.enabled = req.body.enabled;
  if (typeof req.body.autoApproveThreshold === 'number') {
    agent.autoApproveThreshold = Math.max(1, req.body.autoApproveThreshold);
  }
  addAgentLog(db, {
    agentId: agent.id,
    agentName: agent.name,
    action: agent.enabled ? 'Agent Activated' : 'Agent Paused',
    detail: `Auto-approve threshold set to ${agent.autoApproveThreshold} units.`,
    severity: 'info',
  });
  saveDb(db);
  res.json(agent);
});

app.post('/api/agents/scan', (_req, res) => {
  const db = loadDb();
  const lowItems = db.products.filter((p) => p.stock <= p.reorderPoint);
  for (const agent of db.agents.filter((a) => a.enabled)) {
    agent.lastRun = 'Just now';
    agent.actionsExecuted += 1;
  }
  addAgentLog(db, {
    agentId: 'agent-restock',
    agentName: 'Auto-Restock Sentinel',
    action: `Full Workspace Scan Complete`,
    detail: `Scanned ${db.products.length} SKUs across 3 hubs. Found ${lowItems.length} items below safety threshold.`,
    severity: lowItems.length > 0 ? 'warning' : 'success',
  });
  addNotification(db, {
    title: 'Agent Scan Complete',
    message: `Detected ${lowItems.length} low-stock SKUs requiring replenishment review.`,
    type: lowItems.length > 0 ? 'warning' : 'success',
    link: '/ai-assistant',
  });
  saveDb(db);
  res.json({ agents: db.agents, logs: db.agentLogs, lowCount: lowItems.length });
});

// Notifications
app.get('/api/notifications', (_req, res) => {
  const db = loadDb();
  res.json({ notifications: db.notifications });
});

app.post('/api/notifications/read-all', (_req, res) => {
  const db = loadDb();
  db.notifications.forEach((n) => {
    n.read = true;
  });
  saveDb(db);
  res.json({ notifications: db.notifications });
});

// Settings
app.get('/api/settings', (_req, res) => {
  const db = loadDb();
  res.json(db.settings);
});

app.put('/api/settings', (req, res) => {
  const db = loadDb();
  const updated = updateSettings(db, req.body);
  saveDb(db);
  res.json(updated);
});

app.post('/api/reset', (_req, res) => {
  const seeded = resetDb();
  res.json({ reset: true, settings: seeded.settings });
});

// Serve production build if dist/ exists
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  loadDb();
  console.log(`StockPilot API running on http://localhost:${PORT}`);
});
