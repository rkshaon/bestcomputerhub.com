// File: /tests/featured-category-card.test.ts
// Home featured category icon sizing: 52px box, 48px image, 28px fallback.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const src = readFileSync(resolve(process.cwd(), 'components/home/FeaturedCategoryCard.vue'), 'utf8');

test('icon box stays 52px with 2px padding, so the image is 48px', () => {
  assert.match(src, /w-\[52px\] h-\[52px\][^"]*overflow-hidden p-0\.5"/);
});

test('fallback icon is 28px', () => {
  assert.match(src, /:is="getCategoryIcon\(category\.slug, category\.name\)"\s+class="w-7 h-7"/);
});
