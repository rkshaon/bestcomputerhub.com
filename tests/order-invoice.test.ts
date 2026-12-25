// File: /tests/order-invoice.test.ts
// #689: invoice download and print on the order pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  getOrderInvoiceFileName,
  getOrderInvoiceKind,
  getOrderInvoiceLabel,
  getOrderInvoicePath,
  getOrderPackingSlipFileName,
  getOrderPackingSlipPath
} from '../utils/orderInvoice.ts';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('pending and cancelled orders are order summaries', () => {
  assert.equal(getOrderInvoiceKind('pending'), 'summary');
  assert.equal(getOrderInvoiceKind('cancelled'), 'summary');
  assert.equal(getOrderInvoiceKind('CANCELLED'), 'summary');
  assert.equal(getOrderInvoiceLabel('pending'), 'order summary');
});

test('every other status, returned included, is an invoice', () => {
  for (const status of ['confirmed', 'processing', 'packaged', 'shipped', 'out_of_delivery', 'delivered', 'returned']) {
    assert.equal(getOrderInvoiceKind(status), 'invoice', status);
  }
  assert.equal(getOrderInvoiceLabel('delivered'), 'invoice');
  assert.equal(getOrderInvoiceKind(undefined), 'invoice');
});

test('file name is the invoice number and filesystem safe', () => {
  assert.equal(getOrderInvoiceFileName('SALE-20261013-000041', 7), 'SALE-20261013-000041.pdf');
  assert.equal(getOrderInvoiceFileName('A/B C', 7), 'A-B-C.pdf');
  assert.equal(getOrderInvoiceFileName('', 7), 'order-7.pdf');
  assert.equal(getOrderInvoiceFileName(null, 7), 'order-7.pdf');
});

test('customers use their own order endpoint, staff the sales endpoint', () => {
  assert.equal(getOrderInvoicePath('customer', 5), '/api/v1/orders/5/invoice/');
  assert.equal(getOrderInvoicePath('staff', 5), '/api/v1/sales/5/invoice/');
});

test('the four order routes offer the invoice buttons', () => {
  const customerList = read('pages/my-account/orders/index.vue');
  assert.match(customerList, /<OrderInvoiceButtons[^>]*scope="customer"[^>]*variant="compact"/);
  assert.match(read('pages/my-account/orders/[id].vue'), /<OrderInvoiceButtons[^>]*scope="customer"/);
  assert.match(read('pages/admin/orders/index.vue'), /<OrderInvoiceButtons[^>]*scope="staff"[^>]*variant="icon"/);
  assert.match(read('components/admin/AdminOrderActions.vue'), /<OrderInvoiceButtons[^>]*scope="staff"/);
});

test('the composable fetches the PDF as a blob and offers download and print', () => {
  const source = read('composables/useOrderInvoice.ts');
  assert.match(source, /responseType: 'blob'/);
  assert.match(source, /const download/);
  assert.match(source, /const print/);
});

test('packing slip path and file name', () => {
  assert.equal(getOrderPackingSlipPath(42), '/api/v1/sales/42/packing-slip/');
  assert.equal(getOrderPackingSlipFileName('SALE-2026/12 7', 42), 'SALE-2026-12-7-packing-slip.pdf');
  assert.equal(getOrderPackingSlipFileName('', 42), 'order-42-packing-slip.pdf');
});

test('packing slip buttons are staff only, reuse the invoice composable and the preview modal', () => {
  const buttons = read('components/commerce/OrderPackingSlipButtons.vue');
  assert.match(buttons, /useOrderInvoice\('staff', 'packing-slip'\)/);
  assert.match(buttons, /kind="packing-slip"/);
  assert.match(read('components/admin/AdminOrderActions.vue'), /<OrderPackingSlipButtons :order="order" \/>/);
  // Never offered on the customer pages.
  assert.doesNotMatch(read('pages/my-account/orders/[id].vue'), /PackingSlip/);
  assert.doesNotMatch(read('pages/my-account/orders/index.vue'), /PackingSlip/);
});
