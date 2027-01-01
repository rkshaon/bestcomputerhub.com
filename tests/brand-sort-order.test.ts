// File: /tests/brand-sort-order.test.ts
// Admin brands sort selector: values, API ordering and drag-and-drop gating.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  BRAND_SORT_OPTIONS,
  DEFAULT_BRAND_SORT,
  getBrandOrderingParam,
  parseBrandSort
} from '../features/admin/brands/utils/brandDisplay.ts';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('three sort options, display order first and the default', () => {
  assert.deepEqual(BRAND_SORT_OPTIONS.map(o => o.value), ['display_order', 'name', '-product_count']);
  assert.equal(DEFAULT_BRAND_SORT, 'display_order');
});

test('an unknown or missing URL value falls back to display order', () => {
  assert.equal(parseBrandSort('name'), 'name');
  assert.equal(parseBrandSort('-product_count'), '-product_count');
  assert.equal(parseBrandSort('price'), 'display_order');
  assert.equal(parseBrandSort(undefined), 'display_order');
});

test('API ordering: none for the default, tie-broken for the others', () => {
  assert.equal(getBrandOrderingParam('display_order'), '');
  assert.equal(getBrandOrderingParam('name'), 'name,id');
  assert.equal(getBrandOrderingParam('-product_count'), '-product_count,name,id');
});

test('the service re-sorts by display order only when no ordering is requested', () => {
  assert.match(read('composables/useBrandService.ts'), /if \(!ordering\) sortByDisplayOrder\(results\)/);
});

test('drag-and-drop is gated on the Display order sort in both views', () => {
  const page = read('pages/admin/brands/index.vue');
  assert.match(page, /canReorder = computed\(\(\) => canEdit\.value && sortOrder\.value === DEFAULT_BRAND_SORT\)/);
  assert.match(page, /:reorderable="canReorder"/);
  const reorder = read('features/admin/brands/composables/useBrandReorder.ts');
  assert.match(reorder, /draggable: canReorder\.value/);
  assert.match(reorder, /!canEdit\.value \|\| !canReorder\.value/);
});
