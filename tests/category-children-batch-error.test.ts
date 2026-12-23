import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const service = readFileSync(new URL('../composables/useCategoryService.ts', import.meta.url), 'utf8');
const modal = readFileSync(new URL('../features/admin/categories/components/CategoryViewModal.vue', import.meta.url), 'utf8');

test('the batch loader rethrows only when the caller opts in', () => {
  assert.match(service, /options: \{ force\?: boolean; is_menu\?: boolean; throwOnError\?: boolean \}/);
  assert.match(service, /if \(options\.throwOnError\) throw err;\s*const fallbackResult/);
});

test('the view modal asks for the failure so it can show its error state', () => {
  assert.match(modal, /getCategoryChildrenBatch\(\[id\], \{ force: true, throwOnError: true \}\)/);
  assert.match(modal, /subcategoriesError\.value = true/);
});

test('other callers keep the quiet fallback', () => {
  for (const file of ['../components/admin/CategoryDrillDown.vue', '../components/layout/Header.vue']) {
    assert.doesNotMatch(readFileSync(new URL(file, import.meta.url), 'utf8'), /throwOnError/);
  }
});
