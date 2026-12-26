// File: /tests/storefront-product-main-address-title.test.ts
// #728: the product page must not nest a <main> in the layout's <main>.
// #729: saved address card titles use the 14px card title token.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('the product page template has no <main> (the layout provides it)', () => {
  const source = read('pages/product/[slug].vue');
  const template = source.slice(source.indexOf('<template>'));
  assert.doesNotMatch(template, /<\/?main[\s>]/);
  assert.match(template, /<section class="pt-6 sm:pt-8 lg:pt-10 border-t mt-4 sm:mt-6 lg:mt-8">/);
});

test('saved address card titles are 14px bold', () => {
  const source = read('pages/my-account/addresses.vue');
  assert.match(source, /<h3 class="font-bold text-sm text-foreground truncate">/);
  assert.doesNotMatch(source, /<h3 class="font-bold text-base/);
});
