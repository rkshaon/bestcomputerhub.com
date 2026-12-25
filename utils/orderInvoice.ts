// File: /utils/orderInvoice.ts
// Pure helpers for the order invoice PDF, which the backend generates.
// The status rule mirrors the backend: a pending or cancelled order never became a sale, so it is
// printed as an "Order Summary"; every other status (including returned) is an "Invoice".

import type { OrderStatus } from '@/types/order';

export type OrderInvoiceKind = 'invoice' | 'summary';

/** Which document the backend prints for an order in this status. */
export function getOrderInvoiceKind(status: OrderStatus | string | null | undefined): OrderInvoiceKind {
  const value = String(status ?? '').trim().toLowerCase();
  return value === 'pending' || value === 'cancelled' ? 'summary' : 'invoice';
}

/** Button label: "Download invoice" or "Download order summary". */
export function getOrderInvoiceLabel(status: OrderStatus | string | null | undefined): string {
  return getOrderInvoiceKind(status) === 'summary' ? 'order summary' : 'invoice';
}

/** File name offered for the saved PDF, safe for every operating system. */
export function getOrderInvoiceFileName(orderNumber: string | null | undefined, orderId: string | number): string {
  const base = String(orderNumber ?? '').trim() || `order-${orderId}`;
  return `${base.replace(/[^A-Za-z0-9_-]+/g, '-')}.pdf`;
}

export type OrderInvoiceScope = 'customer' | 'staff';

/** Backend path of the invoice PDF: the customer's own order, or any order for staff. */
export function getOrderInvoicePath(scope: OrderInvoiceScope, orderId: string | number): string {
  return scope === 'staff' ? `/api/v1/sales/${orderId}/invoice/` : `/api/v1/orders/${orderId}/invoice/`;
}

/** Which PDF the order document composable and preview modal work with. */
export type OrderDocument = 'invoice' | 'packing-slip';

/** Backend path of the packing slip PDF (staff only). */
export function getOrderPackingSlipPath(orderId: string | number): string {
  return `/api/v1/sales/${orderId}/packing-slip/`;
}

/** File name offered for the saved packing slip, safe for every operating system. */
export function getOrderPackingSlipFileName(orderNumber: string | null | undefined, orderId: string | number): string {
  return getOrderInvoiceFileName(orderNumber, orderId).replace(/\.pdf$/, '-packing-slip.pdf');
}
