// File: /tests/shared-prose-header-tablet.test.ts
// #737: the product description's heading styles come from the shared stylesheet.
// #738: the Admin button shows only its icon below the lg breakpoint.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('the product page renders its description in .prose and no page defines .prose rules itself', () => {
  assert.match(read('pages/product/[slug].vue'), /class="prose prose-sm/);
  const pagesWithProseRules = ['pages/product/[slug].vue', 'pages/product-category/[...slug].vue', 'pages/brand/[slug].vue', 'pages/blog/[slug].vue']
    .filter((path) => /<style[^>]*>[\s\S]*\.prose h2/.test(read(path)));
  assert.deepEqual(pagesWithProseRules, []);
});

test('the shared .prose rules come after the Tailwind layers so the cascade is unchanged', () => {
  const css = read('assets/css/main.css');
  const rules = css.indexOf('.prose h2 {');
  assert.ok(rules > css.lastIndexOf('@layer utilities'));
  assert.equal(css.slice(rules).split('@layer').length, 1);
});

test('the Admin button label is hidden below lg but keeps its title and aria-label', () => {
  const source = read('components/layout/Header.vue');
  assert.match(source, /<span class="hidden lg:inline">Admin<\/span>/);
  assert.match(source, /title="Admin Panel"\s+aria-label="Admin Panel"/);
});
