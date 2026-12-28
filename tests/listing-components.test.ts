// File: /tests/listing-components.test.ts
// #763: the category page uses the shared listing filters and toolbar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRODUCT_SORT_OPTIONS, DEFAULT_PRODUCT_SORT } from '../utils/productSort.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const filters = read('../components/commerce/ListingFilters.vue');
const toolbar = read('../components/commerce/ListingToolbar.vue');
const page = read('../pages/product-category/[...slug].vue');

test('the sort constant has the seven category options and the default', () => {
  assert.deepEqual(
    PRODUCT_SORT_OPTIONS.map((o) => o.value),
    ['price_low', 'price_high', 'popularity', 'rating', 'latest', 'name_asc', 'name_desc']
  );
  assert.equal(DEFAULT_PRODUCT_SORT, 'price_high');
  assert.equal(PRODUCT_SORT_OPTIONS.find((o) => o.value === 'name_desc')?.label, 'Name: Z to A');
});

test('ListingFilters exposes the contract props, emits and slots', () => {
  for (const prop of ['searchTitle', 'searchPlaceholder', 'searchQuery', 'maxPrice', 'minPriceLimit', 'maxPriceLimit', 'priceSliderDisabled', 'activeFilterCount', 'panelId']) {
    assert.match(filters, new RegExp(`\\b${prop}\\??:`));
  }
  for (const evt of ['update:searchQuery', 'update:maxPrice', 'reset']) {
    assert.ok(filters.includes(`'${evt}'`) || filters.includes(`${evt}:`), evt);
  }
  assert.match(filters, /<slot name="extra"/);
  assert.match(filters, /<slot name="attributes"/);
  assert.match(filters, /'Search collection\.\.\.'/);
  assert.match(filters, /'listing-filter-panel'/);
});

test('ListingToolbar exposes the contract props, emits and the view toggle', () => {
  for (const prop of ['title', 'pageSize', 'sort', 'sortOptions', 'pageSizeOptions', 'showViewToggle', 'viewMode']) {
    assert.match(toolbar, new RegExp(`\\b${prop}\\??:`));
  }
  for (const evt of ['update:pageSize', 'update:sort', 'update:viewMode']) {
    assert.ok(toolbar.includes(`'${evt}'`), evt);
  }
  assert.match(toolbar, /\[16, 24, 48, 96\]/);
  assert.match(toolbar, /aria-label="Grid view"/);
  assert.match(toolbar, /aria-label="List view"/);
});

test('the category page uses both shared components and the shared sort list', () => {
  assert.match(page, /<CommerceListingFilters/);
  assert.match(page, /<CommerceListingToolbar/);
  assert.match(page, /#extra/);
  assert.match(page, /#attributes/);
  assert.match(page, /PRODUCT_SORT_OPTIONS/);
  assert.doesNotMatch(page, /<aside/);
  assert.doesNotMatch(page, /value="name_desc"/);
});
