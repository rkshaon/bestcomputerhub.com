// File: /tests/admin-system-builder-form-focus.test.ts
// #212: every System Builder create/edit form focuses the first field the admin has to fill in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';

const load = (path: string) => {
  const source = readFileSync(resolve(path), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, `${path} must contain a <template> block`);
  const compiled = compileTemplate({ source: parsed.descriptor.template.content, filename: path, id: path });
  assert.equal(compiled.errors.length, 0, `Template compilation errors: ${compiled.errors.join(', ')}`);
  return source;
};

const between = (source: string, start: string, end: string) => {
  const from = source.indexOf(start);
  assert.ok(from !== -1, `missing: ${start}`);
  const to = source.indexOf(end, from + start.length);
  assert.ok(to !== -1, `missing: ${end}`);
  return source.slice(from, to);
};

test('Builders page focuses Name when the Create or Edit modal opens', () => {
  const source = load('pages/admin/system-builder/builders/index.vue');
  assert.match(source, /id="builder-name"\s+ref="nameInputRef"/);
  assert.match(between(source, 'const focusNameInput = async', 'watch('), /await nextTick\(\);\s*nameInputRef\.value\?\.focus\(\);/);
  const watchers = between(source, '() => modalState.isCreate.value,', '() => modalState.isDelete.value');
  assert.equal(watchers.match(/focusNameInput\(\);/g)?.length, 2, 'both Create and Edit watchers must focus Name');
});

test('Steps page focuses the Builder picker until a builder is chosen, then Name', () => {
  const source = load('pages/admin/system-builder/steps/index.vue');
  assert.match(source, /id="step-name"\s+ref="nameInputRef"/);
  assert.match(source, /id="step-builder-id"\s+ref="builderIdInputRef"/);

  const focus = between(source, 'const focusFirstFormField = async', 'watch(');
  assert.match(focus, /if \(typeof window === 'undefined'\) return;/);
  assert.match(focus, /modalState\.isCreate\.value && !formBuilderId\.value/);
  // The picker opens after the opening click so the outside-click handler cannot close it.
  assert.match(focus, /setTimeout\(\(\) => \{[\s\S]*?toggleModalBuilderDropdown\(\);/);
  assert.match(focus, /builderIdInputRef\.value\?\.focus\(\);/);
  assert.match(focus, /nameInputRef\.value\?\.focus\(\);/);

  const watchers = between(source, '() => modalState.isCreate.value,', '() => modalState.isDelete.value');
  assert.equal(watchers.match(/focusFirstFormField\(\);/g)?.length, 2);

  const select = between(source, 'const handleSelectModalBuilder =', '};');
  assert.match(select, /nextTick\(\(\) => nameInputRef\.value\?\.focus\(\)\)/);
});

test('Step Categories page focuses the Step picker, then the Categories picker; Edit focuses the category', () => {
  const source = load('pages/admin/system-builder/step-categories/index.vue');
  assert.match(source, /id="mapping-step-id"\s+ref="stepIdInputRef"/);
  assert.match(source, /id="mapping-display-order"\s+ref="displayOrderInputRef"/);
  assert.match(source, /<button\s+ref="editCategoryButtonRef"/);

  const opener = between(source, 'const openPickerAfterClick =', '};');
  assert.match(opener, /setTimeout\(/);

  const focus = between(source, 'const focusFirstFormField = async', 'watch(');
  assert.match(focus, /if \(typeof window === 'undefined'\) return;/);
  assert.match(focus, /openPickerAfterClick\(\(\) => isModalStepOpen\.value, toggleModalStepDropdown\)/);
  assert.match(focus, /stepIdInputRef\.value\?\.focus\(\);/);
  assert.match(focus, /openPickerAfterClick\(\(\) => isModalCategoryOpen\.value, toggleModalCategoryDropdown\)/);
  assert.match(focus, /editCategoryButtonRef\.value\?\.focus\(\);/);
  assert.match(focus, /displayOrderInputRef\.value\?\.focus\(\);/);

  const watchers = between(source, '() => modalState.isCreate.value,', '() => modalState.isDelete.value');
  assert.equal(watchers.match(/focusFirstFormField\(\);/g)?.length, 2);

  const select = between(source, 'const handleSelectModalStep =', '\n};');
  assert.match(select, /openPickerAfterClick\(\(\) => isModalCategoryOpen\.value, toggleModalCategoryDropdown\)/);
});

test('Builder modal Edit Step form focuses Name', () => {
  const source = load('components/admin/BuilderStepsAccordion.vue');
  const editForm = source.slice(source.indexOf(`v-if="isStepFormOpen && stepFormMode === 'edit'`));
  assert.match(editForm, /<StepFormFields\s+ref="editStepFieldsRefs"/);
  const open = between(source, 'const openEditStepForm = async', 'const closeStepForm =');
  assert.match(open, /isStepFormOpen\.value = true;\s*await nextTick\(\);[\s\S]*editStepFieldsRefs\.value\[0\]\?\.focusName\(\);/);
});
