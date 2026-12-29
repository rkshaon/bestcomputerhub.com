// File: /tests/product-discount-price.test.ts
// #745: discount prices on the storefront (price helpers, cart totals, order lines).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  formatDiscountEndsIn,
  getEffectivePrice,
  getProductPriceInfo
} from '../utils/productPrice.ts';
import { applyFreshAvailability, cartTotalPrice, type CartProductLike } from '../utils/cartTotals.ts';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

const onSale = {
  current_selling_price: '1000.00',
  effective_price: '850.00',
  discount_percent: 15,
  discount_ends_at: '2026-12-31T10:00:00Z',
  is_on_sale: true
};

test('the effective price is what the customer pays; the regular price is kept for the strike-through', () => {
  const info = getProductPriceInfo(onSale);
  assert.equal(info.price, 850);
  assert.equal(info.originalPrice, 1000);
  assert.equal(info.isOnSale, true);
  assert.equal(info.discountPercent, 15);
  assert.equal(info.endsAt, '2026-12-31T10:00:00Z');
});

test('a product with no discount shows its regular price only', () => {
  const info = getProductPriceInfo({ current_selling_price: '1000.00', effective_price: '1000.00', is_on_sale: false, discount_percent: null });
  assert.equal(info.price, 1000);
  assert.equal(info.originalPrice, null);
  assert.equal(info.isOnSale, false);
  assert.equal(info.discountPercent, null);
  assert.equal(info.endsAt, null);
});

test('an older API answer without the discount fields still works', () => {
  assert.equal(getEffectivePrice({ current_selling_price: 700 }), 700);
  assert.equal(getEffectivePrice({ price: 300 }), 300);
  assert.equal(getEffectivePrice(null), 0);
  assert.equal(getProductPriceInfo({ current_selling_price: 700 }).isOnSale, false);
});

test('the percent falls back to a rounded-down figure when the API leaves it out', () => {
  const info = getProductPriceInfo({ current_selling_price: 999, effective_price: 924.08, is_on_sale: true });
  assert.equal(info.discountPercent, 7);
});

test('"Ends in" text is coarse and disappears once the time has passed', () => {
  const now = new Date('2026-12-27T10:00:00Z');
  assert.equal(formatDiscountEndsIn(null, now), null);
  assert.equal(formatDiscountEndsIn('2026-12-27T09:00:00Z', now), null);
  assert.equal(formatDiscountEndsIn('2026-12-27T10:30:00Z', now), 'Ends in 30 minutes');
  assert.equal(formatDiscountEndsIn('2026-12-27T11:00:00Z', now), 'Ends in 1 hour');
  assert.equal(formatDiscountEndsIn('2026-12-27T15:00:00Z', now), 'Ends in 5 hours');
  assert.equal(formatDiscountEndsIn('2026-12-28T12:00:00Z', now), 'Ends in 1 day');
  assert.equal(formatDiscountEndsIn('2026-12-31T10:00:00Z', now), 'Ends in 4 days');
});

test('cart totals use the effective price, not the regular price', () => {
  const lines = [
    { product: { price: 850, current_selling_price: 1000, effective_price: 850, is_on_sale: true }, quantity: 2 },
    { product: { price: 100, current_selling_price: 100 }, quantity: 1 }
  ];
  assert.equal(cartTotalPrice(lines), 1800);
});

test('a guest cart copy takes the discount from the fresh answer, and drops it when it ended', () => {
  const saved = { price: 850, current_selling_price: 1000, effective_price: 850, originalPrice: 1000, is_on_sale: true };
  const ended = applyFreshAvailability(saved, { current_selling_price: 1000, effective_price: 1000, is_on_sale: false });
  assert.equal(ended.price, 1000);
  assert.equal(ended.is_on_sale, false);
  assert.equal(ended.originalPrice, null);
  const unsaved: CartProductLike = { price: 1000, current_selling_price: 1000 };
  const started = applyFreshAvailability(unsaved, onSaleProduct());
  assert.equal(started.price, 850);
  assert.equal(started.originalPrice, 1000);
  assert.equal(started.discount_percent, 15);
});

function onSaleProduct() {
  return { price: 850, current_selling_price: 1000, effective_price: 850, discount_percent: 15, discount_ends_at: null, is_on_sale: true };
}

test('the product mapper, cart mapper and storefront pages read the effective price', () => {
  const service = read('composables/useProductService.ts');
  assert.match(service, /getProductPriceInfo\(p\)/);
  assert.match(service, /price: priceInfo\.isOnSale \? priceInfo\.price : priceVal/);
  assert.match(service, /current_selling_price: priceVal/);
  assert.match(read('composables/useCartService.ts'), /getProductPriceInfo\(p\)/);
  assert.match(read('utils/productJsonLd.ts'), /getEffectivePrice\(product\)/);
  assert.match(read('utils/analytics.ts'), /getEffectivePrice\(product\)/);
  const page = read('pages/product/[slug].vue');
  assert.match(page, /formatCurrency\(product\.price\)/);
  assert.match(page, /discountEndsIn/);
  assert.match(page, /:price="Number\(product\.price\)"/);
});

test('cards show the percentage badge only while the price is visible', () => {
  for (const file of ['components/commerce/ProductCard.vue', 'components/commerce/RelatedProductCard.vue']) {
    assert.match(read(file), /product\.onSale && availability\.priceVisible/);
    assert.match(read(file), /product\.discount_percent/);
  }
});

test('System Builder prices use the effective price', () => {
  for (const file of [
    'components/commerce/builder/SystemBuilderWizard.vue',
    'components/commerce/builder/SystemBuilderStepProductCard.vue',
    'components/commerce/builder/SystemBuilderStepPanel.vue'
  ]) {
    assert.match(read(file), /getEffectivePrice\(/);
  }
});

test('an order line shows the original price and saving only when the backend sends one', () => {
  const order = read('utils/order.ts');
  assert.match(order, /item\.original_unit_price/);
  assert.match(order, /originalPrice > unitPrice \? \{ originalPrice \} : \{\}/);
  const view = read('components/commerce/OrderDetailView.vue');
  assert.match(view, /v-if="item\.originalPrice"/);
  assert.match(view, /You saved/);
});
