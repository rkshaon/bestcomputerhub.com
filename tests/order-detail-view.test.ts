// File: /tests/order-detail-view.test.ts
// #690: shared order detail view and customer order detail page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  canCustomerCancelOrder,
  getOrderProgress,
  getPaymentMethodLabel,
  mapOrderDetail
} from '../utils/order.ts';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

const customerPayload: any = {
  id: 7,
  invoice_number: 'SALE-1',
  status: 'PENDING',
  payment_status: 'UNPAID',
  channel: 'Website',
  customer: { id: 3, user: null, full_name: 'Rina Akter' },
  items: [
    {
      id: 1,
      product_variant: { id: 9, sku: 'SKU-9', name: 'Black', product: null },
      product_name: 'Widget',
      quantity: 2,
      unit_price: '100.00',
      line_total: '200.00'
    }
  ],
  pricing: { subtotal: '200.00', shipping_charge: '60.00', discount_total: '10.00', tax_total: '0.00', grand_total: '250.00' },
  created_at: '2026-12-20T10:00:00Z',
  updated_at: '2026-12-20T10:00:00Z'
};

test('customer order totals come from the grouped pricing object', () => {
  const order = mapOrderDetail(customerPayload);
  assert.equal(order.subtotal, 200);
  assert.equal(order.shippingCharge, 60);
  assert.equal(order.discountTotal, 10);
  assert.equal(order.taxTotal, 0);
  assert.equal(order.totalAmount, 250);
  assert.equal(order.items[0]?.variantName, 'Black');
});

test('staff order totals still come from the flat amount fields', () => {
  const { pricing: _pricing, ...rest } = customerPayload;
  const order = mapOrderDetail({
    ...rest,
    subtotal_amount: '300.00',
    shipping_amount: '0.00',
    discount_amount: '0.00',
    tax_amount: '5.00',
    total_amount: '305.00'
  });
  assert.equal(order.subtotal, 300);
  assert.equal(order.taxTotal, 5);
  assert.equal(order.totalAmount, 305);
});

test('a customer may cancel only a pending order', () => {
  assert.equal(canCustomerCancelOrder('pending'), true);
  assert.equal(canCustomerCancelOrder('PENDING'), true);
  for (const status of ['confirmed', 'shipped', 'delivered', 'cancelled', 'returned']) {
    assert.equal(canCustomerCancelOrder(status), false, status);
  }
});

test('progress marks steps done, current and upcoming', () => {
  const steps = getOrderProgress('packaged');
  assert.deepEqual(
    steps.map((s) => s.state),
    ['done', 'done', 'done', 'current', 'upcoming', 'upcoming', 'upcoming']
  );
  assert.ok(getOrderProgress('delivered').every((s) => s.state === 'done'));
  assert.equal(getOrderProgress('pending')[0]?.state, 'current');
});

test('cancelled and returned orders have no progress steps', () => {
  assert.deepEqual(getOrderProgress('cancelled'), []);
  assert.deepEqual(getOrderProgress('returned'), []);
});

test('payment method label', () => {
  assert.equal(getPaymentMethodLabel('COD'), 'Cash on Delivery');
  assert.equal(getPaymentMethodLabel('bkash'), 'bkash');
  assert.equal(getPaymentMethodLabel(''), null);
  assert.equal(getPaymentMethodLabel(undefined), null);
});

test('the shared view hides staff-only blocks unless staff is set', () => {
  const view = read('components/commerce/OrderDetailView.vue');
  assert.match(view, /<template v-if="staff">/);
  assert.match(view, /v-if="staff && order\.accounting"/);
  assert.match(view, /v-if="order\.discountTotal"/);
  assert.match(view, /v-if="order\.taxTotal"/);
  assert.match(view, /emit\('cancel'\)/);
  assert.match(read('pages/admin/orders/[id].vue'), /<OrderDetailView :order="order" staff \/>/);
});

test('the customer page confirms with a modal and returns to the orders list', () => {
  const page = read('pages/my-account/orders/[id].vue');
  assert.doesNotMatch(page, /confirm\(/);
  assert.match(page, /<OrderCancelConfirmModal/);
  assert.match(page, /to="\/my-account\/orders"/);
  assert.doesNotMatch(page, /'\/account'/);
});

test('an order item carries its product image and slug when the API sends them', () => {
  const withImage = mapOrderDetail({
    ...customerPayload,
    items: [{ ...customerPayload.items[0], product_slug: 'widget', product_image: ' https://shop.example/media/w.webp ' }]
  });
  assert.deepEqual(withImage.items[0]?.product.images, ['https://shop.example/media/w.webp']);
  assert.equal(withImage.items[0]?.product.slug, 'widget');
});

test('items without an image (or from an older backend) get no image', () => {
  assert.deepEqual(mapOrderDetail(customerPayload).items[0]?.product.images, []);
  const nullImage = mapOrderDetail({
    ...customerPayload,
    items: [{ ...customerPayload.items[0], product_image: null }]
  });
  assert.deepEqual(nullImage.items[0]?.product.images, []);
});

test('the detail view shows the item image and falls back to the placeholder icon', () => {
  const view = read('components/commerce/OrderDetailView.vue');
  assert.match(view, /v-if="item\.product\?\.images\?\.\[0\]"/);
  assert.match(view, /<Package v-else/);
});
