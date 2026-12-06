// File: /tests/admin-system-builder-step-groups.test.ts
// #217: admins group a builder's steps (e.g. "Core Components", "Peripherals & Others").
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

test('types and service cover step group CRUD and the step group field', () => {
  const types = read('types/system-builder.ts');
  assert.match(types, /export interface BuilderStepGroup \{/);
  assert.match(types, /group: number \| null;/);
  assert.match(types, /export interface CreateBuilderStepPayload \{[\s\S]*?group\?: number \| null;/);

  const service = read('composables/useSystemBuilderService.ts');
  assert.match(service, /const BUILDER_STEP_GROUPS_ENDPOINT = '\/api\/v1\/system-builder\/builder-step-groups\/';/);
  for (const fn of ['getBuilderStepGroups', 'createBuilderStepGroup', 'updateBuilderStepGroup', 'deleteBuilderStepGroup']) {
    assert.match(service, new RegExp(`const ${fn} = async`));
  }
});

test('Step Groups panel gates each action on its own permission and never uses native dialogs', () => {
  const source = compiles('components/admin/BuilderStepGroupsPanel.vue');
  assert.match(source, /const PERM_ADD = 'system_builder_api\.add_builderstepgroup';/);
  assert.match(source, /const PERM_CHANGE = 'system_builder_api\.change_builderstepgroup';/);
  assert.match(source, /const PERM_DELETE = 'system_builder_api\.delete_builderstepgroup';/);
  assert.match(source, /v-if="canAdd && !isAdding"/);
  assert.match(source, /<button v-if="canChange"/);
  assert.match(source, /<button v-if="canDelete"/);
  assert.match(source, /builderService\.createBuilderStepGroup\(\{ builder: props\.builderId, name \}\)/);
  assert.match(source, /builderService\.updateBuilderStepGroup\(group\.id, \{ name, display_order: Number\(orderRaw\) \}\)/);
  assert.match(source, /builderService\.deleteBuilderStepGroup\(group\.id\)/);
  assert.doesNotMatch(source, /window\.(confirm|alert|prompt)/);
});

test('Builder modal manages groups and assigns them in the step forms without clearing hidden groups', () => {
  const fields = compiles('components/admin/StepFormFields.vue');
  assert.match(fields, /<div v-if="groups">[\s\S]*?<option value="">No group<\/option>/);

  const accordion = compiles('components/admin/BuilderStepsAccordion.vue');
  assert.match(accordion, /<BuilderStepGroupsPanel\s+v-if="canViewGroups"[\s\S]*?@changed="handleGroupsChanged"/);
  assert.equal(accordion.match(/v-model:group-id="formGroupId"/g)?.length, 2, 'both Add and Edit step forms');
  assert.match(accordion, /await Promise\.all\(\[fetchGroups\(\), fetchSteps\(\)\]\)/);
  assert.match(accordion, /if \(canViewGroups\.value\) payload\.group = formGroupId\.value \? Number\(formGroupId\.value\) : null;/);
});

test('Steps page shows a Group column and a builder-scoped Group select', () => {
  const page = compiles('pages/admin/system-builder/steps/index.vue');
  assert.match(page, /canViewGroups\.value \? \[\{ key: 'group', label: 'Group'/);
  assert.match(page, /<template #cell-group="\{ item \}">/);
  assert.match(page, /allGroups\.value\.filter\(\(group\) => group\.builder === builderId\)/);
  assert.match(page, /<select\s+id="step-group"\s+v-model="formGroupId"/);
  assert.match(page, /if \(canViewGroups\.value\) \{\s*payload\.group = formGroupId\.value \? Number\(formGroupId\.value\) : null;/);
});
