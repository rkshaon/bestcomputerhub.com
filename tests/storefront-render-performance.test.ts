// File: /tests/storefront-render-performance.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Fetches on the home route and in the default layout must not hold client-side
// navigation (e.g. admin "Visit Website" → /) until the API responds. `lazy: true`
// keeps the data in the SSR output while letting the client render skeletons at once.
const homeRouteFetchers = [
  'pages/index.vue',
  'components/home/HeroSection.vue',
  'components/home/FeaturedCategories.vue',
  'components/layout/Footer.vue'
];

for (const file of homeRouteFetchers) {
  test(`${file} fetches lazily so navigation to the home route is not blocked`, () => {
    const source = readFileSync(resolve(file), 'utf8');
    assert.match(source, /useAsyncData/);
    assert.match(source, /lazy:\s*true/);
    assert.doesNotMatch(source, /lazy:\s*false/);
  });
}

// The login/signup brand logo renders at most 192px; a huge source image freezes the
// main thread while the browser decodes it.
test('auth brand logo is sized for display, not a multi-megapixel source', () => {
  const png = readFileSync(resolve('public/bch-round-transparent-logo.png'));
  assert.equal(png.toString('ascii', 1, 4), 'PNG');
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  assert.ok(width <= 512 && height <= 512, `Expected logo at most 512px, got ${width}x${height}`);
  assert.ok(png.length <= 100 * 1024, `Expected logo at most 100 KB, got ${png.length} bytes`);
});
