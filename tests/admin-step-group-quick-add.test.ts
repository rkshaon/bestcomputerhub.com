// File: /tests/admin-step-group-quick-add.test.ts
// #226: a step group can be created from the step forms ("New group" under the Group select).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';

const read = (path: string) => readFileSync(resolve(path), 'utf8');

const compiles = (path: string) => {
  const source = read(path);
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, `${path} must contain a <template> block`);
  const compiled = compileTemplate({ source: parsed.descriptor.template.content, filename: path, id: path });
  assert.equal(compiled.errors.length, 0, `Template compilation errors: ${compiled.errors.join(', ')}`);
  return source;
};

test('StepGroupQuickAdd creates a group for the builder, gated on add permission', () => {
  const source = compiles('components/admin/StepGroupQuickAdd.vue');
  assert.match(source, /'system_builder_api\.add_builderstepgroup'/);
  assert.match(source, /v-if="canAdd && builderId"/);
  assert.match(source, /createBuilderStepGroup\(\{ builder: props\.builderId, name: trimmed \}\)/);
  assert.match(source, /emit\('created', \{ \.\.\.group, is_active: group\.is_active \?\? true \}\)/);
  // No nested <form>: Enter must not submit the surrounding step form.
  const template = (source.split('<template>')[1] ?? '').replace(/<!--[\s\S]*?-->/g, '');
  assert.doesNotMatch(template, /<form/);
  assert.match(source, /@keydown\.enter\.prevent="submit"/);
});

test('StepFormFields offers New group and selects the created group', () => {
  const source = compiles('components/admin/StepFormFields.vue');
  assert.match(source, /<StepGroupQuickAdd :builder-id="builderId \?\? null"/);
  assert.match(source, /emit\('group-created', group\);\s*emit\('update:groupId', String\(group\.id\)\);/);
});

test('builder modal step forms append the created group', () => {
  const source = compiles('components/admin/BuilderStepsAccordion.vue');
  assert.equal(source.match(/@group-created="handleGroupCreated"/g)?.length, 2);
  assert.match(source, /groups\.value = \[\.\.\.groups\.value, group\];/);
});

test('Steps page modal offers New group for the selected builder', () => {
  const source = compiles('pages/admin/system-builder/steps/index.vue');
  assert.match(source, /<StepGroupQuickAdd\s+:builder-id="formBuilderId \? Number\(formBuilderId\) : null"/);
  assert.match(source, /allGroups\.value = \[\.\.\.allGroups\.value, group\];\s*formGroupId\.value = String\(group\.id\);/);
});
