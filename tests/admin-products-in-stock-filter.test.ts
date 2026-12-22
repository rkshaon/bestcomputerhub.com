// File: /tests/admin-products-in-stock-filter.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = readFileSync(resolve(process.cwd(), 'pages/admin/products/index.vue'), 'utf8');

test('In Stock filter sends is_upcoming=false alongside is_out_of_stock=false', () => {
  const upcomingParam = source.match(/const isUpcomingParam = computed<boolean \| undefined>\(\(\) => \{[\s\S]*?\n\}\);/);
  assert.ok(upcomingParam, 'isUpcomingParam computed present');
  assert.match(upcomingParam![0], /if \(isUpcomingFilter\.value\) return true;/);
  assert.match(upcomingParam![0], /if \(isInStockFilter\.value\) return false;/);
  const outOfStockParam = source.match(/const isOutOfStockParam = computed<boolean \| undefined>\(\(\) => \{[\s\S]*?\n\}\);/);
  assert.match(outOfStockParam![0], /if \(isInStockFilter\.value\) return false;/);
});

test('every product request passes both computed params', () => {
  assert.equal((source.match(/is_upcoming: isUpcomingParam\.value/g) || []).length >= 3, true);
  assert.equal((source.match(/is_out_of_stock: isOutOfStockParam\.value/g) || []).length >= 3, true);
});

test('a row marked upcoming leaves the In Stock list', () => {
  assert.match(source, /isInStockFilter\.value && \(flags\.is_out_of_stock \|\| flags\.is_upcoming\)/);
});
