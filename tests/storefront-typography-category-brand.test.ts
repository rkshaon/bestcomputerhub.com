// File: /tests/storefront-typography-category-brand.test.ts
// #721: the product category and brand pages follow the storefront typography and layout
// standard in docs/agent-context/design-system.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const category = read('pages/product-category/[...slug].vue');
const brand = read('pages/brand/[slug].vue');

test('both pages: H1 is 24px phones / 26px sm+ at weight 700, never black or extrabold headings', () => {
  for (const [name, source] of [['category', category], ['brand', brand]] as const) {
    assert.equal(
      (source.match(/text-2xl sm:text-\[26px\] font-display font-bold tracking-tight text-foreground transition-all/g) || []).length,
      2,
      `${name}: title and title editor`
    );
    assert.doesNotMatch(source, /font-black/, name);
    assert.doesNotMatch(source, /text-4xl md:text-5xl/, name);
  }
});

test('both pages: breadcrumb strip band is py-6 and content sits at the standard offset', () => {
  assert.match(category, /<div class="bg-card border-b py-6 transition-all duration-300">/);
  assert.match(brand, /<div class="bg-card border-b py-6 transition-all duration-300">/);
  assert.match(category, /container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8 pb-6/);
  assert.match(brand, /container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8 pb-6/);
  assert.doesNotMatch(brand, /py-12/);
});

test('brand filter sidebar uses the same H3 20px title and lighter H4 block labels as the category sidebar', () => {
  // The sidebar is the shared ListingFilters component: both pages get the same "Filters" H3 and the
  // Availability and Price Range H4s from it, and each page adds one H4 of its own in the extra slot.
  const filters = read('components/commerce/ListingFilters.vue');
  const h4 = /<h4 class="text-base font-semibold tracking-tight text-foreground">/g;
  const h3 = /<h3 class="h-11 font-display font-bold tracking-tight text-\[20px\] text-foreground flex items-center">Filters<\/h3>/;
  assert.match(filters, h3);
  // Block labels are 16px semibold (the H5 style), not 18px bold.
  assert.doesNotMatch(filters, /text-\[18px\] font-bold/);
  assert.doesNotMatch(read('components/commerce/CategoryAttributeFilters.vue'), /text-\[18px\] font-bold/);
  assert.equal((filters.match(h4) || []).length, 2);
  assert.match(filters, />Availability<\/h4>/);
  assert.match(filters, />Price Range<\/h4>/);
  assert.match(brand, /<CommerceListingFilters/);
  assert.match(category, /<CommerceListingFilters/);
  assert.equal((brand.match(h4) || []).length, 1);
  assert.equal((category.match(h4) || []).length, 1);
  assert.doesNotMatch(filters, /text-\[10px\] font-extrabold uppercase tracking-widest text-muted-foreground">(Search Brand|Price Range)/);
  assert.doesNotMatch(brand, /<aside/);
});

test('rich text rules live in the shared stylesheet, not in either page (#737)', () => {
  assert.doesNotMatch(category, /<style/);
  assert.doesNotMatch(brand, /<style/);
  const css = read('assets/css/main.css');
  assert.match(css, /\.prose h2 \{\s+@apply text-\[24px\] font-bold/);
  assert.match(css, /\.prose h3 \{\s+@apply text-\[20px\] font-bold/);
  assert.match(css, /\.prose h4 \{\s+@apply text-\[18px\] font-bold/);
  assert.match(css, /\.prose p \{\s+@apply mb-3 text-muted-foreground leading-5 text-sm;/);
  assert.match(css, /\.prose li \{\s+@apply text-muted-foreground text-sm leading-5;/);
});
