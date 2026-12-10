// File: /tests/order-detail-mapper.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { mapOrderDetail } from '../utils/order.ts';
import type { BackendOrderDetail } from '../types/checkout';

const base = {
  id: 7,
  invoice_number: 'SALE-1',
  status: 'DELIVERED',
  payment_status: 'UNPAID',
  channel: 'WEBSITE',
  items: [],
  subtotal_amount: '100.00',
  discount_amount: '0.00',
  tax_amount: '0.00',
  shipping_amount: '60.00',
  total_amount: '160.00',
  notes: '',
  created_at: '2026-12-10T00:00:00Z',
  updated_at: '2026-12-10T00:00:00Z',
  allowed_next_statuses: [],
  account: null,
  accounting_transaction: null,
  return_transaction: null,
  collection_transaction: null
};

const address = {
  first_name: 'Rahim',
  last_name: 'Uddin',
  company: '',
  address_1: 'House 1, Road 2',
  address_2: 'Flat 3B',
  city: 'Dhaka',
  state: '',
  postcode: '1205',
  country: 'Bangladesh',
  phone: '01711000000'
};

const admin = (overrides: Record<string, unknown>) =>
  ({ ...base, customer: null, ...overrides }) as unknown as BackendOrderDetail;

test('admin sale detail: address and method come from the snapshots', () => {
  const order = mapOrderDetail(admin({
    shipping_address_snapshot: address,
    shipping_method_snapshot: { id: 2, name: 'Inside Dhaka', code: 'IN' },
    payment_method: { id: 1, code: 'COD', name: 'Cash on Delivery' }
  }));
  assert.equal(order.shippingAddress?.street, 'House 1, Road 2');
  assert.equal(order.shippingAddress?.street2, 'Flat 3B');
  assert.equal(order.shippingAddress?.phone, '01711000000');
  assert.equal(order.shippingMethod?.name, 'Inside Dhaka');
  assert.equal(order.channel, 'WEBSITE');
  assert.equal(order.paymentMethodCode, 'COD');
});

test('staff-created order: empty snapshots mean no address and no method', () => {
  const order = mapOrderDetail(admin({ shipping_address_snapshot: {}, shipping_method_snapshot: {} }));
  assert.equal(order.shippingAddress, null);
  assert.equal(order.shippingMethod, null);
});

test('customer order API shape still maps', () => {
  const order = mapOrderDetail(admin({
    shipping_address: address,
    shipping_method: { id: 2, name: 'Inside Dhaka', code: 'IN' }
  }));
  assert.equal(order.shippingAddress?.city, 'Dhaka');
  assert.equal(order.shippingMethod?.code, 'IN');
});

test('admin customer type and status are read from customer_type / is_active', () => {
  const order = mapOrderDetail(admin({
    customer: { id: 3, user: null, full_name: 'Rahim Uddin', customer_type: 'WEBSITE', is_active: false }
  }));
  assert.equal(order.customerType, 'WEBSITE');
  assert.equal(order.customerStatus, 'Inactive');
});

test('billing address: admin snapshot, customer API, and none on older orders', () => {
  const billing = { ...address, address_1: '9 Billing Rd', city: 'Chattogram' };

  const adminOrder = mapOrderDetail(admin({ shipping_address_snapshot: address, billing_address_snapshot: billing }));
  assert.equal(adminOrder.billingAddress?.street, '9 Billing Rd');
  assert.equal(adminOrder.shippingAddress?.street, 'House 1, Road 2');

  const customerOrder = mapOrderDetail(admin({ shipping_address: address, billing_address: billing }));
  assert.equal(customerOrder.billingAddress?.city, 'Chattogram');

  const olderOrder = mapOrderDetail(admin({ shipping_address_snapshot: address, billing_address_snapshot: {} }));
  assert.equal(olderOrder.billingAddress, null);

  const customerOlder = mapOrderDetail(admin({ shipping_address: address, billing_address: null }));
  assert.equal(customerOlder.billingAddress, null);
});
