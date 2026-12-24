// File: /tests/product-details-modal-warranty.test.ts
// #680: the admin product details (view) modal shows the warranty.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

test('details modal shows the warranty after the brand tile, with a muted empty state', () => {
  const modal = readFileSync(resolve(process.cwd(), 'components/admin/ProductDetailsModal.vue'), 'utf8');
  assert.match(modal, />Warranty<\/span>/);
  assert.match(modal, /<p v-if="product\.warranty"[^>]*>\{\{ decodeHtmlEntities\(product\.warranty\) \}\}<\/p>/);
  assert.match(modal, /No warranty set\./);
  assert.ok(modal.indexOf('No brand assigned.') < modal.indexOf('No warranty set.'));
  assert.ok(modal.indexOf('No warranty set.') < modal.indexOf('Category Origin'));
});
