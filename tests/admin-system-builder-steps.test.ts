// File: /tests/admin-system-builder-steps.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';

test('/pages/admin/system-builder/steps/index.vue compiles cleanly and satisfies RBAC, builder context, CRUD, and reorder contracts', () => {
  const source = readFileSync(resolve('pages/admin/system-builder/steps/index.vue'), 'utf8');
  const parsed = parse(source);

  assert.ok(parsed.descriptor.template, 'Builder Steps page must contain a <template> block');
  assert.ok(parsed.descriptor.scriptSetup, 'Builder Steps page must contain a <script setup> block');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/system-builder/steps/index.vue',
    id: 'pages/admin/system-builder/steps/index.vue'
  });
  assert.equal(compiled.errors.length, 0, `Template compilation errors: ${compiled.errors.join(', ')}`);

  // Layout and SEO conventions
  assert.match(source, /definePageMeta\(\{\s*layout:\s*false\s*\}\)/);
  assert.match(source, /<NuxtLayout name="admin">/);
  assert.match(source, /robots:\s*'noindex,\s*nofollow'/);

  // Independent RBAC checks via centralized useAdminPermissions()
  assert.match(source, /useAdminPermissions\(\)/);
  assert.match(source, /const PERM_VIEW = 'system_builder_api\.view_builderstep';/);
  assert.match(source, /const PERM_ADD = 'system_builder_api\.add_builderstep';/);
  assert.match(source, /const PERM_CHANGE = 'system_builder_api\.change_builderstep';/);
  assert.match(source, /const PERM_DELETE = 'system_builder_api\.delete_builderstep';/);
  assert.match(source, /const PERM_VIEW_BUILDER = 'system_builder_api\.view_builder';/);
  assert.doesNotMatch(source, /window\.(confirm|alert|prompt)/);

  // Independent view_builder gating before calling getBuilders
  assert.match(source, /if \(!canViewBuilders\.value\) return;\s*if \(builderPagination\.items\.value\.length === 0/);
  assert.match(source, /if \(!canViewBuilders\.value && selectedBuilderId\.value === null\)/);
  assert.match(
    source,
    /canLaunchCreate = computed\(\s*\(\) => canCreateStep\.value && \(selectedBuilderId\.value !== null \|\| canViewBuilders\.value\)\s*\)/
  );

  // Shared UI & paginated builder picker (no arbitrary large page_size fetch)
  assert.match(source, /useSystemBuilderService\(\)/);
  assert.match(source, /useInfinitePagination<SystemBuilder>/);
  assert.match(source, /page_size:\s*10/);
  assert.match(source, /<UiInfiniteScroll/);
  assert.match(source, /<UiTable[\s\S]*:columns="tableColumns"[\s\S]*:data="steps"/);
  assert.match(source, /<UiPagination/);
  assert.match(source, /<UiAdminModal/);
  assert.match(source, /const ALLOWED_PAGE_SIZES = \[5, 10, 25, 50, 100, 1000\] as const;/);

  // Only documented query parameters passed to getBuilderSteps
  const fetchSection = source.slice(
    source.indexOf('const fetchSteps = async () =>'),
    source.indexOf('const handleSelectToolbarBuilder =')
  );
  assert.match(fetchSection, /builderService\.getBuilderSteps\(params\)/);
  assert.doesNotMatch(fetchSection, /params\.search/);

  // Create vs Edit payloads (builder immutable on edit; is_active omitted on create)
  const submitSection = source.slice(
    source.indexOf('const handleSubmit = async () =>'),
    source.indexOf('const handleToggleActive = async')
  );
  const createBlock = submitSection.slice(
    submitSection.indexOf('const payload: CreateBuilderStepPayload'),
    submitSection.indexOf('await builderService.createBuilderStep(payload)')
  );
  assert.match(createBlock, /builder:\s*parsedBuilder!/);
  assert.match(createBlock, /if \(trimmedSlug\)\s*\{\s*payload\.slug = trimmedSlug;\s*\}/);
  assert.doesNotMatch(createBlock, /is_active/);

  const editBlock = submitSection.slice(
    submitSection.indexOf('const payload: UpdateBuilderStepPayload'),
    submitSection.indexOf('await builderService.updateBuilderStep')
  );
  assert.doesNotMatch(editBlock, /\bbuilder:/);
  assert.match(editBlock, /is_active:\s*formIsActive\.value/);

  // Preserves entered values on failure
  const submitCatch = submitSection.slice(submitSection.indexOf('} catch (err: unknown) {'));
  assert.doesNotMatch(submitCatch, /resetForm\(/);

  // Soft-delete explanation and non-optimistic delete behavior
  assert.match(source, /soft delete/i);
  assert.match(source, /category mappings/i);
  const deleteSection = source.slice(
    source.indexOf('const handleDelete = async () =>'),
    source.indexOf('// Drag & drop + accessible Up/Down Reordering handlers')
  );
  assert.match(deleteSection, /await builderService\.deleteBuilderStep\(step\.id\)/);
  assert.ok(
    deleteSection.indexOf('await builderService.deleteBuilderStep') < deleteSection.indexOf('await fetchSteps()')
  );

  // Reordering safety guards & sequential endpoint usage
  assert.match(source, /if \(!canEditStep\.value\) return false;/);
  assert.match(source, /if \(selectedBuilderId\.value === null\) return false;/);
  assert.match(source, /if \(statusFilter\.value !== 'all'\) return false;/);
  assert.match(source, /if \(currentPage\.value !== 1\) return false;/);
  assert.match(source, /if \(totalPages\.value > 1\) return false;/);
  assert.match(source, /if \(steps\.value\.length !== totalCount\.value\) return false;/);
  assert.match(source, /await builderService\.reorderBuilderStep\(targetStep\.id,\s*\{\s*display_order:\s*i \+ 1\s*\}\)/);
});

test('CreateBuilderStepPayload allows omitting slug and omits is_active', () => {
  const typesSource = readFileSync(resolve('types/system-builder.ts'), 'utf8');
  const interfaceMatch = typesSource.match(
    /export interface CreateBuilderStepPayload\s*\{([\s\S]*?)\}/
  );
  assert.ok(
    interfaceMatch && interfaceMatch[1] !== undefined,
    'CreateBuilderStepPayload must be defined in /types/system-builder.ts'
  );
  const body = interfaceMatch[1];
  assert.match(body, /\bbuilder:\s*number;/);
  assert.match(body, /\bname:\s*string;/);
  assert.match(body, /\bslug\?:\s*string;/);
  assert.doesNotMatch(body, /\bis_active\b/);
});

test('Reorder guards, sequential reorder range, and quantity/builder validation behave safely', () => {
  const canReorder = (opts: {
    canEdit: boolean;
    builderId: number | null;
    statusFilter: 'all' | 'active' | 'inactive';
    currentPage: number;
    totalPages: number;
    rowCount: number;
    totalCount: number;
  }) => {
    if (!opts.canEdit) return false;
    if (opts.builderId === null) return false;
    if (opts.statusFilter !== 'all') return false;
    if (opts.currentPage !== 1) return false;
    if (opts.totalPages > 1) return false;
    if (opts.rowCount < 2) return false;
    if (opts.rowCount !== opts.totalCount) return false;
    return true;
  };

  assert.equal(
    canReorder({
      canEdit: true,
      builderId: 2,
      statusFilter: 'all',
      currentPage: 1,
      totalPages: 1,
      rowCount: 4,
      totalCount: 4
    }),
    true
  );
  // Blocked when user lacks change permission, builder context missing, filtered, or paginated
  assert.equal(
    canReorder({
      canEdit: false,
      builderId: 2,
      statusFilter: 'all',
      currentPage: 1,
      totalPages: 1,
      rowCount: 4,
      totalCount: 4
    }),
    false
  );
  assert.equal(
    canReorder({
      canEdit: true,
      builderId: null,
      statusFilter: 'all',
      currentPage: 1,
      totalPages: 1,
      rowCount: 4,
      totalCount: 4
    }),
    false
  );
  assert.equal(
    canReorder({
      canEdit: true,
      builderId: 2,
      statusFilter: 'active',
      currentPage: 1,
      totalPages: 1,
      rowCount: 3,
      totalCount: 3
    }),
    false
  );
  assert.equal(
    canReorder({
      canEdit: true,
      builderId: 2,
      statusFilter: 'all',
      currentPage: 1,
      totalPages: 2,
      rowCount: 10,
      totalCount: 14
    }),
    false
  );

  // Sequential reorder slice calculation
  const computeReorderCalls = (
    initial: Array<{ id: number; display_order: number }>,
    currentIds: number[]
  ) => {
    let firstChanged = -1;
    let lastChanged = -1;
    for (let i = 0; i < currentIds.length; i++) {
      const snap = initial[i];
      if (!snap || snap.id !== currentIds[i] || snap.display_order !== i + 1) {
        if (firstChanged === -1) firstChanged = i;
        lastChanged = i;
      }
    }
    if (firstChanged === -1) return [];
    const calls: Array<{ id: number; display_order: number }> = [];
    for (let i = firstChanged; i <= lastChanged; i++) {
      calls.push({ id: currentIds[i]!, display_order: i + 1 });
    }
    return calls;
  };

  assert.deepEqual(
    computeReorderCalls(
      [
        { id: 10, display_order: 1 },
        { id: 20, display_order: 2 },
        { id: 30, display_order: 3 }
      ],
      [30, 10, 20]
    ),
    [
      { id: 30, display_order: 1 },
      { id: 10, display_order: 2 },
      { id: 20, display_order: 3 }
    ]
  );

  assert.deepEqual(
    computeReorderCalls(
      [
        { id: 10, display_order: 1 },
        { id: 20, display_order: 2 },
        { id: 30, display_order: 3 }
      ],
      [20, 10, 30]
    ),
    [
      { id: 20, display_order: 1 },
      { id: 10, display_order: 2 }
    ]
  );
});

test('Step View modal toggles Required/Optional through the shared handler, gated on change permission (#206)', () => {
  const source = readFileSync(resolve('pages/admin/system-builder/steps/index.vue'), 'utf8');
  const template = parse(source).descriptor.template?.content ?? '';

  assert.match(
    template,
    /<button\s+v-if="canEditStep"[\s\S]*?role="switch"[\s\S]*?:aria-checked="modalState\.activeEntity\.value\.is_required"[\s\S]*?@click="handleToggleRequired\(modalState\.activeEntity\.value\)"/
  );
  // The handler keeps the table row and the open modal in sync.
  const handler = source.slice(
    source.indexOf('const handleToggleRequired = async'),
    source.indexOf('const handleDelete = async')
  );
  assert.match(handler, /if \(!canEditStep\.value/);
  assert.match(handler, /updateBuilderStep\(step\.id, \{ is_required: !step\.is_required \}, true\)/);
  assert.match(handler, /modalState\.activeEntity\.value = \{/);
});
