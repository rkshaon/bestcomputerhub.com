// File: /tests/product-page-availability-inline-edit.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

test('product page exposes the availability menu only to authorized editors (Zero Exposure)', () => {
  const source = readFileSync(resolve('pages/product/[slug].vue'), 'utf8');

  assert.match(source, /import ProductAvailabilityMenu, \{\s*type ProductAvailabilityFlags\s*\} from '@\/features\/admin\/products\/components\/ProductAvailabilityMenu\.vue';/);

  // Editors get the status menu; everyone else the unchanged static chip.
  assert.match(source, /<ProductAvailabilityMenu\s+v-if="canEditProductFromStorefront"\s+:product="product"\s+:toggling="isAvailabilitySaving"\s+@change="changeAvailability"\s*\/>/);
  assert.match(source, /<div v-else class="inline-flex items-center gap-1\.5 px-2 py-0\.5 bg-card rounded-md border border-border text-xs">/);

  // Triple gate: authenticated + Owner/Staff + product_api.change_product.
  assert.match(source, /const canEditProductFromStorefront = computed\(\(\) => \{/);
  assert.match(source, /if \(!authStore\.isLoggedIn \|\| !authStore\.user\) return false;/);
  assert.match(source, /hasPermission\('product_api\.change_product'\) \|\| canEditInModule\('\/admin\/products'\)/);
});

test('product page availability handler follows the inline-editing contract', () => {
  const source = readFileSync(resolve('pages/product/[slug].vue'), 'utf8');

  // Permission guard and submission lock; no-op selections return early.
  assert.match(source, /const changeAvailability = async \(flags: ProductAvailabilityFlags\) => \{/);
  assert.match(source, /if \(!canEditProductFromStorefront\.value \|\| isAvailabilitySaving\.value\) return;/);
  assert.match(source, /targetProduct\.is_out_of_stock === flags\.is_out_of_stock\s*&& targetProduct\.is_upcoming === flags\.is_upcoming/);

  // Strict minimal PATCH with only the availability flags.
  assert.match(source, /const updated = await productService\.updateProduct\(String\(targetIdentifier\), flags\);/);

  // Response applied back so chip, price placeholder and buy button update live.
  assert.match(source, /product\.value\.is_out_of_stock = updated\.is_out_of_stock;/);
  assert.match(source, /product\.value\.is_upcoming = updated\.is_upcoming;/);

  // A flag change that hides the price block cancels an in-progress price edit.
  assert.match(source, /if \(editingField\.value === 'price'\) \{\s*editingField\.value = null;/);

  // Centralized error handling (no silent failures) and the shared success toast.
  assert.match(source, /handleApiError\(err, 'Failed to update product\.'\);/);
  assert.match(source, /toastSuccess\('Product updated successfully\.'\);/);
});

test('product page holds its product in a deep ref so inline edits reflect live', () => {
  const source = readFileSync(resolve('pages/product/[slug].vue'), 'utf8');

  // Nuxt's useAsyncData returns a shallowRef unless `deep: true`. The page
  // mutates `product.value` in place for inline edits, and the dependent
  // computed caches (price placeholder, buy-button state, sticky bar,
  // JSON-LD) only invalidate on a deep ref — with the shallow default the
  // value changed but the rest of the UI never reflected.
  const productFetch = source.match(
    /useAsyncData\(\s*`product-detail-\$\{slug\.value\}`[\s\S]*?\n\);/
  );
  assert.ok(productFetch, 'the product useAsyncData call should exist');
  assert.match(
    productFetch[0],
    /deep: true/,
    'the product useAsyncData must opt into deep reactivity'
  );
});
