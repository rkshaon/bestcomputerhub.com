import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewCategorySlug } from '../utils/categorySlug.ts';

// Expected values are what Django's slugify() returns for the same input.
test('lowercases and joins words with hyphens', () => {
  assert.equal(previewCategorySlug('Gaming Mouse'), 'gaming-mouse');
});

test('collapses spaces and hyphens and trims the ends', () => {
  assert.equal(previewCategorySlug('  RAM -- Desktop  '), 'ram-desktop');
});

test('drops punctuation but keeps underscores inside', () => {
  assert.equal(previewCategorySlug('Air Conditioner (AC)'), 'air-conditioner-ac');
  assert.equal(previewCategorySlug('usb_hub'), 'usb_hub');
  assert.equal(previewCategorySlug('_hub_'), 'hub');
});

test('removes accents and non-ASCII letters', () => {
  assert.equal(previewCategorySlug('Café Crème'), 'cafe-creme');
  assert.equal(previewCategorySlug('ল্যাপটপ'), '');
});
