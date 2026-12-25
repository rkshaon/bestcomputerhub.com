// File: /tests/customer-order-list.test.ts
// #691: customer order list at /my-account/orders.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  ORDER_LIST_PAGE_SIZE,
  filterOrdersByStatus,
  getOrderStatusFilterOptions,
  getPaymentStatusLabel,
  paginateOrders
} from '../utils/orderList.ts';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const orders: any[] = [
  { id: '1', status: 'pending' },
  { id: '2', status: 'delivered' },
  { id: '3', status: 'pending' },
  { id: '4', status: 'cancelled' }
];

test('filter options list only the statuses present, with counts', () => {
  assert.deepEqual(getOrderStatusFilterOptions(orders), [
    { value: 'all', label: 'All orders (4)' },
    { value: 'pending', label: 'Pending (2)' },
    { value: 'delivered', label: 'Delivered (1)' },
    { value: 'cancelled', label: 'Cancelled (1)' }
  ]);
  assert.deepEqual(getOrderStatusFilterOptions([]), [{ value: 'all', label: 'All orders (0)' }]);
});

test('filtering by status keeps matching orders; all keeps everything', () => {
  assert.deepEqual(filterOrdersByStatus(orders, 'pending').map((o) => o.id), ['1', '3']);
  assert.equal(filterOrdersByStatus(orders, 'all').length, 4);
  assert.equal(filterOrdersByStatus(orders, '').length, 4);
  assert.equal(filterOrdersByStatus(orders, 'shipped').length, 0);
});

test('pagination slices and clamps the page', () => {
  const items = Array.from({ length: 25 }, (_, i) => i);
  const first = paginateOrders(items, 1);
  assert.equal(first.items.length, ORDER_LIST_PAGE_SIZE);
  assert.equal(first.totalPages, 3);
  assert.deepEqual(paginateOrders(items, 3).items, [20, 21, 22, 23, 24]);
  assert.equal(paginateOrders(items, 99).page, 3);
  assert.equal(paginateOrders(items, 0).page, 1);
  assert.deepEqual(paginateOrders([], 1), { items: [], page: 1, totalPages: 1 });
});

test('payment label reads Paid for collected payments', () => {
  assert.equal(getPaymentStatusLabel('collected'), 'Paid');
  assert.equal(getPaymentStatusLabel('paid'), 'Paid');
  assert.equal(getPaymentStatusLabel('unpaid'), 'Unpaid');
  assert.equal(getPaymentStatusLabel(undefined), 'Unpaid');
  assert.equal(getPaymentStatusLabel('failed'), 'Failed');
});

test('the page uses the shared badge map, a real filter, pagination and the shared date format', () => {
  const page = read('pages/my-account/orders/index.vue');
  assert.match(page, /getOrderStatusBadgeMeta/);
  assert.match(page, /<select[\s\S]*v-model="statusFilter"/);
  assert.match(page, /<UiPagination/);
  assert.match(page, /formatDate\(order\.createdAt\)/);
  assert.doesNotMatch(page, /toLocaleDateString/);
  assert.doesNotMatch(page, /Filter By/);
});
