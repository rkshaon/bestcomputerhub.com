// File: /tests/admin-builder-steps-accordion.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';

const compiles = (path: string) => {
  const source = readFileSync(resolve(path), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, `${path} must contain a <template> block`);
  const compiled = compileTemplate({ source: parsed.descriptor.template.content, filename: path, id: path });
  assert.equal(compiled.errors.length, 0, `Template compilation errors: ${compiled.errors.join(', ')}`);
  return source;
};

// #210: "Add Step" in the builder View modal focuses the New Step form's Name field.
test('Add Step opens the New Step form with the Name field focused', () => {
  const fields = compiles('components/admin/StepFormFields.vue');
  assert.match(fields, /<input\s+ref="nameInputRef"\s+:value="name"/);
  assert.match(fields, /const focusName = \(\) => nameInputRef\.value\?\.focus\(\);/);
  assert.match(fields, /defineExpose\(\{ focusName \}\)/);

  const accordion = compiles('components/admin/BuilderStepsAccordion.vue');
  const createForm = accordion.slice(accordion.indexOf(`<form v-if="isStepFormOpen && stepFormMode === 'create'"`));
  assert.match(createForm, /<StepFormFields\s+ref="createStepFieldsRef"/);

  const open = accordion.slice(
    accordion.indexOf('const openAddStepForm = async'),
    accordion.indexOf('const openEditStepForm =')
  );
  assert.match(open, /isStepFormOpen\.value = true;\s*await nextTick\(\);\s*createStepFieldsRef\.value\?\.focusName\(\);/);
});
