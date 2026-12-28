// File: /tests/brand-trailing-slash-not-found.test.ts
// #767: /brand/{slug}/ keeps its trailing slash on every replace and shows an honest not-found state.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildListingLocation, withTrailingSlash } from '../utils/listingLocation.ts';

const page = readFileSync(resolve(process.cwd(), 'pages/brand/[slug].vue'), 'utf8');

test('withTrailingSlash adds exactly one slash', () => {
  assert.equal(withTrailingSlash('/brand/hp'), '/brand/hp/');
  assert.equal(withTrailingSlash('/brand/hp/'), '/brand/hp/');
  assert.equal(withTrailingSlash('/brand/hp//'), '/brand/hp/');
});

test('buildListingLocation names the path so the slash survives', () => {
  const location = buildListingLocation('/brand/hp', { ordering: 'price_high' }, '#top');
  assert.deepEqual(location, { path: '/brand/hp/', query: { ordering: 'price_high' }, hash: '#top' });
  assert.equal(buildListingLocation('/brand/hp/', {}).path, '/brand/hp/');
});

test('every router.replace on the brand page goes through buildListingLocation', () => {
  const replaces = page.match(/router\.replace\(/g) ?? [];
  assert.equal(replaces.length, 2);
  assert.equal((page.match(/router\.replace\(buildListingLocation\(/g) ?? []).length, 2);
  assert.doesNotMatch(page, /router\.replace\(\{/);
});

test('an unknown brand is only reported once the lookup finished without error', () => {
  assert.match(page, /isBrandNotFound = computed\(\(\) => !isBrandLoading\.value && !brandLookupFailed\.value && !brandDetail\.value\)/);
  assert.match(page, /brandLookupFailed\.value = true/);
});

test('the not-found state has an honest title, copy and hides the listing', () => {
  assert.match(page, /isBrandNotFound\.value \? 'Brand not found'/);
  assert.match(page, /This brand does not exist or is no longer available\./);
  assert.match(page, /robots: computed\(\(\) => \(isBrandNotFound\.value \? 'noindex, follow'/);
  assert.match(page, /<div v-if="!isBrandNotFound" class="container/);
  assert.match(page, /canEditBrandFromStorefront && !isBrandNotFound/);
  assert.match(page, /All Products/);
});

test('the slug-derived title is still the loading fallback', () => {
  assert.match(page, /const brandTitle = computed/);
  assert.match(page, /brandSlug\.value\s*\n\s*\.replace\(\/-\/g, ' '\)/);
});
