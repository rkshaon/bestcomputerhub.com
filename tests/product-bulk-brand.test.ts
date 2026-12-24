// File: /tests/product-bulk-brand.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  MAX_BULK_BRAND_PRODUCTS,
  canSelectMoreForBulkBrand,
  describeBulkBrandPreview,
  describeBulkBrandResult
} from '../utils/productBulkBrand.ts';
import type { ProductBulkBrandResult } from '../types/product';

function result(patch: Partial<ProductBulkBrandResult> = {}): ProductBulkBrandResult {
  return {
    brand: { id: 3, name: 'HP' },
    dry_run: true,
    to_change: [{ id: 1, name: 'A', current_brand: null }, { id: 2, name: 'B', current_brand: { id: 9, name: 'Dell' } }],
    unchanged: [],
    updated: 0,
    ...patch
  };
}

test('the selection limit matches the server limit of 100', () => {
  assert.equal(MAX_BULK_BRAND_PRODUCTS, 100);
  assert.equal(canSelectMoreForBulkBrand(99), true);
  assert.equal(canSelectMoreForBulkBrand(100), false);
});

test('preview text counts changes and already-on-target products', () => {
  assert.equal(describeBulkBrandPreview(result()), '2 products will be set to "HP".');
  assert.equal(
    describeBulkBrandPreview(result({ unchanged: [{ id: 5, name: 'C' }] })),
    '2 products will be set to "HP". 1 is already on it and will be left as they are.'
  );
  assert.equal(
    describeBulkBrandPreview(result({ to_change: [{ id: 1, name: 'A', current_brand: null }] })),
    '1 product will be set to "HP".'
  );
});

test('preview says so when nothing would change, and names "no brand" when clearing', () => {
  assert.equal(
    describeBulkBrandPreview(result({ to_change: [], unchanged: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }] })),
    'Nothing to change: 2 selected products already have "HP".'
  );
  assert.equal(describeBulkBrandPreview(result({ brand: null })), '2 products will be set to no brand.');
});

test('result text reports the updated count', () => {
  assert.equal(describeBulkBrandResult(result({ dry_run: false, updated: 2 })), '2 products set to "HP".');
  assert.equal(describeBulkBrandResult(result({ brand: null, updated: 1 })), '1 product set to no brand.');
});

test('products page wires selection, preview-then-apply and the select column only for editors', () => {
  const page = readFileSync(resolve(process.cwd(), 'pages/admin/products/index.vue'), 'utf8');
  assert.ok(page.includes('<ProductBulkBrandBar'));
  assert.ok(page.includes('<ProductBulkBrandModal'));
  assert.match(page, /bulkUpdateProductBrand\(\s*selectedProductIds\.value, bulkBrandTargetId\.value, true\s*\)/);
  assert.match(page, /bulkUpdateProductBrand\(\s*selectedProductIds\.value, bulkBrandTargetId\.value, false\s*\)/);
  assert.match(page, /canEditProduct\.value\s*\?\s*\[\{ key: 'select'/);
  assert.match(page, /watch\(viewMode, async \(newMode\) => \{\s*clearProductSelection\(\);/);
});

test('service posts to the bulk endpoint with product_ids, brand and dry_run', () => {
  const service = readFileSync(resolve(process.cwd(), 'composables/useProductService.ts'), 'utf8');
  assert.ok(service.includes("'/api/v1/products/bulk-update-brand/'"));
  assert.ok(service.includes('product_ids: productIds.map(Number), brand: brandId, dry_run: dryRun'));
});

test('Change brand dialog moves focus in when it opens and back to the opener when it closes (#670)', () => {
  const modal = readFileSync(resolve(process.cwd(), 'features/admin/products/components/ProductBulkBrandModal.vue'), 'utf8');
  assert.match(modal, /<input\s+ref="searchInputRef"/);
  assert.match(modal, /<button\s+ref="applyButtonRef"/);
  assert.match(modal, /<button\s+ref="backButtonRef"/);
  // opening: remember the opener, wait a tick for the dialog to render, focus the search box
  assert.match(modal, /opener = [^;]*document\.activeElement[^;]*;[\s\S]*?await nextTick\(\);\s*searchInputRef\.value\?\.focus\(\);/);
  // closing: return focus to the opener if it is still on the page
  assert.match(modal, /target\.isConnected\) target\.focus\(\)/);
  // preview step focuses Apply (or Back when nothing would change); going back refocuses the search box
  assert.match(modal, /nothingToChange\.value \? backButtonRef\.value : applyButtonRef\.value\)\?\.focus\(\)/);
});
