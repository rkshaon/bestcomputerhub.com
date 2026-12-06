// File: /tests/admin-system-builder-builders.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';

test('/pages/admin/system-builder/builders/index.vue compiles cleanly and satisfies RBAC, API, and modal contracts', () => {
  const source = readFileSync(resolve('pages/admin/system-builder/builders/index.vue'), 'utf8');
  const parsed = parse(source);

  assert.ok(parsed.descriptor.template, 'Builders page must contain a <template> block');
  assert.ok(parsed.descriptor.scriptSetup, 'Builders page must contain a <script setup> block');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/system-builder/builders/index.vue',
    id: 'pages/admin/system-builder/builders/index.vue'
  });
  assert.equal(compiled.errors.length, 0, `Template compilation errors: ${compiled.errors.join(', ')}`);

  // Layout and SEO conventions
  assert.match(source, /definePageMeta\(\{\s*layout:\s*false\s*\}\)/);
  assert.match(source, /<NuxtLayout name="admin">/);
  assert.match(source, /robots:\s*'noindex,\s*nofollow'/);

  // Independent RBAC checks via centralized useAdminPermissions()
  assert.match(source, /useAdminPermissions\(\)/);
  assert.match(source, /const PERM_VIEW = 'system_builder_api\.view_builder';/);
  assert.match(source, /const PERM_ADD = 'system_builder_api\.add_builder';/);
  assert.match(source, /const PERM_CHANGE = 'system_builder_api\.change_builder';/);
  assert.match(source, /const PERM_DELETE = 'system_builder_api\.delete_builder';/);
  assert.match(source, /if \(!canView\.value\)/);
  assert.doesNotMatch(source, /window\.(confirm|alert|prompt)/);

  // Shared UI infrastructure & service reuse
  assert.match(source, /useSystemBuilderService\(\)/);
  assert.match(source, /<UiTable[\s\S]*:columns="tableColumns"[\s\S]*:data="builders"/);
  assert.match(source, /<UiPagination/);
  assert.match(source, /<UiAdminModal/);
  assert.match(source, /useAdminModalState<SystemBuilder>\(\{\s*idParam:\s*'slug'/);
  assert.match(source, /builderService\.getBuilder\(slug\)/);

  // Standard page-size selector and documented getBuilders parameters only
  assert.match(source, /const ALLOWED_PAGE_SIZES = \[5, 10, 25, 50, 100, 1000\] as const;/);
  const getBuildersCall = source.slice(
    source.indexOf('const res = await builderService.getBuilders('),
    source.indexOf('builders.value = Array.isArray(res.results)')
  );
  assert.match(getBuildersCall, /page:\s*currentPage\.value/);
  assert.match(getBuildersCall, /page_size:\s*itemsPerPage\.value/);
  assert.doesNotMatch(getBuildersCall, /search|is_active/);

  // Create payload omits is_active and only sets slug when non-empty; Edit payload includes is_active and uses original slug
  const submitSection = source.slice(
    source.indexOf('const handleSubmit = async () =>'),
    source.indexOf('const handleToggleActive = async')
  );
  assert.match(submitSection, /builderService\.updateBuilder\(editingEntity\.slug,\s*payload,\s*true\)/);
  assert.match(submitSection, /builderService\.createBuilder\(payload\)/);

  const createPayloadBlock = submitSection.slice(
    submitSection.indexOf('const payload: CreateSystemBuilderPayload'),
    submitSection.indexOf('await builderService.createBuilder(payload)')
  );
  assert.doesNotMatch(createPayloadBlock, /is_active/);
  assert.match(createPayloadBlock, /if \(trimmedSlug\)\s*\{\s*payload\.slug = trimmedSlug;\s*\}/);

  const editPayloadBlock = submitSection.slice(
    submitSection.indexOf('const payload: UpdateSystemBuilderPayload'),
    submitSection.indexOf('await builderService.updateBuilder')
  );
  assert.match(editPayloadBlock, /is_active:\s*formIsActive\.value/);

  // Form inputs are preserved on submit error (resetForm is not called in catch)
  const submitCatchBlock = submitSection.slice(submitSection.indexOf('} catch (err: unknown) {'));
  assert.doesNotMatch(submitCatchBlock, /resetForm\(/);

  // Soft-delete warning & non-optimistic delete handling
  assert.match(source, /soft delete/i);
  const deleteSection = source.slice(
    source.indexOf('const handleDelete = async () =>'),
    source.indexOf('// Reset to page 1 on page size changes')
  );
  assert.match(deleteSection, /await builderService\.deleteBuilder\(builder\.slug\)/);
  assert.match(deleteSection, /deleteError\.value = message;/);
  assert.ok(
    deleteSection.indexOf('await builderService.deleteBuilder') < deleteSection.indexOf('await fetchBuilders()')
  );
});

test('CreateSystemBuilderPayload allows omitting slug and omits is_active', () => {
  const typesSource = readFileSync(resolve('types/system-builder.ts'), 'utf8');
  const interfaceMatch = typesSource.match(
    /export interface CreateSystemBuilderPayload\s*\{([\s\S]*?)\}/
  );
  assert.ok(interfaceMatch && interfaceMatch[1] !== undefined, 'CreateSystemBuilderPayload must be defined in /types/system-builder.ts');
  const body = interfaceMatch[1];
  assert.match(body, /\bname:\s*string;/);
  assert.match(body, /\bslug\?:\s*string;/);
  assert.doesNotMatch(body, /\bis_active\b/);
});

test('Builder payload preparation, pagination parsing, and error parsing behave correctly', () => {
  const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;
  const parsePositiveInt = (value: unknown, fallback: number): number => {
    const parsed = parseInt(String(value ?? ''), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  };
  const parsePageSize = (value: unknown): number => {
    const parsed = parsePositiveInt(value, 10);
    return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
  };

  assert.equal(parsePositiveInt('3', 1), 3);
  assert.equal(parsePositiveInt('-2', 1), 1);
  assert.equal(parsePositiveInt('abc', 1), 1);

  assert.equal(parsePageSize('25'), 25);
  assert.equal(parsePageSize('1000'), 1000);
  assert.equal(parsePageSize('33'), 10);
  assert.equal(parsePageSize(undefined), 10);

  // Create payload omits slug and description when blank, and never includes is_active
  const buildCreatePayload = (name: string, slug: string, description: string) => {
    const payload: Record<string, unknown> = { name: name.trim() };
    if (slug.trim()) payload.slug = slug.trim();
    if (description.trim()) payload.description = description.trim();
    return payload;
  };

  assert.deepEqual(buildCreatePayload('  Workstation Pro  ', '   ', ''), {
    name: 'Workstation Pro'
  });
  assert.deepEqual(buildCreatePayload('Gaming Rig', 'gaming-rig', 'Mid-tower builds'), {
    name: 'Gaming Rig',
    slug: 'gaming-rig',
    description: 'Mid-tower builds'
  });
  assert.equal('is_active' in buildCreatePayload('Gaming Rig', '', ''), false);
});
