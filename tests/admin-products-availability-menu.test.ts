// File: /tests/admin-products-availability-menu.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

test('ProductAvailabilityMenu is a three-status setter with exact flag combinations', () => {
  const source = readFileSync(
    resolve('features/admin/products/components/ProductAvailabilityMenu.vue'),
    'utf8'
  );

  // Exactly one state at a time: each status maps to one flag combination.
  assert.match(source, /\{ label: 'In Stock', flags: \{ is_out_of_stock: false, is_upcoming: false \} \}/);
  assert.match(source, /\{ label: 'Out of Stock', flags: \{ is_out_of_stock: true, is_upcoming: false \} \}/);
  assert.match(source, /\{ label: 'Coming Soon', flags: \{ is_upcoming: true, is_out_of_stock: false \} \}/);

  // Emits the flags to PATCH and never emits a no-op for the current status.
  assert.match(source, /\(e: 'change', flags: ProductAvailabilityFlags\): void;/);
  assert.match(source, /if \(isCurrent\(flags\)\) return;/);
  assert.match(source, /emit\('change', flags\);/);

  // Accessible menu semantics and a per-row busy state.
  assert.match(source, /aria-haspopup="menu"/);
  assert.match(source, /:aria-expanded="open"/);
  assert.match(source, /role="menuitemradio"/);
  assert.match(source, /toggling\?: boolean;/);
  assert.match(source, /:disabled="toggling"/);
});

test('products page gates the availability menu on product edit permission', () => {
  const source = readFileSync(resolve('pages/admin/products/index.vue'), 'utf8');

  // Editors get the menu; everyone else the read-only badge.
  assert.match(source, /<ProductAvailabilityMenu\s+v-if="canEditProduct"/);
  assert.match(source, /<ProductStockCell v-else :product="product" \/>/);

  // The handler refuses without the permission even if called.
  assert.match(source, /const changeAvailability = async \(\s*product: Product,\s*flags: ProductAvailabilityFlags\s*\) => \{/);
  assert.match(source, /if \(!canEditProduct\.value\) return;/);
});

test('products page availability handler PATCHes only the availability flags with optimistic update', () => {
  const source = readFileSync(resolve('pages/admin/products/index.vue'), 'utf8');

  // Minimal PATCH: only the two availability fields.
  assert.match(source, /await productService\.updateProduct\(product\.id, flags\);/);

  // Optimistic flip before the request, rollback on failure.
  assert.match(source, /product\.is_out_of_stock = flags\.is_out_of_stock;\s*product\.is_upcoming = flags\.is_upcoming;/);
  assert.match(source, /product\.is_out_of_stock = previous\.is_out_of_stock;\s*product\.is_upcoming = previous\.is_upcoming;/);
  assert.match(source, /handleApiError\(err, 'Failed to update product availability\.'\);/);

  // A row that stops matching the Upcoming, Out of Stock or In Stock filter
  // leaves the list: each filter has its own condition, and any one of them
  // triggers a refetch.
  assert.match(source, /isUpcomingFilter\.value && !flags\.is_upcoming/);
  assert.match(source, /isOutOfStockFilter\.value && !flags\.is_out_of_stock/);
  assert.match(source, /isInStockFilter\.value && flags\.is_out_of_stock/);
  assert.match(source, /isInStockFilter\.value && flags\.is_out_of_stock\)\s*\) \{\s*await fetchProductsPage\(\);/);

  // Per-row busy state drives the menu trigger.
  assert.match(source, /:toggling="togglingAvailabilityId === product\.id"/);
});
