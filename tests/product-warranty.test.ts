// File: /tests/product-warranty.test.ts
// #674: warranty chip on the product page and the Warranty input in the admin form.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('the chip is hidden without a warranty unless the user can edit', () => {
  const chip = read('features/admin/products/components/ProductWarrantyChip.vue');
  assert.match(chip, /v-if="warranty \|\| editable"/);
  assert.match(chip, /:maxlength="MAX_LENGTH"/);
  assert.match(chip, /const MAX_LENGTH = 100;/);
  assert.match(chip, /@keydown\.enter\.prevent="save"/);
  assert.match(chip, /@keydown\.esc\.prevent="cancel"/);
  // saving an unchanged value sends nothing
  assert.match(chip, /if \(value !== props\.warranty\.trim\(\)\) emit\('save', value\);/);
});

test('product page shows the chip after SKU and sends a minimal, gated PATCH', () => {
  const page = read('pages/product/[slug].vue');
  assert.ok(page.indexOf('SKU:') < page.indexOf('<ProductWarrantyChip'));
  assert.match(page, /:editable="canEditProductFromStorefront"/);
  assert.match(page, /const changeWarranty = async \(value: string\) => \{\s*if \(!canEditProductFromStorefront\.value \|\| isWarrantySaving\.value\) return;/);
  assert.match(page, /updateProduct\(String\(targetIdentifier\), \{ warranty: value \}\)/);
});

test('admin product form sends warranty on create (when set) and on edit (when changed)', () => {
  const form = read('features/admin/products/components/ProductFormModal.vue');
  assert.match(form, /v-model="modalWarranty"/);
  assert.match(form, /maxlength="100"/);
  assert.match(form, /if \(modalWarranty\.value\.trim\(\)\) payload\.warranty = modalWarranty\.value\.trim\(\);/);
  assert.match(form, /if \(modalWarranty\.value\.trim\(\) !== orig\.warranty\.trim\(\)\) \{\s*payload\.warranty = modalWarranty\.value\.trim\(\);/);
});

test('types and mapper carry warranty as a string', () => {
  assert.match(read('types/product.ts'), /warranty\?: string;/);
  assert.match(read('composables/useProductService.ts'), /warranty: typeof p\.warranty === 'string' \? p\.warranty : ''/);
});
