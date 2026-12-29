import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyFreshAvailability,
  cartTotalPrice,
  getCartLinePricing,
  hasUpcomingItems
} from '../utils/cartTotals.ts';

const line = (price: number, quantity: number, extra: Record<string, unknown> = {}) => ({
  product: { price, current_selling_price: price, ...extra },
  quantity
});

test('the total sums price times quantity', () => {
  assert.equal(cartTotalPrice([line(100, 2), line(50, 1)]), 250);
});

test('an upcoming line adds nothing to the total', () => {
  assert.equal(cartTotalPrice([line(100, 2), line(9999, 3, { is_upcoming: true })]), 200);
});

test('a cart of only upcoming items totals zero', () => {
  assert.equal(cartTotalPrice([line(500, 1, { is_upcoming: true })]), 0);
});

test('missing or broken prices and quantities count as zero', () => {
  assert.equal(cartTotalPrice([{ product: null, quantity: 2 }, { product: { price: NaN }, quantity: 1 }, line(10, 0)]), 0);
  assert.equal(cartTotalPrice(null), 0);
  assert.equal(cartTotalPrice(undefined), 0);
});

test('hasUpcomingItems sees an upcoming line', () => {
  assert.equal(hasUpcomingItems([line(1, 1)]), false);
  assert.equal(hasUpcomingItems([line(1, 1), line(2, 1, { is_upcoming: true })]), true);
  assert.equal(hasUpcomingItems(null), false);
});

test('a product that became upcoming loses its saved price and is flagged', () => {
  const saved = { id: 7, name: 'GPU', price: 90000, current_selling_price: 90000, is_upcoming: false };
  const next = applyFreshAvailability(saved, { is_upcoming: true, price: 0 });
  assert.equal(next.is_upcoming, true);
  assert.equal(next.price, 0);
  assert.equal(next.current_selling_price, 0);
  assert.equal(next.name, 'GPU');
  assert.equal(cartTotalPrice([{ product: next, quantity: 1 }]), 0);
});

test('a product that is no longer upcoming gets its current price', () => {
  const saved = { id: 7, price: 0, current_selling_price: 0, is_upcoming: true };
  const next = applyFreshAvailability(saved, { is_upcoming: false, price: 1200, current_selling_price: 1200 });
  assert.equal(next.is_upcoming, false);
  assert.equal(next.price, 1200);
});

test('a price change and the out-of-stock flag are picked up', () => {
  const saved = { id: 7, price: 100, current_selling_price: 100, is_out_of_stock: false };
  const next = applyFreshAvailability(saved, { is_upcoming: false, is_out_of_stock: true, current_selling_price: 80 });
  assert.equal(next.price, 80);
  assert.equal(next.is_out_of_stock, true);
});

test('an unusable fresh price keeps the saved one', () => {
  const saved = { id: 7, price: 100, current_selling_price: 100 };
  const next = applyFreshAvailability(saved, { is_upcoming: false, price: undefined, current_selling_price: undefined });
  assert.equal(next.price, 100);
});

// #749: the cart page sent the product id where the API wants the cart item id.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cartItemKey } from '../utils/cartTotals.ts';

test('the cart key is the line id, not the product id, for a backend cart line', () => {
  assert.equal(cartItemKey({ id: 127, product: { id: 3465 } }), 127);
});

test('a guest line is keyed by its product id when it has no line id', () => {
  assert.equal(cartItemKey({ productId: 55, product: { id: 55 } }), 55);
  assert.equal(cartItemKey({ product: { id: 9 } }), 9);
  assert.ok(Number.isNaN(cartItemKey(null)));
});

test('the cart page and the drawer both use the shared key for remove and quantity', () => {
  for (const file of ['pages/cart.vue', 'components/commerce/CartDrawer.vue']) {
    const src = readFileSync(resolve(process.cwd(), file), 'utf8');
    assert.match(src, /cartItemKey\(item\)/, file);
    assert.doesNotMatch(src, /removeFromCart\(Number\(item\.product\.id\)\)/, file);
    assert.doesNotMatch(src, /updateQty\(item\.product\.id/, file);
  }
});

test('a cart line shows the regular price and the campaign only while a discount applies', () => {
  const sale = getCartLinePricing({ price: 4560, originalPrice: 5700, campaign: { name: 'Eid Sale' } });
  assert.deepEqual(sale, { paid: 4560, original: 5700, campaignName: 'Eid Sale' });
  const own = getCartLinePricing({ price: 450, originalPrice: 500 });
  assert.deepEqual(own, { paid: 450, original: 500, campaignName: null });
  const plain = getCartLinePricing({ price: 500, originalPrice: null, campaign: { name: 'Old' } });
  assert.deepEqual(plain, { paid: 500, original: null, campaignName: null });
  assert.equal(getCartLinePricing(null).original, null);
});

test('a refreshed cart copy follows the live campaign and drops it when it ends', () => {
  const saved = { price: 4560, current_selling_price: 5700, campaign: { name: 'Eid Sale' } };
  const on = applyFreshAvailability(saved, {
    current_selling_price: 5700, effective_price: 4560, is_on_sale: true, campaign: { name: 'Eid Sale' }
  });
  assert.equal(on.campaign?.name, 'Eid Sale');
  const off = applyFreshAvailability(saved, { current_selling_price: 5700, is_on_sale: false, campaign: null });
  assert.equal(off.campaign, null);
  assert.equal(off.price, 5700);
});
