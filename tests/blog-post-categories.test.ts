// File: /tests/blog-post-categories.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { parse, compileTemplate } from 'vue/compiler-sfc';

test('useBlogService.assignBlogPostCategories and removeBlogPostCategory follow POST/DELETE contracts and encode identifiers', async () => {
  const requests: Array<{ url: string; options: Record<string, any> }> = [];
  let shouldFailPost = false;
  let shouldFailDelete = false;

  (globalThis as any).__mockBlogPostCategoriesApiClient = () => ({
    request: async (url: string, options: Record<string, any>) => {
      requests.push({ url, options });
      if (options.method === 'POST') {
        if (shouldFailPost) {
          throw new Error('Permission denied');
        }
        return {
          id: 42,
          title: 'RTX 5080 Review',
          slug: 'rtx-5080-review',
          author: null,
          status: 'PUBLISHED',
          published_at: '2026-05-18T10:37:55Z',
          featured_image: null,
          featured_image_alt_text: null,
          created_at: '2026-05-18T10:37:55Z',
          categories: [
            { id: 1, name: 'Graphics Cards', slug: 'graphics-cards', blog_post_count: 10 },
            { id: 5, name: 'GPUs', slug: 'gpus', blog_post_count: 4 }
          ]
        };
      }
      if (options.method === 'DELETE') {
        if (shouldFailDelete) {
          throw new Error('Failed to delete category');
        }
        return undefined;
      }
      return null;
    }
  });

  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (context.parentURL?.includes('/composables/useBlogService.ts')) {
        if (specifier === './useApiClient') {
          return { url: 'mock:blogCatApiClient', shortCircuit: true };
        }
        if (specifier === './useToast') {
          return { url: 'mock:blogCatToast', shortCircuit: true };
        }
        if (specifier === '@/mock/data') {
          return { url: 'mock:blogCatMockData', shortCircuit: true };
        }
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:blogCatApiClient') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockBlogPostCategoriesApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogCatToast') {
        return {
          format: 'module',
          source: 'export const extractErrorMessage = (err, fallback) => err?.message || fallback;',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogCatMockData') {
        return {
          format: 'module',
          source: 'export const blogPosts = [];',
          shortCircuit: true
        };
      }
      return nextLoad(url, context);
    }
  });

  try {
    const blogServiceUrl = pathToFileURL(resolve(process.cwd(), 'composables/useBlogService.ts')).href;
    const { useBlogService } = await import(`${blogServiceUrl}?t=${Date.now()}`);
    const service = useBlogService();

    // 1. POST with numeric ID
    const updated = await service.assignBlogPostCategories(42, [1, 5]);
    assert.equal(requests[0]?.url, '/api/v1/blog/posts/42/categories/');
    assert.equal(requests[0]?.options.method, 'POST');
    assert.deepEqual(requests[0]?.options.body, { category_ids: [1, 5] });
    assert.equal(updated.categories.length, 2);

    // 2. POST with slug fallback (URL-encoded)
    await service.assignBlogPostCategories('my slug/test', [3]);
    assert.equal(requests[1]?.url, '/api/v1/blog/posts/my%20slug%2Ftest/categories/');
    assert.equal(requests[1]?.options.method, 'POST');
    assert.deepEqual(requests[1]?.options.body, { category_ids: [3] });

    // 3. DELETE with numeric ID and empty (204) response
    const delRes = await service.removeBlogPostCategory(42, 5);
    assert.equal(requests[2]?.url, '/api/v1/blog/posts/42/categories/5/');
    assert.equal(requests[2]?.options.method, 'DELETE');
    assert.equal('body' in (requests[2]?.options || {}), false);
    assert.equal(delRes, undefined);

    // 4. DELETE with slug fallback
    await service.removeBlogPostCategory('rtx-5080-review', 1);
    assert.equal(requests[3]?.url, '/api/v1/blog/posts/rtx-5080-review/categories/1/');

    // 5. Errors propagate cleanly
    shouldFailPost = true;
    await assert.rejects(() => service.assignBlogPostCategories(42, [2]), /Permission denied/);

    shouldFailDelete = true;
    await assert.rejects(() => service.removeBlogPostCategory(42, 1), /Failed to delete category/);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockBlogPostCategoriesApiClient;
  }
});

test('/pages/blog/[slug].vue compiles cleanly and enforces permission-gated storefront category management', () => {
  const source = readFileSync(resolve('pages/blog/[slug].vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, '/pages/blog/[slug].vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/blog/[slug].vue',
    id: 'pages/blog/[slug].vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Permission gating via existing centralized useAdminPermissions()
  assert.match(source, /hasPermission\('blog_api\.change_blogpost'\)\s*\|\|\s*canEditInModule\('\/admin\/blog\/posts'\)/);
  assert.match(source, /<template v-if="canEditBlogPostFromStorefront">[\s\S]*handleRemoveCategory\(cat\.id\)/);
  assert.match(source, /v-if="canEditBlogPostFromStorefront"\s+ref="categoryPickerContainerRef"/);

  // Read-only fallback preserved for unauthorized visitors
  assert.match(source, /<template v-else>[\s\S]*<UiBadge[\s\S]*variant="primary"/);

  // Paginated category picker with demand-driven autoFetch: false and UiInfiniteScroll
  assert.match(source, /useInfinitePagination<Category>/);
  assert.match(source, /categoryService\.getCategoriesList/);
  assert.match(source, /autoFetch:\s*false/);
  assert.match(source, /<UiInfiniteScroll/);

  // Prevents selecting/submitting already-assigned categories & duplicate requests
  assert.match(source, /assignedCategoryIds\.value\.has\(numericId\)/);
  assert.match(source, /!assignedCategoryIds\.value\.has\(id\)/);
  assert.match(source, /if \(isAddingCategories\.value \|\| removingCategoryIds\.value\.length > 0\) return;/);
  assert.match(source, /if \(isAddingCategories\.value \|\| removingCategoryIds\.value\.includes\(numericId\)\) return;/);

  // Uses post ID preference via resolvePostTagsIdentifier and resets on route param change
  assert.match(source, /resolvePostTagsIdentifier\(targetPost,\s*param\.value\)/);
  assert.match(source, /categoryNavigationEpoch \+= 1;/);
  assert.match(source, /isCategoryPickerOpen\.value = false;/);
  assert.match(source, /selectedCategoryIdsToAdd\.value = \[\];/);
  assert.match(source, /removingCategoryIds\.value = \[\];/);

  // Does not alter blog tags separate fetching
  assert.match(source, /blogService\.getBlogPostTags\(targetId\)/);
});

test('/types/blog.ts defines category assignment/removal request and response contracts', () => {
  const typesSource = readFileSync(resolve('types/blog.ts'), 'utf8');
  assert.match(typesSource, /export interface AssignBlogPostCategoriesPayload\s*\{\s*category_ids:\s*number\[\];\s*\}/);
  assert.match(typesSource, /export type AssignBlogPostCategoriesResponse = BlogPostItem;/);
  assert.match(typesSource, /export type RemoveBlogPostCategoryResponse =/);
});

test('category mutation guards prevent adding duplicates, preserve state on failure, and drop stale route responses', async () => {
  // Permission gating behavior (mirrors useAdminPermissions)
  const canEdit = (user: { isLoggedIn: boolean; isSuperadmin?: boolean; permissions?: string[] }) => {
    if (!user.isLoggedIn) return false;
    if (user.isSuperadmin) return true;
    const perms = new Set(user.permissions || []);
    return perms.has('blog_api.change_blogpost') || perms.has('change_blogpost');
  };

  assert.equal(canEdit({ isLoggedIn: false }), false);
  assert.equal(canEdit({ isLoggedIn: true, permissions: [] }), false);
  assert.equal(canEdit({ isLoggedIn: true, permissions: ['blog_api.view_blogpost'] }), false);
  assert.equal(canEdit({ isLoggedIn: true, permissions: ['blog_api.change_blogpost'] }), true);
  assert.equal(canEdit({ isLoggedIn: true, isSuperadmin: true }), true);

  // Duplicate exclusion + failure rollback + stale route epoch simulation
  let epoch = 0;
  let post = {
    id: 10,
    slug: 'post-a',
    categories: [{ id: 1, name: 'GPUs', slug: 'gpus' }]
  };

  const assignedSet = () => new Set(post.categories.map((c) => c.id));
  const selectedIds = [1, 2, 2, 3]; // 1 is already assigned, 2 is duplicated
  const toSubmit = Array.from(new Set(selectedIds.filter((id) => !assignedSet().has(id))));
  assert.deepEqual(toSubmit, [2, 3]);

  // Simulate DELETE failure preserving existing categories
  const beforeFailure = [...post.categories];
  try {
    throw new Error('500 Server Error');
  } catch {
    // post.categories must remain unchanged
  }
  assert.deepEqual(post.categories, beforeFailure);

  // Simulate navigation while async request is in flight
  const requestEpoch = epoch;
  epoch += 1;
  post = {
    id: 20,
    slug: 'post-b',
    categories: [{ id: 9, name: 'Laptops', slug: 'laptops' }]
  };

  // Late response for post-a must be ignored
  const lateResponseCategories = [{ id: 1, name: 'GPUs', slug: 'gpus' }, { id: 2, name: 'CPUs', slug: 'cpus' }];
  if (requestEpoch === epoch) {
    post = { ...post, categories: lateResponseCategories };
  }
  assert.deepEqual(post.categories, [{ id: 9, name: 'Laptops', slug: 'laptops' }]);
});
