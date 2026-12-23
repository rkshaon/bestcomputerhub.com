import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const page = () => readFileSync(resolve('pages/product-category/[...slug].vue'), 'utf8');
const modal = () => readFileSync(resolve('features/admin/products/components/ProductFormModal.vue'), 'utf8');

test('Add Product on the category page is gated by Owner/Staff and the add-product permission', () => {
  const source = page();
  assert.match(source, /const canAddProductFromStorefront = computed\(\(\) => \{\s*if \(!isOwnerOrStaff\.value\) return false;\s*return hasPermission\('product_api\.add_product'\) \|\| canCreateInModule\('\/admin\/products'\);/);
  // The button is rendered only for authorised users, and opening re-checks.
  assert.match(source, /<div v-if="canAddProductFromStorefront" class="shrink-0 flex items-center">/);
  assert.match(source, /if \(!canAddProductFromStorefront\.value \|\| !activeCategory\.value\?\.id\) return;/);
});

test('the product form is loaded lazily and only mounted for an authorised user who opened it', () => {
  const source = page();
  assert.match(source, /defineAsyncComponent\(\s*\(\) => import\('@\/features\/admin\/products\/components\/ProductFormModal\.vue'\)\s*\)/);
  assert.match(source, /v-if="canAddProductFromStorefront && hasOpenedAddProduct"/);
  assert.doesNotMatch(source, /^import ProductFormModal from/m);
});

test('the form opens in create mode with the current category preselected, and the list reloads after saving', () => {
  const source = page();
  assert.match(source, /mode="create"/);
  assert.match(source, /:initial-categories="addProductInitialCategories"/);
  assert.match(source, /@saved="handleProductAdded"/);
  assert.match(source, /const handleProductAdded = async \(\) => \{\s*lastFetchedParams = '';\s*await fetchProducts\(\);/);
});

test('ProductFormModal preselects initialCategories in create mode only and names them without waiting for the category list', () => {
  const source = modal();
  assert.match(source, /initialCategories\?: Array<\{ id: number \| string; name: string \}>;/);
  assert.match(source, /initialCategories: \(\) => \[\],/);
  assert.match(source, /modalSelectedCategoryIds\.value = props\.initialCategories\s*\.map\(c => Number\(c\.id\)\)\s*\.filter\(id => Number\.isFinite\(id\)\);/);
  assert.match(source, /const initial = props\.initialCategories\.find\(c => Number\(c\.id\) === id\);/);
});

test('the admin Products page still opens the form without preselected categories', () => {
  const source = readFileSync(resolve('pages/admin/products/index.vue'), 'utf8');
  assert.doesNotMatch(source, /initial-categories/);
});
