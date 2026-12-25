// File: /tests/product-disclaimer.test.ts
// #707: static product disclaimer on the product page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';

const read = (file: string) => readFileSync(resolve(file), 'utf8');

test('ProductDisclaimer compiles and lists four points in a modal titled Product Disclaimer', () => {
  const source = read('components/product/ProductDisclaimer.vue');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template);
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'ProductDisclaimer.vue',
    id: 'product-disclaimer'
  });
  assert.equal(compiled.errors.length, 0);
  assert.match(source, /title="Product Disclaimer"/);
  const block = source.slice(source.indexOf('PRODUCT_DISCLAIMER_POINTS = ['), source.indexOf('];'));
  assert.equal((block.match(/^  '/gm) ?? []).length, 4);
});

test('the product page renders the disclaimer chip in the chip row', () => {
  const page = read('pages/product/[slug].vue');
  assert.match(page, /import ProductDisclaimer from '@\/components\/product\/ProductDisclaimer\.vue'/);
  assert.match(page, /<ProductDisclaimer \/>/);
});
