// File: /tests/admin-builder-step-categories-panel.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';

// Regression for #194: an absolutely positioned category dropdown overlaid the
// "Add Mapping" submit button inside the overflow-hidden step card, so clicks
// hit a category option and the form never submitted (no POST was sent).
test('/components/admin/BuilderStepCategoriesPanel.vue add-categories form submits and its dropdown cannot cover the submit button', () => {
  const source = readFileSync(resolve('components/admin/BuilderStepCategoriesPanel.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, 'Panel must contain a <template> block');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'components/admin/BuilderStepCategoriesPanel.vue',
    id: 'components/admin/BuilderStepCategoriesPanel.vue'
  });
  assert.equal(compiled.errors.length, 0, `Template compilation errors: ${compiled.errors.join(', ')}`);

  // The form submits through handleSubmitCategories -> createBuilderStepCategories (POST).
  assert.match(source, /<form v-else[^>]*@submit\.prevent="handleSubmitCategories"/);
  assert.match(source, /builderService\.createBuilderStepCategories\(payload\)/);
  assert.match(source, /<UiButton type="submit"[^>]*>[\s\S]*?Add Mapping/);

  // The dropdown panel must stay in normal flow, never an absolute overlay.
  const dropdownTag = source.match(/<div v-if="isCategoryDropdownOpen"[^>]*>/);
  assert.ok(dropdownTag, 'Category dropdown panel must exist');
  assert.doesNotMatch(dropdownTag[0], /\b(absolute|fixed)\b/, 'Category dropdown must not be absolutely/fixed positioned');
});

// #208: "Add Categories" opens the picker and focuses its search box in one click.
test('/components/admin/BuilderStepCategoriesPanel.vue Add Categories opens the dropdown and focuses the search input', () => {
  const source = readFileSync(resolve('components/admin/BuilderStepCategoriesPanel.vue'), 'utf8');

  const open = source.slice(
    source.indexOf('const openAddCategories = async'),
    source.indexOf('const closeAddCategories =')
  );
  assert.ok(open.length > 0, 'openAddCategories must be async');
  assert.match(open, /isCategoryDropdownOpen\.value = true;\s*await nextTick\(\);\s*categoryDropdownSearchRef\.value\?\.focus\(\);/);
  assert.match(source, /<input ref="categoryDropdownSearchRef"/);

  // The same click removes the "Add Categories" button; the outside-click handler
  // must not treat that detached target as an outside click and close the picker.
  const start = source.indexOf('const onDocumentClick =');
  assert.ok(start !== -1, 'onDocumentClick must exist');
  const onDocClick = source.slice(start, start + 600);
  assert.match(onDocClick, /if \(!target\?\.isConnected\) return;/);
});
