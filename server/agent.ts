import {
  formatINR,
  getStockStatus,
  type ChatMessage,
  type DatabaseState,
  type OrderStatus,
} from '../shared/types.ts';
import { addAgentLog, addNotification, updateOrderStatus, updateProductStock } from './store.ts';

function findProductInPrompt(db: DatabaseState, lower: string) {
  // Match by SKU first, then longest name match or partial word match
  const bySku = db.products.find((p) => lower.includes(p.sku.toLowerCase()));
  if (bySku) return bySku;

  const sorted = [...db.products].sort((a, b) => b.name.length - a.name.length);
  for (const p of sorted) {
    const pLower = p.name.toLowerCase();
    if (lower.includes(pLower)) return p;
    // Match significant prefix words like "nike air max", "sony wh-1000", "keychron", "apple watch"
    const tokens = pLower.split(/\s+/).filter((t) => t.length >= 4);
    const matches = tokens.filter((t) => lower.includes(t));
    if (matches.length >= 2 || (tokens.length === 1 && matches.length === 1)) {
      return p;
    }
    if (tokens.some((t) => ['keychron', 'garmin', 'logitech', 'benq', 'bose', 'adidas', 'nothing'].includes(t) && lower.includes(t))) {
      return p;
    }
  }
  return null;
}

export function processAgentPrompt(db: DatabaseState, rawPrompt: string): ChatMessage {
  const prompt = rawPrompt.trim();
  const lower = prompt.toLowerCase();
  const timestamp = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  // 1. Restock ALL low stock items
  if (
    (lower.includes('restock all') || lower.includes('replenish all') || lower.includes('order all low')) &&
    (lower.includes('low') || lower.includes('stock') || lower.includes('all'))
  ) {
    const lowItems = db.products.filter((p) => p.stock <= p.reorderPoint);
    if (lowItems.length === 0) {
      return {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        title: 'All Inventory Healthy',
        subtitle: '0 SKUs below safety threshold',
        body: 'Every SKU across Mumbai Central, Bengaluru Tech Park, and Delhi NCR is currently above its reorder threshold.',
        badge: 'Healthy',
        badgeVariant: 'success',
        timestamp,
      };
    }

    let totalCost = 0;
    const rows = lowItems.map((p) => {
      const qty = Math.max(db.settings.defaultRestockQty, p.reorderPoint * 2 - p.stock);
      totalCost += qty * p.price * 0.65;
      updateProductStock(db, p.id, qty, 'AI Bulk Restock');
      return {
        product: p.name,
        warehouse: p.warehouse,
        remaining: `${p.stock} units`,
        remainingTone: 'success' as const,
        suggestedOrder: `+${qty} added`,
      };
    });

    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      title: `Bulk Restock Executed (${lowItems.length} SKUs)`,
      subtitle: 'Purchase orders dispatched across active warehouses',
      badge: 'Completed',
      badgeVariant: 'success',
      tableHeaders: ['Product', 'Warehouse', 'New Stock', 'Action Taken'],
      tableRows: rows,
      footerNote: `Estimated wholesale PO value: ${formatINR(totalCost)}`,
      timestamp,
    };
  }

  // 2. Add / restock / set stock for a specific product
  const qtyMatch = prompt.match(/(\d+)/);
  const targetProduct = findProductInPrompt(db, lower);
  if (
    targetProduct &&
    (lower.includes('add') ||
      lower.includes('restock') ||
      lower.includes('increase') ||
      lower.includes('remove') ||
      lower.includes('deduct') ||
      lower.includes('set'))
  ) {
    const qty = qtyMatch ? parseInt(qtyMatch[1], 10) : db.settings.defaultRestockQty;
    const isRemoval = lower.includes('remove') || lower.includes('deduct') || lower.includes('decrease');
    const isSet = lower.includes('set') && lower.includes('to');
    const delta = isSet ? qty - targetProduct.stock : isRemoval ? -qty : qty;

    const prevStatus = getStockStatus(targetProduct.stock, targetProduct.reorderPoint);
    updateProductStock(db, targetProduct.id, delta, 'AI Assistant command');
    const newStatus = getStockStatus(targetProduct.stock, targetProduct.reorderPoint);

    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      title: `Inventory Updated: ${targetProduct.name}`,
      subtitle: `SKU ${targetProduct.sku} · ${targetProduct.warehouse}`,
      body: `${delta >= 0 ? `Added ${delta}` : `Removed ${Math.abs(delta)}`} units for ${targetProduct.name}. Available stock is now ${targetProduct.stock} units (status: ${prevStatus} → ${newStatus}).`,
      badge: 'Completed',
      badgeVariant: 'success',
      timestamp,
    };
  }

  // 3. Show products with low stock / out of stock
  if (
    lower.includes('low stock') ||
    lower.includes('out of stock') ||
    lower.includes('reorder') ||
    lower.includes('threshold') ||
    lower.includes('stockout')
  ) {
    const lowProducts = db.products
      .filter((p) => p.stock <= p.reorderPoint)
      .sort((a, b) => a.stock - b.stock);

    if (lowProducts.length === 0) {
      return {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        title: 'No Low Stock Alerts',
        subtitle: 'All active SKUs are above safety thresholds',
        body: `All ${db.products.length} catalog SKUs across 3 warehouses have healthy inventory coverage.`,
        badge: 'Healthy',
        badgeVariant: 'success',
        timestamp,
      };
    }

    const topLow = lowProducts[0];
    const poTotal = lowProducts.reduce((acc, p) => {
      const suggested = p.stock === 0 ? 30 : Math.max(25, p.reorderPoint * 3 - p.stock);
      return acc + suggested * p.price * 0.55;
    }, 0);

    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      title: `${lowProducts.length} Products Below Safety Threshold`,
      subtitle: 'Live warehouse telemetry · projected stockout risk',
      badge: 'Action Needed',
      badgeVariant: 'warning',
      tableHeaders: ['Product', 'Warehouse', 'Remaining', 'Suggested Order'],
      tableRows: lowProducts.slice(0, 6).map((p) => {
        const suggested = p.stock === 0 ? 30 : Math.max(25, p.reorderPoint * 3 - p.stock);
        return {
          product: p.name,
          warehouse: p.warehouse,
          remaining: `${p.stock} units`,
          remainingTone: p.stock <= 6 ? 'error' : 'warning',
          suggestedOrder: `+${suggested} units`,
        };
      }),
      footerNote: `Estimated PO total: ${formatINR(poTotal)}`,
      action: {
        label: `Restock ${topLow.name} (+50)`,
        prompt: `Add 50 units to ${topLow.name}`,
      },
      timestamp,
    };
  }

  // 4. Monthly sales report
  if (lower.includes('sales report') || lower.includes('revenue') || lower.includes('monthly')) {
    const activeOrders = db.orders.filter((o) => o.status !== 'Cancelled');
    const orderSum = activeOrders.reduce((s, o) => s + o.total, 0);
    const baseRevenue = 472933; // prior baseline for 30d window
    const totalRevenue = baseRevenue + orderSum;
    const aov = Math.round(orderSum / Math.max(1, activeOrders.length));

    const categoryTotals: Record<string, number> = {};
    for (const order of activeOrders) {
      for (const item of order.items) {
        const prod = db.products.find((p) => p.id === item.productId);
        const cat = prod?.category ?? 'Other';
        categoryTotals[cat] = (categoryTotals[cat] || 0) + item.qty * item.unitPrice;
      }
    }
    const topCats = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
    const topCatText = topCats
      .slice(0, 2)
      .map(([cat, val]) => `${cat} (${formatINR(val)})`)
      .join(', followed by ');

    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      title: 'Monthly Sales Report — Dec 2026',
      subtitle: `Gross Revenue: ${formatINR(totalRevenue)} (+12.4% MoM)`,
      body: `${activeOrders.length} active orders tracked in current batch across 3 warehouses. Top category volume: ${topCatText}. Average order value: ${formatINR(aov)}.`,
      badge: 'Report Ready',
      badgeVariant: 'info',
      timestamp,
    };
  }

  // 5. Fastest selling products
  if (lower.includes('fastest') || lower.includes('selling') || lower.includes('velocity') || lower.includes('top product')) {
    const fastest = [...db.products]
      .sort((a, b) => b.velocityPerDay - a.velocityPerDay)
      .slice(0, 4);

    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      title: 'Fastest Selling Products (Last 7 Days)',
      subtitle: 'Ranked by daily sell-through velocity',
      badge: 'Velocity Insight',
      badgeVariant: 'info',
      tableHeaders: ['Product', 'Warehouse', 'Stock Left', 'Velocity'],
      tableRows: fastest.map((p) => ({
        product: p.name,
        warehouse: p.warehouse,
        remaining: `${p.stock} units`,
        remainingTone: p.stock <= p.reorderPoint ? 'warning' : 'success',
        suggestedOrder: `${p.velocityPerDay.toFixed(1)} units/day`,
      })),
      footerNote: `${fastest[0].name} leads demand at ${fastest[0].velocityPerDay.toFixed(1)} units/day.`,
      timestamp,
    };
  }

  // 6. Order status update or lookup
  const orderIdMatch = prompt.match(/#?SP-\d+/i);
  if (orderIdMatch) {
    const normalizedId = orderIdMatch[0].startsWith('#')
      ? orderIdMatch[0].toUpperCase()
      : `#${orderIdMatch[0].toUpperCase()}`;
    const targetStatus: OrderStatus | null = lower.includes('fulfill')
      ? 'Fulfilled'
      : lower.includes('ship')
      ? 'Shipped'
      : lower.includes('cancel')
      ? 'Cancelled'
      : lower.includes('process')
      ? 'Processing'
      : null;

    if (targetStatus) {
      const updated = updateOrderStatus(db, normalizedId, targetStatus);
      if (updated) {
        return {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          title: `Order ${updated.id} Updated`,
          subtitle: `${updated.customer} · ${updated.warehouse}`,
          body: `Order ${updated.id} (${formatINR(updated.total)}) has been moved to ${updated.status}.`,
          badge: updated.status,
          badgeVariant: targetStatus === 'Cancelled' ? 'warning' : 'success',
          timestamp,
        };
      }
    }

    const found = db.orders.find((o) => o.id === normalizedId);
    if (found) {
      return {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        title: `Order ${found.id} — ${found.status}`,
        subtitle: `${found.customer} · ${found.city} · ${found.channel}`,
        body: `Contains ${found.items.map((i) => `${i.qty}× ${i.productName}`).join(', ')}. Total: ${formatINR(found.total)}. Fulfilling from ${found.warehouse}.`,
        badge: found.status,
        badgeVariant: found.status === 'Fulfilled' ? 'success' : 'info',
        timestamp,
      };
    }
  }

  if (lower.includes('order') || lower.includes('pending') || lower.includes('processing')) {
    const pending = db.orders.filter((o) => o.status === 'Processing' || o.status === 'Shipped');
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      title: `${pending.length} Active Orders In Pipeline`,
      subtitle: 'Processing and in-transit shipments',
      badge: 'Live Orders',
      badgeVariant: 'info',
      tableHeaders: ['Order', 'Warehouse', 'Status', 'Total'],
      tableRows: pending.slice(0, 5).map((o) => ({
        product: `${o.id} · ${o.customer}`,
        warehouse: o.warehouse,
        remaining: o.status,
        remainingTone: o.status === 'Processing' ? 'warning' : 'success',
        suggestedOrder: formatINR(o.total),
      })),
      timestamp,
    };
  }

  // 7. Generic workspace telemetry summary
  const totalUnits = db.products.reduce((s, p) => s + p.stock, 0);
  const totalValue = db.products.reduce((s, p) => s + p.stock * p.price, 0);
  const lowCount = db.products.filter((p) => p.stock <= p.reorderPoint).length;

  addAgentLog(db, {
    agentId: 'agent-velocity',
    agentName: 'Demand Forecaster',
    action: 'Answered Ad-hoc Query',
    detail: `Processed prompt: "${prompt}"`,
    severity: 'info',
  });
  addNotification(db, {
    title: 'AI Query Completed',
    message: `Analyzed "${prompt.slice(0, 48)}" across ${db.products.length} SKUs.`,
    type: 'info',
    link: '/ai-assistant',
  });

  return {
    id: `msg-${Date.now()}`,
    role: 'assistant',
    title: 'StockPilot Agent Analysis',
    subtitle: 'Live workspace query',
    body: `Processed "${prompt}". Monitoring ${db.products.length} catalog SKUs (${totalUnits.toLocaleString('en-IN')} units on hand worth ${formatINR(totalValue)}) across 3 warehouses. Currently ${lowCount} SKUs are at or below safety threshold. Try commands like "Add 50 units to Nike Air Max", "Restock all low stock", or "Mark #SP-9480 as Shipped".`,
    badge: 'Synced',
    badgeVariant: 'info',
    action: lowCount > 0 ? { label: 'Restock All Low Stock', prompt: 'Restock all low stock items' } : undefined,
    timestamp,
  };
}
