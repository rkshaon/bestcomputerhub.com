// File: /tests/product-jsonld-availability.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = readFileSync(resolve(process.cwd(), 'utils/productJsonLd.ts'), 'utf8');

test('product JSON-LD never asserts InStock', () => {
  assert.doesNotMatch(source, /schema\.org\/InStock/);
});

test('product JSON-LD emits OutOfStock only when is_out_of_stock is set, otherwise omits availability', () => {
  assert.match(source, /if \(product\.is_out_of_stock\) offer\.availability = 'https:\/\/schema\.org\/OutOfStock'/);
  // The offer literal itself carries no availability key.
  const literal = source.match(/const offer: Record<string, unknown> = \{[\s\S]*?\};/);
  assert.ok(literal, 'offer literal present');
  assert.doesNotMatch(literal![0], /availability/);
});

test('an upcoming product still gets no Offer', () => {
  assert.match(source, /if \(!product\.is_upcoming && Number\.isFinite\(price\) && price > 0\)/);
});
