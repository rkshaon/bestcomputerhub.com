// File: /tests/brand-listing-page.test.ts
// #764: /brand/{slug}/ matches /product-category/{slug}/ (shared filters + toolbar, real price range, brand-scoped categories and facets).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseListingOrdering, parseListingPage } from '../utils/listingQuery.ts';
import { flattenCategoryTree, categoryIndentClass } from '../utils/categoryTree.ts';
import { DEFAULT_PRODUCT_SORT, PRODUCT_SORT_OPTIONS } from '../utils/productSort.ts';

const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');
const page = read('pages/brand/[slug].vue');
const service = read('composables/useBrandService.ts');

test('the brand page uses the shared filters and toolbar', () => {
  assert.match(page, /components\/commerce\/ListingFilters\.vue/);
  assert.match(page, /components\/commerce\/ListingToolbar\.vue/);
  assert.match(page, /<CommerceListingFilters/);
  assert.match(page, /<CommerceListingToolbar/);
  assert.match(page, /show-view-toggle/);
  assert.match(page, /<template #search>\s*<CommerceListingSearch v-model="searchQuery"/);
  assert.doesNotMatch(page, /search-title=/);
  assert.match(page, /PRODUCT_SORT_OPTIONS/);
});

test('default sort and page size match the category page', () => {
  assert.equal(DEFAULT_PRODUCT_SORT, 'price_high');
  assert.match(page, /pageSize = ref\(16\)/);
  assert.doesNotMatch(page, /pageSize = ref\(12\)/);
  assert.match(page, /sort: parseListingOrdering\(route\.query\)/);
});

test('the old sort values, hardcoded price cap and workspace box are gone', () => {
  assert.doesNotMatch(page, /price-low-high|price-high-low|'newest'|"newest"/);
  assert.doesNotMatch(page, /10000/);
  assert.doesNotMatch(page, /Strictly Scoped|Brand Workspace|Strategic Categories/);
  assert.doesNotMatch(page, /getCategoriesList|page_size: 200/);
});

test('the sidebar is brand scoped', () => {
  assert.match(page, /brandService\.getBrandPriceRange\(/);
  assert.match(page, /brandService\.getCategoriesByBrand\(/);
  assert.match(page, /No category filters for this brand\./);
  assert.match(page, /getAttributeFacets\(\{\s*brands: brandId/);
  assert.match(page, /<CommerceCategoryAttributeFilters/);
  assert.match(page, /No priced items|price-slider-disabled/);
});

test('the product grid uses the category page classes', () => {
  assert.match(page, /grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4/);
  assert.match(page, /gap-3 sm:gap-6/);
  assert.match(page, /:show-description="true"/);
  assert.doesNotMatch(page, /grid-cols-1 sm:grid-cols-2/);
});

test('URL state, error state and staff editing are kept', () => {
  assert.match(page, /mergeAttributeSelectionsIntoQuery/);
  assert.match(page, /ordering: filters\.sort/);
  assert.match(page, /parseListingPage\(route\.query\)/);
  assert.match(page, /parseAttributeSelections\(route\.query\)/);
  assert.match(page, /Try Again/);
  assert.match(page, /canEditBrandFromStorefront/);
  assert.match(page, /All Products/);
});

test('the detailed guide sits inside the product column', () => {
  const guide = page.indexOf('Detailed Guide to');
  const column = page.indexOf('<!-- Product Grid Area -->');
  const sidebarEnd = page.indexOf('</CommerceListingFilters>');
  assert.ok(column > sidebarEnd && guide > column);
  // The product column closes after the guide, not before it.
  const emptyState = page.indexOf('<!-- Empty State -->');
  assert.ok(guide > emptyState);
});

test('the brand service builds trailing-slash URLs for the new endpoints', () => {
  assert.match(service, /`\/api\/v1\/brands\/\$\{idOrSlug\}\/price-range\/`/);
  assert.match(service, /`\/api\/v1\/brands\/\$\{idOrSlug\}\/categories\/`/);
  assert.match(service, /getBrandPriceRange,\s*getCategoriesByBrand/);
});

test('listing query helpers read ordering and page', () => {
  assert.equal(parseListingOrdering({}), DEFAULT_PRODUCT_SORT);
  assert.equal(parseListingOrdering({ ordering: 'price_low' }), 'price_low');
  assert.equal(parseListingOrdering({ sort: 'name_desc' }), 'name_desc');
  assert.equal(parseListingOrdering({ ordering: 'price-low-high' }), DEFAULT_PRODUCT_SORT);
  assert.equal(parseListingOrdering({ ordering: ['rating', 'latest'] }), 'rating');
  for (const option of PRODUCT_SORT_OPTIONS) {
    assert.equal(parseListingOrdering({ ordering: option.value }), option.value);
  }
  assert.equal(parseListingPage({}), 1);
  assert.equal(parseListingPage({ page: '3' }), 3);
  assert.equal(parseListingPage({ page: '0' }), 1);
  assert.equal(parseListingPage({ page: '-2' }), 1);
  assert.equal(parseListingPage({ page: 'abc' }), 1);
});

test('brand categories are ordered as a tree', () => {
  const list = [
    { id: 9, name: 'Gaming Laptops', slug: 'gaming-laptops', parent: 3 },
    { id: 3, name: 'Laptops', slug: 'laptops', parent: null },
    { id: 5, name: 'Monitors', slug: 'monitors', parent: null },
    { id: 12, name: 'Orphan', slug: 'orphan', parent: 999 }
  ] as unknown as Parameters<typeof flattenCategoryTree>[0];
  const flat = flattenCategoryTree(list).map((e) => [e.category.name, e.depth]);
  assert.deepEqual(flat, [['Laptops', 0], ['Gaming Laptops', 1], ['Monitors', 0], ['Orphan', 0]]);
  assert.deepEqual(flattenCategoryTree([]), []);
  assert.equal(categoryIndentClass(0), '');
  assert.equal(categoryIndentClass(1), 'ml-3');
  assert.equal(categoryIndentClass(9), 'ml-9');
});
