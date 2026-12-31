// File: /tests/listing-components.test.ts
// #763: the category page uses the shared listing filters and toolbar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRODUCT_SORT_OPTIONS, DEFAULT_PRODUCT_SORT } from '../utils/productSort.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const filters = read('../components/commerce/ListingFilters.vue');
const toolbar = read('../components/commerce/ListingToolbar.vue');
const search = read('../components/commerce/ListingSearch.vue');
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
  for (const prop of ['minPriceLimit', 'maxPriceLimit', 'priceSliderDisabled', 'activeFilterCount', 'panelId']) {
    assert.match(filters, new RegExp(`\\b${prop}\\??:`));
  }
  // v-model props go through defineModel so the native inputs keep Vue's IME-safe v-model.
  assert.match(filters, /defineModel<number \| string>\('maxPrice'/);
  // The search box moved above the products (ListingSearch); the sidebar no longer has one.
  assert.doesNotMatch(filters, /searchQuery|searchTitle|searchPlaceholder|<Search\b/);
  assert.match(filters, /v-model="maxPrice"/);
  assert.doesNotMatch(filters, /@input=/);
  assert.match(filters, /reset: \[\]/);
  assert.match(filters, /<slot name="extra"/);
  assert.match(filters, /<slot name="attributes"/);
  assert.match(filters, /'listing-filter-panel'/);
});

test('ListingFilters header is a "Filters" label beside Reset All; the slider is titled Price Range', () => {
  assert.doesNotMatch(filters, /Advanced Filters/);
  assert.match(filters, /<h3[^>]*>Filters<\/h3>/);
  assert.ok(filters.indexOf('>Filters</h3>') < filters.indexOf('Reset All'));
  assert.match(filters, />Price Range<\/h4>/);
  assert.doesNotMatch(filters, /Price Threshold/);
  assert.match(filters, /'Hide' : 'Show' \}\}<span/);
});

test('ListingSearch is a full-width v-model search input (placed by its container)', () => {
  assert.match(search, /defineModel<string>\(\{ required: true \}\)/);
  assert.match(search, /v-model="searchQuery"/);
  assert.doesNotMatch(search, /mx-auto|max-w-/);
  assert.match(search, /:aria-label="props\.label"/);
  assert.doesNotMatch(search, /@input=/);
});

test('ListingToolbar exposes the contract props, emits and the view toggle', () => {
  for (const prop of ['sortOptions', 'pageSizeOptions', 'showViewToggle']) {
    assert.match(toolbar, new RegExp(`\\b${prop}\\??:`));
  }
  // No title heading: the category/brand name is not repeated above the products.
  assert.doesNotMatch(toolbar, /<h2|props\.title/);
  assert.match(toolbar, /defineModel<number>\('pageSize'/);
  assert.match(toolbar, /defineModel<string>\('sort'/);
  assert.match(toolbar, /defineModel<'grid' \| 'list'>\('viewMode'/);
  assert.match(toolbar, /v-model="pageSize"/);
  assert.match(toolbar, /v-model="sort"/);
  assert.match(toolbar, /\[16, 24, 48, 96\]/);
  assert.match(toolbar, /<slot name="search" \/>/);
  assert.match(toolbar, /\$slots\.search/);
  // The search takes the remaining width (no fixed cap) with a minimum.
  assert.match(toolbar, /sm:flex-1 sm:min-w-\[16rem\]/);
  assert.doesNotMatch(toolbar, /sm:max-w-/);
  assert.match(toolbar, /aria-label="Grid view"/);
  assert.match(toolbar, /aria-label="List view"/);
});

test('the category page uses both shared components and the shared sort list', () => {
  assert.match(page, /<CommerceListingFilters/);
  assert.match(page, /<CommerceListingToolbar/);
  assert.match(page, /<CommerceListingSearch v-model="searchQuery"/);
  assert.ok(page.indexOf('<CommerceListingSearch') > page.indexOf('</CommerceListingFilters>'));
  // The search sits in the toolbar's left `search` slot, in the same row as the controls.
  assert.ok(page.indexOf('<CommerceListingSearch') > page.indexOf('<CommerceListingToolbar'));
  assert.match(page, /<template #search>\s*<CommerceListingSearch/);
  assert.match(page, /#extra/);
  assert.match(page, /#attributes/);
  assert.match(page, /PRODUCT_SORT_OPTIONS/);
  assert.doesNotMatch(page, /<aside/);
  assert.doesNotMatch(page, /value="name_desc"/);
});
