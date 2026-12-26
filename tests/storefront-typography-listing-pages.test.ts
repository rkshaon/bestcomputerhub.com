// File: /tests/storefront-typography-listing-pages.test.ts
// #741: the blog, blog categories and all-categories listing pages follow the storefront
// title band standard in docs/agent-context/design-system.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const pages: Array<[string, string]> = [
  ['blog', 'pages/blog/index.vue'],
  ['blog categories', 'pages/blog/categories/index.vue'],
  ['all categories', 'pages/category/index.vue']
];

test('each listing page has one H1 at 24px phones / 26px from sm, weight 700, never hero-size', () => {
  for (const [name, path] of pages) {
    const source = read(path);
    assert.equal((source.match(/<h1[ >]/g) || []).length, 1, name);
    assert.match(source, /<h1 class="text-2xl sm:text-\[26px\] font-display font-bold tracking-tight/, name);
    assert.doesNotMatch(source, /text-4xl md:text-6xl|text-3xl md:text-5xl|font-extrabold|leading-\[0\.95\]/, name);
  }
});

test('each listing page puts the breadcrumb and title in a bg-card border-b py-6 band', () => {
  for (const [name, path] of pages) {
    const source = read(path);
    assert.match(source, /<(div|section) class="bg-card border-b py-6">\s*<div class="container mx-auto px-4[^"]*">\s*<UiBreadcrumbs/, name);
    assert.doesNotMatch(source, /py-12 md:py-16|bg-muted\/30 py-16/, name);
  }
});

test('content starts at the standard offset and the blog filter card no longer overlaps the band', () => {
  assert.match(read('pages/blog/index.vue'), /<section class="container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8">/);
  assert.doesNotMatch(read('pages/blog/index.vue'), /-mt-6 sm:-mt-7/);
  assert.match(read('pages/blog/categories/index.vue'), /container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8 pb-6/);
  assert.match(read('pages/category/index.vue'), /container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8 pb-6/);
});

test('the design system names the listing pages that use the title band', () => {
  assert.match(read('docs/agent-context/design-system.md'), /Only on listing pages \(product category, brand, blog, blog categories, all categories\)/);
});
