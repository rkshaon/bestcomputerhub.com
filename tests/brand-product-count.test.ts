// File: /tests/brand-product-count.test.ts
// #697: product count column on /admin/brands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getBrandProductCount } from '../utils/brandProductCount.ts';

test('the API field product_count is used', () => {
  assert.equal(getBrandProductCount({ product_count: 12 }), 12);
});

test('mock-mode productCount is the fallback', () => {
  assert.equal(getBrandProductCount({ productCount: 4 }), 4);
  assert.equal(getBrandProductCount({ product_count: 0, productCount: 4 }), 0);
});

test('missing or invalid values count as zero', () => {
  assert.equal(getBrandProductCount({}), 0);
  assert.equal(getBrandProductCount(null), 0);
  assert.equal(getBrandProductCount({ product_count: null }), 0);
  assert.equal(getBrandProductCount({ product_count: Number.NaN }), 0);
  assert.equal(getBrandProductCount({ product_count: -3 }), 0);
});

test('the brands page reads the count through the helper', () => {
  const page = readFileSync(resolve(process.cwd(), 'pages/admin/brands/index.vue'), 'utf8');
  assert.match(page, /getBrandProductCount\(brand\)/);
  assert.doesNotMatch(page, /brand\.productCount \|\| 0/);
});
