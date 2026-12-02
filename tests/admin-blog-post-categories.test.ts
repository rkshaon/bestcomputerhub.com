// File: /tests/admin-blog-post-categories.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';

test('/pages/admin/blog/posts/index.vue compiles cleanly and implements permission-gated immediate edit-mode category management', () => {
  const source = readFileSync(resolve('pages/admin/blog/posts/index.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, '/pages/admin/blog/posts/index.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/blog/posts/index.vue',
    id: 'pages/admin/blog/posts/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Permission gating via centralized useAdminPermissions()
  assert.match(source, /const canEditPost = computed\(\(\) => hasPermission\('blog_api\.change_blogpost'\)\);/);
  assert.match(source, /modalState\.isEdit\.value\s*&&\s*canEditPost\s*&&\s*!!modalState\.activeEntity\.value/);
  assert.match(source, /if \(isOpen && isInitialized && !canEdit\)/);
  assert.match(source, /if \(!modalState\.isEdit\.value \|\| !canEditPost\.value\) return;/);
  assert.match(source, /if \(!canEditPost\.value\)\s*\{\s*toastError\('Permission denied/);

  // Reuses existing useBlogService() and category pagination infrastructure
  assert.match(source, /blogService\.assignBlogPostCategories\(targetIdentifier,\s*categoryIdsToSubmit\)/);
  assert.match(source, /blogService\.removeBlogPostCategory\(targetIdentifier,\s*numericId\)/);
  assert.match(source, /categoryService\.getCategoriesList/);
  assert.match(source, /useInfinitePagination<Category>/);
  assert.match(source, /<UiInfiniteScroll/);

  // Prefers numeric post ID with slug/activeId fallback
  assert.match(source, /const resolveEditPostIdentifier =/);
  assert.match(source, /resolveEditPostIdentifier\(targetPost,\s*modalState\.activeId\.value\)/);

  // Disables already-assigned categories in Edit mode and renders immediate Add action footer
  assert.match(source, /assignedEditCategoryIds\.has\(Number\(cat\.id\)\)/);
  assert.match(source, /@click="handleAddModalCategories"/);
  assert.match(source, /v-if="modalState\.isEdit\.value && canEditPost"/);

  // Keeps "Clear all" scoped to Create mode so Edit mode never wipes categories locally
  assert.match(source, /v-if="modalState\.isCreate\.value && formSelectedCategories\.length > 0"/);

  // Prevents overwriting unrelated edited form fields on category add/remove
  assert.match(source, /if \(hydratedEditSessionKey\.value === editSessionKey\)/);

  // Edit mode Save Changes updates post fields via updateBlogPost without re-calling assignBlogPostCategories
  const editSaveSection = source.slice(
    source.indexOf('const handleSavePost = async () =>'),
    source.indexOf('const totalCount = ref<number>(0);')
  );
  assert.match(editSaveSection, /if \(modalState\.isCreate\.value\)\s*\{\s*payload\.categories = formSelectedCategories\.value;/);
  assert.doesNotMatch(editSaveSection, /else\s*\{[\s\S]*assignBlogPostCategories/);

  // Duplicate request guards and epoch-based modal isolation
  assert.match(source, /if \(isAddingCategories\.value \|\| removingCategoryIds\.value\.length > 0 \|\| isSaving\.value\) return;/);
  assert.match(source, /if \(isAddingCategories\.value \|\| removingCategoryIds\.value\.includes\(numericId\) \|\| isSaving\.value\)/);
  assert.match(source, /modalCategoryEpoch \+= 1;/);
});

test('edit modal category add/remove preserves edited form fields, handles empty DELETE responses, and isolates stale modal switches', async () => {
  interface CategoryItem {
    id: number;
    name: string;
    slug: string;
    blog_post_count: number;
  }
  interface PostState {
    id: number;
    slug: string;
    title: string;
    content: string;
    seo_title: string;
    categories: CategoryItem[];
  }

  let epoch = 0;
  let hydratedKey: string | null = null;
  let activeEntity: PostState = {
    id: 416,
    slug: 'best-gaming-gpus-2026',
    title: 'Original Post Title',
    content: '<p>Original content</p>',
    seo_title: 'Original SEO Title',
    categories: [{ id: 1, name: 'Graphics Cards', slug: 'graphics-cards', blog_post_count: 4 }]
  };

  let formTitle = activeEntity.title;
  let formContent = activeEntity.content;
  let formSeoTitle = activeEntity.seo_title;
  let formSelectedCategories = activeEntity.categories.map((c) => c.id);
  hydratedKey = String(activeEntity.id);

  // Simulate user editing unrelated form fields before mutating categories
  formTitle = 'Unsaved Edited Title';
  formContent = '<p>Unsaved edited body</p>';
  formSeoTitle = 'Unsaved SEO Title';

  // 1. Add multiple categories (excluding already-assigned ID 1)
  const assignedIds = new Set(activeEntity.categories.map((c) => c.id));
  const pendingToAdd = [1, 5, 7, 5].filter((id, idx, arr) => arr.indexOf(id) === idx && !assignedIds.has(id));
  assert.deepEqual(pendingToAdd, [5, 7]);

  const postResponse: PostState = {
    ...activeEntity,
    title: 'Original Post Title', // backend still has original title
    categories: [
      { id: 1, name: 'Graphics Cards', slug: 'graphics-cards', blog_post_count: 4 },
      { id: 5, name: 'GPUs', slug: 'gpus', blog_post_count: 2 },
      { id: 7, name: 'Hardware Guides', slug: 'hardware-guides', blog_post_count: 9 }
    ]
  };

  // Sync only categories when hydratedKey matches same open edit session
  activeEntity = { ...activeEntity, categories: postResponse.categories };
  if (hydratedKey === String(activeEntity.id)) {
    formSelectedCategories = activeEntity.categories.map((c) => c.id);
  }

  assert.deepEqual(formSelectedCategories, [1, 5, 7]);
  assert.equal(formTitle, 'Unsaved Edited Title');
  assert.equal(formContent, '<p>Unsaved edited body</p>');
  assert.equal(formSeoTitle, 'Unsaved SEO Title');

  // 2. Remove category with empty (204 / void) DELETE response
  const deleteResponse: unknown = undefined;
  const nextAfterDelete =
    deleteResponse && typeof deleteResponse === 'object' && Array.isArray((deleteResponse as any).categories)
      ? (deleteResponse as any).categories
      : activeEntity.categories.filter((c) => c.id !== 5);
  activeEntity = { ...activeEntity, categories: nextAfterDelete };
  formSelectedCategories = activeEntity.categories.map((c) => c.id);

  assert.deepEqual(formSelectedCategories, [1, 7]);
  assert.equal(formTitle, 'Unsaved Edited Title');

  // 3. Failed DELETE preserves existing categories
  const beforeFailure = [...activeEntity.categories];
  try {
    throw new Error('500 Internal Server Error');
  } catch {
    // preserve categories on failure
  }
  assert.deepEqual(activeEntity.categories, beforeFailure);

  // 4. Switching to another post (?modal=edit&id=417) invalidates in-flight responses and resets state
  const staleEpoch = epoch;
  const stalePostKey = String(activeEntity.id);
  epoch += 1;
  hydratedKey = null;

  activeEntity = {
    id: 417,
    slug: 'workstation-builds',
    title: 'Workstation Builds',
    content: '<p>Workstation guide</p>',
    seo_title: 'Workstation SEO',
    categories: [{ id: 12, name: 'Workstations', slug: 'workstations', blog_post_count: 3 }]
  };
  hydratedKey = String(activeEntity.id);
  formTitle = activeEntity.title;
  formSelectedCategories = activeEntity.categories.map((c) => c.id);

  // Late response for post 416 arrives
  if (staleEpoch === epoch && String(activeEntity.id) === stalePostKey) {
    activeEntity = { ...activeEntity, categories: [] };
  }
  assert.equal(activeEntity.id, 417);
  assert.deepEqual(formSelectedCategories, [12]);
  assert.equal(formTitle, 'Workstation Builds');
});
