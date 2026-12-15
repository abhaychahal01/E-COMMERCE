import type { OrderStatus, StockStatus } from '../../../backend/shared/types';

export function StockBadge({ status }: { status: StockStatus | 'Healthy' }) {
  if (status === 'In Stock' || status === 'Healthy') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" aria-hidden="true" />
        <span className="font-body text-label-sm whitespace-nowrap">{status}</span>
      </span>
    );
  }
  if (status === 'Low Stock') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-warning shrink-0" aria-hidden="true" />
        <span className="font-body text-label-sm whitespace-nowrap">{status}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-light-error shrink-0" aria-hidden="true" />
      <span className="font-body text-label-sm whitespace-nowrap">{status}</span>
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  if (status === 'Fulfilled') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" aria-hidden="true" />
        <span className="font-body text-label-sm">Fulfilled</span>
      </span>
    );
  }
  if (status === 'Shipped') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-info-container text-on-info-container whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-info shrink-0" aria-hidden="true" />
        <span className="font-body text-label-sm">Shipped</span>
      </span>
    );
  }
  if (status === 'Processing') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-warning shrink-0" aria-hidden="true" />
        <span className="font-body text-label-sm">Processing</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-light-error shrink-0" aria-hidden="true" />
      <span className="font-body text-label-sm">Cancelled</span>
    </span>
  );
}
