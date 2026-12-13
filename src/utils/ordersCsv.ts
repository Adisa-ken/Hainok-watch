import type { StoredCustomerOrder } from '../services/ordersService';

export const CSV_HEADERS = [
  'Order ID',
  'Date',
  'Customer Name',
  'Phone / WhatsApp',
  'Delivery Zone',
  'Address',
  'Qty',
  'Unit Price (NGN)',
  'Delivery Fee (NGN)',
  'Total (NGN)',
  'Payment Method',
  'Status',
  'Sheet Sync',
  'Note',
] as const;

const FORMULA_TRIGGER_REGEX = /^[=+\-@\t\r]/;

export function escapeCsvCell(value: string | number): string {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }

  const normalized = value.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const safeText = FORMULA_TRIGGER_REGEX.test(normalized) ? `'${normalized}` : normalized;

  if (/[",\n]/.test(safeText)) {
    return `"${safeText.replace(/"/g, '""')}"`;
  }

  return safeText;
}

export function formatOrderTimestamp(createdAtMs: number): string {
  return new Date(createdAtMs).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

export function orderToCsvValues(order: StoredCustomerOrder): (string | number)[] {
  const paymentLabel =
    order.paymentMethod === 'cash-on-delivery'
      ? 'Pay on Delivery'
      : 'Pre-Dispatch Bank Transfer';

  return [
    order.orderCode,
    formatOrderTimestamp(order.createdAtMs),
    order.fullName,
    order.phone,
    order.zoneLabel,
    order.address,
    order.quantity,
    order.unitOfferPrice,
    order.deliveryFee,
    order.total,
    paymentLabel,
    order.status.toUpperCase(),
    order.syncedToSheet ? 'Synced' : 'Pending Sync',
    order.note || '-',
  ];
}

export function buildOrdersCsv(orders: StoredCustomerOrder[]): string {
  const lines = [
    CSV_HEADERS.map((header) => escapeCsvCell(header)).join(','),
    ...orders.map((order) => orderToCsvValues(order).map((cell) => escapeCsvCell(cell)).join(',')),
  ];

  // Include UTF-8 BOM so Excel opens international text cleanly
  return `\uFEFF${lines.join('\r\n')}`;
}

export function buildCsvFilename(statusFilter: string, date = new Date()): string {
  const isoDate = date.toISOString().slice(0, 10);
  const suffix = statusFilter === 'all' ? 'all' : statusFilter;
  return `gp9-orders-${suffix}-${isoDate}.csv`;
}
