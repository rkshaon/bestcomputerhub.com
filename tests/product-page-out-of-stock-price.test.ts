// File: /tests/product-page-out-of-stock-price.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getProductAvailability, OUT_OF_STOCK_PRICE_LABEL } from '../utils/productAvailability';

test('out-of-stock price hiding is now a global rule, like upcoming (revisited from issue #536)', () => {
  assert.equal(OUT_OF_STOCK_PRICE_LABEL, 'Price unavailable');

  // Every catalog/browsing surface (cards, offers, search, related products,
  // the product details page) shares this helper, so hiding the price here
  // hides it everywhere those surfaces render it. Cart, Cart Drawer and a
  // System Builder step's already-selected product do not read priceVisible
  // from this helper and are deliberately unaffected (see the helper's
  // module doc comment).
  const outOfStock = getProductAvailability({ is_upcoming: false, is_out_of_stock: true });
  assert.equal(outOfStock.badge, 'Out of Stock');
  assert.equal(outOfStock.priceVisible, false, 'Every catalog surface must hide an out-of-stock price');
  assert.equal(outOfStock.priceLabel, OUT_OF_STOCK_PRICE_LABEL);
});

test('product details page sources its price placeholder from the shared helper', () => {
  const pageSource = readFileSync(resolve('pages/product/[slug].vue'), 'utf8');

  // The page no longer duplicates the upcoming/out-of-stock precedence
  // itself; it just reads availability.priceLabel from getProductAvailability.
  assert.match(pageSource, /const pricePlaceholderLabel = computed\(\(\) => availability\.value\?\.priceLabel \?\? null\);/);

  // Main price block (selling price, strikethrough original and the SAVE %
  // chip, and the inline staff price edit) renders only when no placeholder
  // applies; the placeholder replaces it otherwise.
  assert.match(pageSource, /<div v-if="pricePlaceholderLabel" class="flex flex-wrap items-baseline gap-2 sm:gap-4">/);
  assert.match(pageSource, /<div v-else class="relative group\/edit flex flex-wrap items-baseline gap-2 sm:gap-4">/);

  // The storefront no longer shows a price history (#715): the product details
  // API does not return it any more.
  assert.doesNotMatch(pageSource, /price_histories/);
  assert.doesNotMatch(pageSource, /Price History/);

  // Promotional-pricing badge implies displayed prices: hidden too.
  assert.match(pageSource, /v-if="!pricePlaceholderLabel && \(product\.onSale/);

  // The sticky buy bar receives the same placeholder rule.
  assert.match(pageSource, /:price-placeholder="pricePlaceholderLabel"/);
});

test('ProductStickyBuyBar shows the page-provided placeholder instead of the price', () => {
  const barSource = readFileSync(resolve('components/product/ProductStickyBuyBar.vue'), 'utf8');

  assert.match(barSource, /pricePlaceholder\?: string \| null;/);
  assert.match(barSource, /<p v-if="!pricePlaceholder"[^>]*>\{\{ formatCurrency\(price\) \}\}<\/p>/);
  assert.match(barSource, /<p v-else[^>]*>\{\{ pricePlaceholder \}\}<\/p>/);
});
