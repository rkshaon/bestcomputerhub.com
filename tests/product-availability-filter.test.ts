// File: /tests/product-availability-filter.test.ts
// Admin products Availability select: options and the mapping onto the three flags.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  PRODUCT_AVAILABILITY_OPTIONS,
  availabilityFromFlags,
  flagsFromAvailability
} from '../utils/productAvailabilityFilter.ts';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const none = { isOutOfStock: false, isInStock: false, isUpcoming: false };

test('four options: All, In stock, Out of stock, Upcoming', () => {
  assert.deepEqual(PRODUCT_AVAILABILITY_OPTIONS.map(o => o.value), ['all', 'in_stock', 'out_of_stock', 'upcoming']);
  assert.deepEqual(PRODUCT_AVAILABILITY_OPTIONS.slice(1).map(o => o.label), ['In stock', 'Out of stock', 'Upcoming']);
});

test('each option turns exactly one flag on, All none', () => {
  assert.deepEqual(flagsFromAvailability('all'), none);
  assert.deepEqual(flagsFromAvailability('in_stock'), { ...none, isInStock: true });
  assert.deepEqual(flagsFromAvailability('out_of_stock'), { ...none, isOutOfStock: true });
  assert.deepEqual(flagsFromAvailability('upcoming'), { ...none, isUpcoming: true });
});

test('flags map back to the option, and combined flags resolve to one', () => {
  for (const option of PRODUCT_AVAILABILITY_OPTIONS) {
    assert.equal(availabilityFromFlags(flagsFromAvailability(option.value)), option.value);
  }
  assert.equal(availabilityFromFlags({ isOutOfStock: true, isInStock: false, isUpcoming: true }), 'out_of_stock');
  assert.equal(availabilityFromFlags({ isOutOfStock: false, isInStock: true, isUpcoming: true }), 'in_stock');
});

test('the filter bar has the select and no separate stock/upcoming toggles', () => {
  const bar = read('features/admin/products/components/ProductFilterBar.vue');
  assert.match(bar, /id="products-availability-filter"/);
  assert.doesNotMatch(bar, /products-is-(out-of-stock|in-stock|upcoming)-filter/);
});

test('the page drives the select from the existing flags, so cards, URL and requests still work', () => {
  const page = read('pages/admin/products/index.vue');
  assert.match(page, /const availabilityFilter = computed<ProductAvailabilityFilter>\(\{/);
  assert.match(page, /v-model:availability="availabilityFilter"/);
  assert.match(page, /is_in_stock: isInStockFilter\.value \? 'true' : undefined/);
  assert.match(page, /is_out_of_stock: isOutOfStockParam\.value/);
});

import { availabilityListParams } from '../utils/productAvailabilityFilter.ts';

test('storefront list params: In stock excludes upcoming, All sends nothing', () => {
  assert.deepEqual(availabilityListParams('all'), {});
  assert.deepEqual(availabilityListParams('in_stock'), { is_out_of_stock: false, is_upcoming: false });
  assert.deepEqual(availabilityListParams('out_of_stock'), { is_out_of_stock: true });
  assert.deepEqual(availabilityListParams('upcoming'), { is_upcoming: true });
});

test('the listing sidebar has an Availability radio list above Price Range', () => {
  const filters = read('components/commerce/ListingFilters.vue');
  assert.match(filters, /defineModel<ProductAvailabilityFilter>\('availability', \{ required: true \}\)/);
  assert.match(filters, /type="radio"/);
  assert.ok(filters.indexOf('>Availability</h4>') > -1);
  assert.ok(filters.indexOf('>Availability</h4>') < filters.indexOf('>Price Range</h4>'));
});

test('category and brand pages send, reset and refetch on the availability choice', () => {
  for (const file of ['pages/product-category/[...slug].vue', 'pages/brand/[slug].vue']) {
    const page = read(file);
    assert.match(page, /availability: 'all' as ProductAvailabilityFilter/, file);
    assert.match(page, /\.\.\.availabilityListParams\(filters\.availability\)/, file);
    assert.match(page, /av: filters\.availability,/, file);
    assert.match(page, /\(\) => filters\.availability,/, file);
    assert.match(page, /filters\.availability = 'all';/, file);
    assert.match(page, /v-model:availability="filters\.availability"/, file);
  }
});
