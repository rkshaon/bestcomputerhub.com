// File: /tests/home-brand-marquee.test.ts
// #711: the home brand marquee loads every page of brands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';
import { fetchAllPages } from '../utils/fetchAllPages.ts';
import { getMarqueeDurationSeconds } from '../utils/brandMarquee.ts';

const read = (file: string) => readFileSync(resolve(file), 'utf8');

test('fetchAllPages follows next page by page and stops when there is none', async () => {
  const calls: Array<[number, number]> = [];
  const pages = [
    { results: [1, 2], next: 'p2' },
    { results: [3, 4], next: 'p3' },
    { results: [5], next: null }
  ];
  const all = await fetchAllPages<number>(async (page, size) => {
    calls.push([page, size]);
    return pages[page - 1]!;
  });
  assert.deepEqual(all, [1, 2, 3, 4, 5]);
  assert.deepEqual(calls, [[1, 100], [2, 100], [3, 100]]);
});

test('a failing page rejects so the caller can tell it from an empty list', async () => {
  await assert.rejects(
    fetchAllPages(async (page) => {
      if (page === 2) throw new Error('boom');
      return { results: [page], next: 'more' };
    }),
    /boom/
  );
});

test('marquee duration grows with the brand count and never drops below 30s', () => {
  assert.equal(getMarqueeDurationSeconds(0), 30);
  assert.equal(getMarqueeDurationSeconds(10), 30);
  assert.equal(getMarqueeDurationSeconds(50), 150);
  assert.equal(getMarqueeDurationSeconds(200), 600);
  assert.equal(getMarqueeDurationSeconds(Number.NaN), 30);
});

test('getAllBrands pages through /api/v1/brands/ using fetchAllPages', () => {
  const source = read('composables/useBrandService.ts');
  assert.match(source, /const getAllBrands = async/);
  assert.match(source, /fetchAllPages<Brand>\(\(page, size\) =>/);
  assert.match(source, /params: \{ page, page_size: size, \.\.\.\(ordering \? \{ ordering \} : \{\}\) \}/);
});

test('getAllBrands keeps the server order when one is requested, and sorts by display order otherwise', () => {
  const source = read('composables/useBrandService.ts');
  assert.match(source, /const getAllBrands = async \(options: \{ ordering\?: string \} = \{\}\)/);
  assert.match(source, /if \(ordering\) return list;\n\s+return list\.sort\(\(a, b\) => \(a\.display_order/);
});

test('the home page loads all brands for SSR and no longer swaps them after mount', () => {
  const page = read('pages/index.vue');
  assert.match(page, /useAsyncData\(\s*'storefront-brands',\s*\(\) => brandService\.getAllBrands\(\{ ordering: HOME_BRAND_ORDERING \}\)/);
  assert.match(page, /const HOME_BRAND_ORDERING = '-product_count,name,id'/);
  assert.doesNotMatch(page, /brandService\.getBrandsList\(\)/);
  assert.doesNotMatch(page, /onMounted/);
});

test('the home page has no demo-brand fallback and hides the marquee without live brands', () => {
  const page = read('pages/index.vue');
  assert.doesNotMatch(page, /defaultBrands/);
  assert.doesNotMatch(page, /productService\.getBrands\(\)/);
  assert.match(page, /<HomeBrandMarquee v-if="brandsList\.length > 0"/);
});

test('BrandMarquee compiles, scales its duration and shows a text card without a logo', () => {
  const source = read('components/home/BrandMarquee.vue');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template);
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'BrandMarquee.vue',
    id: 'brand-marquee'
  });
  assert.equal(compiled.errors.length, 0);
  assert.match(source, /--marquee-duration/);
  // The track must be as wide as its content so -50% is one copy of the brands (#713).
  assert.match(source, /class="flex w-max whitespace-nowrap animate-marquee"/);
  assert.match(source, /v-if="brand\.logo"/);
  assert.match(source, /v-else class=/);
  assert.doesNotMatch(source, /unsplash/);
});
