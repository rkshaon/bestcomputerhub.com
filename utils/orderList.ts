// File: /utils/orderList.ts
// Pure helpers for the customer order list at /my-account/orders (#691).
import type { Order } from '@/types/order';

export const ORDER_LIST_PAGE_SIZE = 10;

export interface OrderStatusFilterOption {
  value: string;
  label: string;
}

const humanizeStatus = (status: string): string =>
  status
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

/**
 * "All orders" plus one option per status the customer actually has, each with its count.
 * `labelFor` names a status (the page passes the shared badge label so both read the same).
 */
export function getOrderStatusFilterOptions(
  orders: Array<Pick<Order, 'status'>>,
  labelFor: (status: string) => string = humanizeStatus
): OrderStatusFilterOption[] {
  const counts = new Map<string, number>();
  for (const order of orders) {
    counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
  }
  const options: OrderStatusFilterOption[] = [{ value: 'all', label: `All orders (${orders.length})` }];
  for (const [status, count] of counts) {
    options.push({ value: status, label: `${labelFor(status)} (${count})` });
  }
  return options;
}

/** Orders in one status, or all of them for `all` (or an empty value). */
export function filterOrdersByStatus<T extends Pick<Order, 'status'>>(orders: T[], status: string): T[] {
  if (!status || status === 'all') return orders;
  return orders.filter((order) => order.status === status);
}

/** One page (1-based) of a list; a page past the end is clamped to the last page. */
export function paginateOrders<T>(
  items: T[],
  page: number,
  pageSize: number = ORDER_LIST_PAGE_SIZE
): { items: T[]; page: number; totalPages: number } {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const start = (current - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), page: current, totalPages };
}

/** Customer-facing payment label; the backend's `collected` means the customer has paid. */
export function getPaymentStatusLabel(status: string | null | undefined): string {
  const value = String(status ?? '').trim().toLowerCase();
  if (value === 'collected' || value === 'paid') return 'Paid';
  if (value === 'unpaid' || !value) return 'Unpaid';
  return value.charAt(0).toUpperCase() + value.slice(1);
}
