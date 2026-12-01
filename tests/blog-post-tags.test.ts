// File: /tests/blog-post-tags.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { parse, compileTemplate } from 'vue/compiler-sfc';

test('useBlogService.getBlogPostTags calls GET /api/v1/blog/posts/{id}/tags/ without mutating singleton refs', async () => {
  const requests: Array<{ url: string; options: Record<string, any> }> = [];
  let shouldFail = false;

  (globalThis as any).__mockBlogPostTagsApiClient = () => ({
    request: async (url: string, options: Record<string, any>) => {
      requests.push({ url, options });
      if (shouldFail) {
        throw new Error('Post tags endpoint unavailable');
      }
      if (url.includes('/999/tags/')) {
        return [];
      }
      return [
        { id: 1, name: 'RTX 5080', slug: 'rtx-5080' },
        { id: 2, name: 'Hardware &amp; Benchmarks', slug: 'hardware-benchmarks' }
      ];
    }
  });

  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (context.parentURL?.includes('/composables/useBlogService.ts')) {
        if (specifier === './useApiClient') {
          return { url: 'mock:blogPostTagsApiClient', shortCircuit: true };
        }
        if (specifier === './useToast') {
          return { url: 'mock:blogPostTagsToast', shortCircuit: true };
        }
        if (specifier === '@/mock/data') {
          return { url: 'mock:blogPostTagsMockData', shortCircuit: true };
        }
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:blogPostTagsApiClient') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockBlogPostTagsApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogPostTagsToast') {
        return {
          format: 'module',
          source: 'export const extractErrorMessage = (err, fallback) => err?.message || fallback;',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogPostTagsMockData') {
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

    assert.equal(service.isLoading.value, false);
    assert.equal(service.errorMsg.value, null);

    // 1. Numeric ID
    const byId = await service.getBlogPostTags(42);
    assert.equal(requests[0]?.url, '/api/v1/blog/posts/42/tags/');
    assert.equal(requests[0]?.options.method, 'GET');
    assert.deepEqual(byId, [
      { id: 1, name: 'RTX 5080', slug: 'rtx-5080' },
      { id: 2, name: 'Hardware &amp; Benchmarks', slug: 'hardware-benchmarks' }
    ]);

    // 2. Slug fallback (encoded cleanly)
    const bySlug = await service.getBlogPostTags('best-gaming-laptop 2026');
    assert.equal(requests[1]?.url, '/api/v1/blog/posts/best-gaming-laptop%202026/tags/');
    assert.equal(requests[1]?.options.method, 'GET');
    assert.equal(bySlug.length, 2);

    // 3. Empty array response
    const emptyTags = await service.getBlogPostTags(999);
    assert.equal(requests[2]?.url, '/api/v1/blog/posts/999/tags/');
    assert.deepEqual(emptyTags, []);

    // 4. Blank identifier short-circuits without issuing a network request
    const blankTags = await service.getBlogPostTags('   ');
    assert.deepEqual(blankTags, []);
    assert.equal(requests.length, 3);

    // 5. Errors propagate cleanly without mutating module-level singleton loading/error refs
    shouldFail = true;
    await assert.rejects(
      () => service.getBlogPostTags(42),
      /Post tags endpoint unavailable/
    );
    assert.equal(service.isLoading.value, false);
    assert.equal(service.errorMsg.value, null);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockBlogPostTagsApiClient;
  }
});

test('/pages/blog/[slug].vue compiles cleanly, fetches tags separately via post ID preference, and prevents stale/error regressions', () => {
  const source = readFileSync(resolve('pages/blog/[slug].vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, '/pages/blog/[slug].vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/blog/[slug].vue',
    id: 'pages/blog/[slug].vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Must NOT depend on post.tags from blog detail response
  assert.doesNotMatch(source, /\bpost\.tags\b/);

  // Must fetch tags separately via blogService.getBlogPostTags after post resolves
  assert.match(source, /import\s+type\s+\{[\s\S]*\bBlogPostTag\b[\s\S]*\}\s+from\s+'@\/types';/);
  assert.match(source, /blogService\.getBlogPostTags\(targetId\)/);
  assert.match(source, /resolvePostTagsIdentifier/);
  assert.match(source, /if\s*\(isLoading\.value\s*\|\|\s*error\.value\s*\|\|\s*!post\.value\)\s*return\s+null;/);

  // Clears stale tags immediately on route/target change and uses requestId race protection
  assert.match(source, /watch\(\s*param,/);
  assert.match(source, /watch\(\s*tagsTargetId,/);
  assert.match(source, /activeTagsRequestId/);
  assert.match(source, /requestId\s*!==\s*activeTagsRequestId\s*\|\|\s*tagsTargetId\.value\s*!==\s*targetId/);
  assert.match(source, /postTags\.value\s*=\s*\[\];/);

  // Template hides section while loading or when empty, and preserves existing tag chip presentation
  assert.match(source, /v-if="!isTagsLoading && postTags\.length > 0"/);
  assert.match(source, /v-for="tag in postTags"/);
  assert.match(source, /#\{\{\s*decodeHtmlEntities\(tag\.name\)\s*\}\}/);
});

test('/types/blog.ts defines BlogPostTag and treats BlogPostItem.tags as optional', () => {
  const typesSource = readFileSync(resolve('types/blog.ts'), 'utf8');
  assert.match(typesSource, /export interface BlogPostTag\s*\{[\s\S]*id:\s*number;[\s\S]*name:\s*string;[\s\S]*slug:\s*string;[\s\S]*\}/);
  assert.match(typesSource, /export interface BlogPostItem\s*\{[\s\S]*tags\?:\s*BlogTag\[\];/);
});

test('identifier resolution prefers post ID over slug and stale-tag race guard discards out-of-order responses', async () => {
  const resolvePostTagsIdentifier = (
    currentPost: { id?: unknown; slug?: unknown } | null | undefined,
    routeSlug: string
  ): number | string | null => {
    if (!currentPost) return null;
    const rawId: unknown = currentPost.id;
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (typeof rawId === 'string' && rawId.trim() !== '') return rawId.trim();
    const postSlug = typeof currentPost.slug === 'string' ? currentPost.slug.trim() : '';
    if (postSlug) return postSlug;
    const normalizedRouteSlug = routeSlug.trim();
    return normalizedRouteSlug || null;
  };

  assert.equal(resolvePostTagsIdentifier({ id: 10, slug: 'post-a' }, 'route-a'), 10);
  assert.equal(resolvePostTagsIdentifier({ id: 0, slug: 'post-zero' }, 'route-zero'), 0);
  assert.equal(resolvePostTagsIdentifier({ id: undefined, slug: 'post-b' }, 'route-b'), 'post-b');
  assert.equal(resolvePostTagsIdentifier({ id: undefined, slug: '' }, 'route-c'), 'route-c');
  assert.equal(resolvePostTagsIdentifier(null, 'route-d'), null);

  // Simulate post A slow tags response arriving after post B already resolved
  let activeRequestId = 0;
  let currentTargetId: number | string | null = 1;
  let postTags: Array<{ id: number; name: string; slug: string }> = [
    { id: 1, name: 'OldTag', slug: 'old-tag' }
  ];

  let resolvePostA!: (tags: Array<{ id: number; name: string; slug: string }>) => void;
  const fetchForTarget = (targetId: number | string) => {
    const requestId = ++activeRequestId;
    postTags = [];
    const promise =
      targetId === 1
        ? new Promise<Array<{ id: number; name: string; slug: string }>>((r) => {
            resolvePostA = r;
          })
        : Promise.resolve([{ id: 2, name: 'PostBTag', slug: 'post-b-tag' }]);

    return promise.then((fetched) => {
      if (requestId !== activeRequestId || currentTargetId !== targetId) {
        return;
      }
      postTags = fetched;
    });
  };

  const reqA = fetchForTarget(1);
  // While loading A, stale tags must already be cleared
  assert.deepEqual(postTags, []);

  // Navigate to post B before A finishes
  currentTargetId = 2;
  await fetchForTarget(2);
  assert.deepEqual(postTags, [{ id: 2, name: 'PostBTag', slug: 'post-b-tag' }]);

  // Now post A resolves late -> must be ignored
  resolvePostA([{ id: 99, name: 'StalePostATag', slug: 'stale-post-a-tag' }]);
  await reqA;
  assert.deepEqual(postTags, [{ id: 2, name: 'PostBTag', slug: 'post-b-tag' }]);
});
