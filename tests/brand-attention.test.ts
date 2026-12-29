// File: /tests/brand-attention.test.ts
// Dashboard "Needs attention" item for brands with no products.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildBrandAttentionItems } from '../utils/brandOverview.ts';

test('brands with no products become one item that opens the filtered brands page', () => {
  const items = buildBrandAttentionItems({ total: 10, active: 9, inactive: 1, with_products: 6, without_products: 4 });
  assert.equal(items.length, 1);
  assert.equal(items[0]?.count, 4);
  assert.equal(items[0]?.to, '/admin/brands?no_product=true');
});

test('a zero, missing or absent summary adds no item', () => {
  assert.deepEqual(buildBrandAttentionItems({ total: 3, active: 3, inactive: 0, with_products: 3, without_products: 0 }), []);
  assert.deepEqual(buildBrandAttentionItems({ total: 3, active: 3, inactive: 0 }), []);
  assert.deepEqual(buildBrandAttentionItems(null), []);
  assert.deepEqual(buildBrandAttentionItems(undefined), []);
});

test('the dashboard asks for the brand source only with view_brand, next to the product source', () => {
  const page = readFileSync(resolve(process.cwd(), 'pages/admin/index.vue'), 'utf8');
  assert.match(page, /canViewBrandAttention = computed\(\(\) => hasPermission\('product_api\.view_brand'\)\)/);
  assert.match(page, /canViewBrands: canViewBrandAttention/);
});
