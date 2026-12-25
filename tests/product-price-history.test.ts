// File: /tests/product-price-history.test.ts
// #715: the admin product screens read the price history from its own endpoint.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { formatPriceHistoryDate } from '../utils/productPriceHistory';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('formatPriceHistoryDate handles empty, invalid and valid values', () => {
  assert.equal(formatPriceHistoryDate(null), 'N/A');
  assert.equal(formatPriceHistoryDate(''), 'N/A');
  assert.equal(formatPriceHistoryDate('not a date'), 'not a date');
  assert.match(formatPriceHistoryDate('2026-12-26T10:30:00Z'), /2026/);
});

test('the service calls the staff price-history endpoint with paging', () => {
  const service = read('composables/useProductService.ts');
  assert.match(service, /const getProductPriceHistory = \(/);
  assert.match(service, /\/api\/v1\/products\/\$\{encodeURIComponent\(String\(idOrSlug\)\)\}\/price-history\/\?/);
  assert.match(service, /\n    getProductPriceHistory,\n/);
});

test('both admin screens use the shared panel and none reads price_histories', () => {
  const details = read('components/admin/ProductDetailsModal.vue');
  const form = read('features/admin/products/components/ProductFormModal.vue');
  assert.match(details, /<ProductPriceHistory :product-id="product\.id" :active="isOpen && !isResolving" \/>/);
  assert.match(form, /<ProductPriceHistory v-if="mode === 'edit' && product" :product-id="product\.id" :active="isOpen" \/>/);

  for (const path of [
    'components/admin/ProductDetailsModal.vue',
    'features/admin/products/components/ProductFormModal.vue',
    'pages/product/[slug].vue',
    'composables/useProductService.ts',
    'types/product.ts'
  ]) {
    assert.doesNotMatch(read(path), /price_histories/, path);
  }
});

test('the panel loads only while active, ignores stale responses and offers retry and load more', () => {
  const panel = read('components/admin/ProductPriceHistory.vue');
  assert.match(panel, /if \(active && id !== null && id !== undefined && id !== ''\)/);
  assert.match(panel, /if \(current !== requestId\) return;/);
  assert.match(panel, /Load more/);
  assert.match(panel, /Retry/);
  assert.match(panel, /No price modification history records available\./);
  assert.match(panel, /history\.changed_by \|\| 'System'/);
});
