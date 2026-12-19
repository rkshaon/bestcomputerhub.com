// File: /tests/product-page-out-of-stock-price.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getProductAvailability, OUT_OF_STOCK_PRICE_LABEL } from '../utils/productAvailability';

test('out-of-stock price hiding is a product-page rule only; the shared helper keeps prices visible', () => {
  assert.equal(OUT_OF_STOCK_PRICE_LABEL, 'Price unavailable');

  // Other surfaces (cards, offers, search) must keep rendering out-of-stock
  // prices — only the product details page hides them (issue #536), so the
  // shared helper must NOT change its price-visible rule.
  const outOfStock = getProductAvailability({ is_upcoming: false, is_out_of_stock: true });
  assert.equal(outOfStock.badge, 'Out of Stock');
  assert.equal(outOfStock.priceVisible, true, 'Only the product page hides out-of-stock prices');
});

test('product details page replaces every product price with a placeholder when out of stock', () => {
  const pageSource = readFileSync(resolve('pages/product/[slug].vue'), 'utf8');

  // The page-level rule: upcoming keeps its own placeholder and wins;
  // out of stock gets "Price unavailable"; null means the price shows.
  assert.match(pageSource, /const pricePlaceholderLabel = computed\(\(\) => \{/);
  assert.match(pageSource, /if \(product\.value\.is_upcoming\) return UPCOMING_PRICE_LABEL;/);
  assert.match(pageSource, /if \(product\.value\.is_out_of_stock\) return OUT_OF_STOCK_PRICE_LABEL;/);

  // Main price block (selling price, strikethrough original and the SAVE %
  // chip, and the inline staff price edit) renders only when no placeholder
  // applies; the placeholder replaces it otherwise.
  assert.match(pageSource, /<div v-if="pricePlaceholderLabel" class="flex flex-wrap items-baseline gap-2 sm:gap-4">/);
  assert.match(pageSource, /<div v-else class="relative group\/edit flex flex-wrap items-baseline gap-2 sm:gap-4">/);

  // Price-history timeline lists prices: hidden with the block.
  assert.match(pageSource, /v-if="!pricePlaceholderLabel && product\.price_histories/);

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
