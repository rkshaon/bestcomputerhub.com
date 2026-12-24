// File: /tests/product-bulk-warranty.test.ts
// #676: No Warranty filter and bulk warranty change on /admin/products.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  MAX_WARRANTY_LENGTH,
  describeBulkWarrantyPreview,
  describeBulkWarrantyResult
} from '../utils/productBulkWarranty.ts';
import type { ProductBulkWarrantyResult } from '../types/product';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

function result(patch: Partial<ProductBulkWarrantyResult> = {}): ProductBulkWarrantyResult {
  return {
    warranty: '1 Year',
    dry_run: true,
    to_change: [{ id: 1, name: 'A', current_warranty: '' }, { id: 2, name: 'B', current_warranty: '6 Months' }],
    unchanged: [],
    updated: 0,
    ...patch
  };
}

test('the length limit matches the server limit of 100', () => {
  assert.equal(MAX_WARRANTY_LENGTH, 100);
});

test('preview text counts changes and already-on-target products', () => {
  assert.equal(describeBulkWarrantyPreview(result()), '2 products will be set to "1 Year".');
  assert.equal(
    describeBulkWarrantyPreview(result({ unchanged: [{ id: 5, name: 'C' }] })),
    '2 products will be set to "1 Year". 1 is already on it and will be left as they are.'
  );
});

test('preview says so when nothing would change, and names "no warranty" when clearing', () => {
  assert.equal(
    describeBulkWarrantyPreview(result({ to_change: [], unchanged: [{ id: 1, name: 'A' }] })),
    'Nothing to change: 1 selected product already has "1 Year".'
  );
  assert.equal(describeBulkWarrantyPreview(result({ warranty: '' })), '2 products will be set to no warranty.');
});

test('result text reports the updated count', () => {
  assert.equal(describeBulkWarrantyResult(result({ dry_run: false, updated: 2 })), '2 products set to "1 Year".');
  assert.equal(describeBulkWarrantyResult(result({ warranty: '', updated: 1 })), '1 product set to no warranty.');
});

test('products page: filter sends has_warranty=false and syncs ?no_warranty, bulk flow is preview then apply', () => {
  const page = read('pages/admin/products/index.vue');
  assert.match(page, /noWarrantyFilter = ref<boolean>\(route\.query\.no_warranty === 'true'\)/);
  assert.match(page, /hasWarrantyParam = computed<boolean \| undefined>\(\(\) => \(noWarrantyFilter\.value \? false : undefined\)\)/);
  assert.equal(page.match(/has_warranty: hasWarrantyParam\.value/g)?.length, 3);
  assert.match(page, /no_warranty: noWarrantyFilter\.value \? 'true' : undefined/);
  assert.match(page, /noWarrantyFilter\.value = false;/);
  assert.match(page, /bulkUpdateProductWarranty\(\s*selectedProductIds\.value, warranty, true\s*\)/);
  assert.match(page, /bulkUpdateProductWarranty\(\s*selectedProductIds\.value, bulkWarrantyTarget\.value, false\s*\)/);
  assert.equal(page.match(/@change-warranty="openBulkWarranty"/g)?.length, 2);
});

test('filter bar has the toggle; service and types carry has_warranty and the bulk call', () => {
  assert.match(read('features/admin/products/components/ProductFilterBar.vue'), /id="products-no-warranty-filter"/);
  const service = read('composables/useProductService.ts');
  assert.match(service, /qParams\.append\('has_warranty', String\(params\.has_warranty\)\)/);
  assert.ok(service.includes("'/api/v1/products/bulk-update-warranty/'"));
  assert.ok(service.includes('product_ids: productIds.map(Number), warranty, dry_run: dryRun'));
  assert.match(read('types/product.ts'), /has_warranty\?: boolean;/);
});

test('warranty dialog focuses its input, previews an empty string to clear, and returns focus', () => {
  const modal = read('features/admin/products/components/ProductBulkWarrantyModal.vue');
  assert.match(modal, /<input\s+id="bulk-warranty-input"\s+ref="inputRef"/);
  assert.match(modal, /:maxlength="MAX_WARRANTY_LENGTH"/);
  assert.match(modal, /emit\('preview', ''\)/);
  assert.match(modal, /await nextTick\(\);\s*inputRef\.value\?\.focus\(\);/);
  assert.match(modal, /target\.isConnected\) target\.focus\(\)/);
});
