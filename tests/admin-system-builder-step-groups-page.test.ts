// File: /tests/admin-system-builder-step-groups-page.test.ts
// #228: step groups have their own admin page under System Builder.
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

test('service lists groups page by page and reads one group', () => {
  const service = read('composables/useSystemBuilderService.ts');
  assert.match(service, /const getBuilderStepGroupsPage = async \(/);
  assert.match(service, /const getBuilderStepGroup = async \(id: number \| string\)/);
  assert.match(read('types/system-builder.ts'), /export interface BuilderStepGroupQueryParams \{/);
});

test('step groups page: permissions, filters and URL-driven modals', () => {
  const source = compiles('pages/admin/system-builder/step-groups/index.vue');
  for (const perm of ['view', 'add', 'change', 'delete']) {
    assert.match(source, new RegExp(`'system_builder_api\\.${perm}_builderstepgroup'`));
  }
  assert.match(source, /useAdminModalState<BuilderStepGroup>/);
  assert.match(source, /getBuilderStepGroupsPage\(params\)/);
  assert.match(source, /params\.builder = builderFilter\.value/);
  assert.match(source, /params\.is_active = statusFilter\.value === 'active'/);
  assert.match(source, /<UiAdminModal\s+:is-open="isFormOpen"/);
  assert.match(source, /<UiAdminModal\s+:is-open="isViewOpen"/);
  assert.match(source, /<UiAdminModal\s+:is-open="isDeleteOpen"/);
  // Builder is chosen on create only; the update API does not change it.
  assert.doesNotMatch(source, /UpdateBuilderStepGroupPayload = \{[^}]*builder/);
  // View lists the group's steps.
  assert.match(source, /\.filter\(\(step\) => step\.group === group\.id\)/);
});

test('sidebar and admin modules include Step Groups', () => {
  const layout = read('layouts/admin.vue');
  assert.match(layout, /\{ name: 'Step Groups', iconKey: 'LayoutList', href: '\/admin\/system-builder\/step-groups' \}/);
  const permissions = read('composables/useAdminPermissions.ts');
  assert.match(permissions, /route: '\/admin\/system-builder\/step-groups'/);
  assert.match(permissions, /viewPermission: 'system_builder_api\.view_builderstepgroup'/);
});
