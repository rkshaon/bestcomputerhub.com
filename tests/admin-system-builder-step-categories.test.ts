// File: /tests/admin-system-builder-step-categories.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';

test('/pages/admin/system-builder/step-categories/index.vue compiles cleanly and satisfies RBAC, lookup gating, CRUD, and reorder contracts', () => {
  const source = readFileSync(
    resolve('pages/admin/system-builder/step-categories/index.vue'),
    'utf8'
  );
  const parsed = parse(source);

  assert.ok(parsed.descriptor.template, 'Step Categories page must contain a <template> block');
  assert.ok(parsed.descriptor.scriptSetup, 'Step Categories page must contain a <script setup> block');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/system-builder/step-categories/index.vue',
    id: 'pages/admin/system-builder/step-categories/index.vue'
  });
  assert.equal(compiled.errors.length, 0, `Template compilation errors: ${compiled.errors.join(', ')}`);

  // Layout and SEO conventions
  assert.match(source, /definePageMeta\(\{\s*layout:\s*false\s*\}\)/);
  assert.match(source, /<NuxtLayout name="admin">/);
  assert.match(source, /robots:\s*'noindex,\s*nofollow'/);
  assert.doesNotMatch(source, /window\.(confirm|alert|prompt)/);

  // 6 independent RBAC checks via centralized useAdminPermissions()
  assert.match(source, /useAdminPermissions\(\)/);
  assert.match(source, /const PERM_VIEW = 'system_builder_api\.view_builderstepcategory';/);
  assert.match(source, /const PERM_ADD = 'system_builder_api\.add_builderstepcategory';/);
  assert.match(source, /const PERM_CHANGE = 'system_builder_api\.change_builderstepcategory';/);
  assert.match(source, /const PERM_DELETE = 'system_builder_api\.delete_builderstepcategory';/);
  assert.match(source, /const PERM_VIEW_STEP = 'system_builder_api\.view_builderstep';/);
  assert.match(source, /const PERM_VIEW_CATEGORY = 'category_api\.category_view';/);

  // Independent gating BEFORE calling getBuilderSteps or getCategoriesList (prevents 403 and mock fallback)
  assert.match(
    source,
    /fetcher:\s*async \(\{ page \}\) => \{\s*if \(!canViewSteps\.value\) \{\s*return \{ count: 0, next: null, previous: null, results: \[\] \};\s*\}/
  );
  assert.match(
    source,
    /fetcher:\s*async \(\{ page, search \}\) => \{\s*if \(!canViewCategories\.value\) \{\s*return \{ count: 0, next: null, previous: null, results: \[\] \};\s*\}/
  );
  assert.match(source, /if \(!canViewSteps\.value\) return;\s*if \(stepPagination\.items\.value\.length === 0/);
  assert.match(
    source,
    /if \(!canViewCategories\.value\) return;\s*if \(categoryPagination\.items\.value\.length === 0/
  );
  assert.match(source, /if \(!canViewSteps\.value && selectedStepId\.value === null\)/);

  // Shared UI & paginated pickers (no large arbitrary page_size fetch)
  assert.match(source, /useSystemBuilderService\(\)/);
  assert.match(source, /useCategoryService\(\)/);
  assert.match(source, /useInfinitePagination<BuilderStep>/);
  assert.match(source, /useInfinitePagination<Category>/);
  assert.match(source, /page_size:\s*10/);
  assert.match(source, /<UiInfiniteScroll/);
  assert.match(source, /<UiTable[\s\S]*:columns="tableColumns"[\s\S]*:data="mappings"/);
  assert.match(source, /<UiPagination/);
  assert.match(source, /<UiAdminModal/);
  assert.match(source, /const ALLOWED_PAGE_SIZES = \[5, 10, 25, 50, 100, 1000\] as const;/);

  // Only documented query parameters passed to getBuilderStepCategories
  const fetchSection = source.slice(
    source.indexOf('const fetchMappings = async () =>'),
    source.indexOf('const handleSelectToolbarStep =')
  );
  assert.match(fetchSection, /builderService\.getBuilderStepCategories\(params\)/);
  assert.match(fetchSection, /params\.builder_step = selectedStepId\.value/);
  assert.match(fetchSection, /params\.is_active = true/);
  assert.match(fetchSection, /params\.is_active = false/);
  assert.doesNotMatch(fetchSection, /params\.search/);

  // Create vs Edit payloads (builder_step immutable on edit; category gated on edit; no is_active in mutations)
  const submitSection = source.slice(
    source.indexOf('const handleSubmit = async () =>'),
    source.indexOf('const handleDelete = async () =>')
  );
  const createBlock = submitSection.slice(
    submitSection.indexOf('const payload: CreateBuilderStepCategoriesPayload'),
    submitSection.indexOf('await builderService.createBuilderStepCategories(payload)')
  );
  assert.match(createBlock, /builder_step:\s*parsedStepId!/);
  assert.match(createBlock, /categories:\s*formCategoryIds\.value\.map\(Number\)/);
  assert.match(createBlock, /include_descendants:\s*formIncludeDescendants\.value/);
  assert.doesNotMatch(createBlock, /is_active/);

  const editBlock = submitSection.slice(
    submitSection.indexOf('const payload: UpdateBuilderStepCategoryPayload'),
    submitSection.indexOf('await builderService.updateBuilderStepCategory')
  );
  assert.doesNotMatch(editBlock, /\bbuilder_step:/);
  assert.match(editBlock, /if \(canViewCategories\.value && parsedCategoryId !== null\)\s*\{\s*payload\.category = parsedCategoryId;\s*\}/);
  assert.doesNotMatch(editBlock, /is_active/);

  // Preserves entered values on failure (never calls resetForm in catch)
  const submitCatch = submitSection.slice(submitSection.indexOf('} catch (err: unknown) {'));
  assert.doesNotMatch(submitCatch, /resetForm\(/);

  // Soft-delete explanation and non-optimistic delete behavior
  assert.match(source, /soft delete/i);
  const deleteSection = source.slice(
    source.indexOf('const handleDelete = async () =>'),
    source.indexOf('// Drag & drop + accessible Up/Down Reordering handlers')
  );
  assert.match(deleteSection, /await builderService\.deleteBuilderStepCategory\(mapping\.id\)/);
  assert.ok(
    deleteSection.indexOf('await builderService.deleteBuilderStepCategory') <
      deleteSection.indexOf('await fetchMappings()')
  );

  // Reordering safety guards & sequential endpoint usage
  assert.match(source, /if \(!canEditMapping\.value\) return false;/);
  assert.match(source, /if \(selectedStepId\.value === null\) return false;/);
  assert.match(source, /if \(statusFilter\.value !== 'all'\) return false;/);
  assert.match(source, /if \(currentPage\.value !== 1\) return false;/);
  assert.match(source, /if \(totalPages\.value > 1\) return false;/);
  assert.match(source, /if \(mappings\.value\.length !== totalCount\.value\) return false;/);
  assert.match(
    source,
    /await builderService\.reorderBuilderStepCategory\(targetItem\.id,\s*\{\s*display_order:\s*i \+ 1\s*\}\)/
  );
});

test('BuilderStepCategory types expose is_active on the entity and update payload (#204), never on create', () => {
  const typesSource = readFileSync(resolve('types/system-builder.ts'), 'utf8');

  const entityMatch = typesSource.match(/export interface BuilderStepCategory\s*\{([\s\S]*?)\}/);
  assert.ok(entityMatch && entityMatch[1]);
  assert.match(entityMatch[1], /\bis_active:\s*boolean;/);

  const updateMatch = typesSource.match(
    /export interface UpdateBuilderStepCategoryPayload\s*\{([\s\S]*?)\}/
  );
  assert.ok(updateMatch && updateMatch[1]);
  assert.match(updateMatch[1], /\bis_active\?:\s*boolean;/);

  const createMatch = typesSource.match(
    /export interface CreateBuilderStepCategoriesPayload\s*\{([\s\S]*?)\}/
  );
  assert.ok(createMatch && createMatch[1]);
  assert.match(createMatch[1], /\bbuilder_step:\s*number;/);
  assert.match(createMatch[1], /\bcategories:\s*number\[\];/);
  assert.match(createMatch[1], /\binclude_descendants\?:\s*boolean;/);
  assert.doesNotMatch(createMatch[1], /\bis_active\b/);

  const queryMatch = typesSource.match(
    /export interface BuilderStepCategoryQueryParams\s*\{([\s\S]*?)\}/
  );
  assert.ok(queryMatch && queryMatch[1]);
  assert.match(queryMatch[1], /\bbuilder_step\?:\s*number;/);
  assert.match(queryMatch[1], /\bis_active\?:\s*boolean;/);
});

test('Step Category reorder guards, sequential reorder slice, and string->number category ID conversion behave safely', () => {
  const parsePositiveIntOrNull = (value: unknown): number | null => {
    if (value === undefined || value === null || value === '') return null;
    const raw = String(value).trim();
    if (!/^\d+$/.test(raw)) return null;
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  };

  assert.equal(parsePositiveIntOrNull('42'), 42);
  assert.equal(parsePositiveIntOrNull('0'), null);
  assert.equal(parsePositiveIntOrNull('-5'), null);
  assert.equal(parsePositiveIntOrNull('gpu-slug'), null);

  const canReorder = (opts: {
    canEdit: boolean;
    stepId: number | null;
    statusFilter: 'all' | 'active' | 'inactive';
    currentPage: number;
    totalPages: number;
    rowCount: number;
    totalCount: number;
  }) => {
    if (!opts.canEdit) return false;
    if (opts.stepId === null) return false;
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
      stepId: 7,
      statusFilter: 'all',
      currentPage: 1,
      totalPages: 1,
      rowCount: 3,
      totalCount: 3
    }),
    true
  );
  assert.equal(
    canReorder({
      canEdit: false,
      stepId: 7,
      statusFilter: 'all',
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
      stepId: null,
      statusFilter: 'all',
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
      stepId: 7,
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
      stepId: 7,
      statusFilter: 'all',
      currentPage: 2,
      totalPages: 2,
      rowCount: 4,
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
        { id: 101, display_order: 1 },
        { id: 102, display_order: 2 },
        { id: 103, display_order: 3 }
      ],
      [101, 103, 102]
    ),
    [
      { id: 103, display_order: 2 },
      { id: 102, display_order: 3 }
    ]
  );
});
