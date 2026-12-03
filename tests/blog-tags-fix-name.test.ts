// File: /tests/blog-tags-fix-name.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';

async function loadBlogServiceModule(mockApiClientFactory: () => any) {
  const { registerHooks } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const path = await import('node:path');

  (globalThis as any).__mockBlogTagFixApiClient = mockApiClientFactory;

  const mockDataUrl = pathToFileURL(path.resolve(process.cwd(), 'mock/data.ts')).href;
  const toastUrl = pathToFileURL(path.resolve(process.cwd(), 'composables/useToast.ts')).href;

  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === './useApiClient' && context.parentURL?.includes('/composables/useBlogService.ts')) {
        return { url: 'mock:useApiClientBlogTagFix', shortCircuit: true };
      }
      if (specifier === './useToast' && context.parentURL?.includes('/composables/useBlogService.ts')) {
        return { url: 'mock:useToastBlogTagFix', shortCircuit: true };
      }
      if (specifier === '@/mock/data') {
        return { url: mockDataUrl, shortCircuit: true };
      }
      if (specifier === toastUrl) {
        return { url: 'mock:useToastBlogTagFix', shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:useApiClientBlogTagFix') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockBlogTagFixApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:useToastBlogTagFix') {
        return {
          format: 'module',
          source: 'export const extractErrorMessage = (_err, fallback) => fallback;',
          shortCircuit: true
        };
      }
      return nextLoad(url, context);
    }
  });

  const blogServiceUrl = pathToFileURL(path.resolve(process.cwd(), 'composables/useBlogService.ts')).href;
  const mod = await import(`${blogServiceUrl}?t=${Date.now()}_${Math.random()}`);

  return {
    mod,
    cleanup: () => {
      hooks.deregister();
      delete (globalThis as any).__mockBlogTagFixApiClient;
    }
  };
}

test('isBlogTagInappropriate detects inappropriate tags and excludes valid tags', async () => {
  const { mod, cleanup } = await loadBlogServiceModule(() => ({
    request: async () => ({})
  }));

  try {
    const { isBlogTagInappropriate } = mod;

    // Inappropriate names (including raw HTML entities, special chars, repeated punctuation, whitespace issues, no alphanumeric)
    assert.equal(isBlogTagInappropriate({ name: '1+ price in bangladesh 6/128' }), true);
    assert.equal(isBlogTagInappropriate({ name: 'Are HDD better than SSD?' }), true);
    assert.equal(isBlogTagInappropriate({ name: 'Best Gaming Headphone &amp; Headsets' }), true);
    assert.equal(isBlogTagInappropriate({ name: 'Tag @home #sale' }), true);
    assert.equal(isBlogTagInappropriate({ name: 'Double--Hyphen' }), true);
    assert.equal(isBlogTagInappropriate({ name: 'Double..Dot' }), true);
    assert.equal(isBlogTagInappropriate({ name: ' leading-space' }), true);
    assert.equal(isBlogTagInappropriate({ name: 'two  spaces' }), true);
    assert.equal(isBlogTagInappropriate({ name: 'Hikvision\u00a0Router' }), true);
    assert.equal(isBlogTagInappropriate({ name: 'lan cable price বাংলাদেশ' }), true);
    assert.equal(isBlogTagInappropriate({ name: '---' }), true);

    // Appropriate names (letters, numbers, spaces, hyphens, meaningful & and .)
    assert.equal(isBlogTagInappropriate({ name: '10000 mah power bank price in bd' }), false);
    assert.equal(isBlogTagInappropriate({ name: '1.5 ton inverter ac price in bangladesh' }), false);
    assert.equal(isBlogTagInappropriate({ name: 'F&D Home Theater' }), false);
    assert.equal(isBlogTagInappropriate({ name: 'huawei tab price in bangladesh . redmi tab price in bangladesh' }), false);
    assert.equal(isBlogTagInappropriate({ name: 'ASUS ROG-Strix 16' }), false);

    // Explicit boolean overrides name heuristic if provided by backend
    assert.equal(isBlogTagInappropriate({ name: 'Clean Name', inappropriate: true }), true);
    assert.equal(isBlogTagInappropriate({ name: 'Dirty? Name!', inappropriate: false }), false);
  } finally {
    cleanup();
  }
});

test('useBlogService.fixBlogTagName posts to /api/v1/blog/tags/{id}/fix-name/ with no payload and returns response', async () => {
  const capturedCalls: Array<{ url: string; options: Record<string, any> }> = [];
  const expectedResponse = {
    id: 4405,
    name: '1 price in bangladesh 6128',
    slug: '1-price-in-bangladesh-6128',
    legacy_id: 14467,
    is_active: true,
    created_at: '2026-09-08T18:40:21.032298Z',
    updated_at: '2026-12-02T15:07:03.165Z',
    created_by: null,
    updated_by: 'admin'
  };

  const { mod, cleanup } = await loadBlogServiceModule(() => ({
    request: async (url: string, options: Record<string, any> = {}) => {
      capturedCalls.push({ url, options: { ...options } });
      return expectedResponse;
    }
  }));

  try {
    const blogService = mod.useBlogService();
    const res = await blogService.fixBlogTagName(4405);

    assert.equal(capturedCalls.length, 1);
    assert.equal(capturedCalls[0]?.url, '/api/v1/blog/tags/4405/fix-name/');
    assert.equal(capturedCalls[0]?.options.method, 'POST');
    assert.equal('body' in (capturedCalls[0]?.options || {}), false, 'fixBlogTagName must not send a request body');
    assert.deepEqual(res, expectedResponse);

    await assert.rejects(() => blogService.fixBlogTagName(''), /Blog tag ID is required/);
  } finally {
    cleanup();
  }
});

test('useBlogService.fixBlogTagName propagates backend errors without mutating shared list loading/error state', async () => {
  const backendErr = Object.assign(new Error('Conflict'), { status: 400, data: { detail: 'Tag name already exists.' } });
  const { mod, cleanup } = await loadBlogServiceModule(() => ({
    request: async () => {
      throw backendErr;
    }
  }));

  try {
    const blogService = mod.useBlogService();
    blogService.errorMsg.value = null;
    blogService.isLoading.value = false;

    await assert.rejects(() => blogService.fixBlogTagName(3849), (err: any) => err === backendErr);
    assert.equal(blogService.errorMsg.value, null);
    assert.equal(blogService.isLoading.value, false);
  } finally {
    cleanup();
  }
});

test('/admin/blog/tags wires Fix Name action with blog_api.change_blogtag permission, duplicate guard, row update, and intact INAPPROPRIATE filter', () => {
  const tagsSource = readFileSync(resolve('pages/admin/blog/tags/index.vue'), 'utf8');
  const parsed = parse(tagsSource);
  assert.ok(parsed.descriptor.template, 'pages/admin/blog/tags/index.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/blog/tags/index.vue',
    id: 'pages/admin/blog/tags/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Permission enforcement: view permission does not grant change permission
  assert.match(tagsSource, /const canEditTag = computed\(\(\) => hasPermission\('blog_api\.change_blogtag'\)\);/);
  assert.match(tagsSource, /if \(!hasPermission\('blog_api\.change_blogtag'\)\) \{[\s\S]*?return;/);

  // Action visibility: only shown when canEditTag && isTagInappropriate(tag)
  assert.match(
    tagsSource,
    /<button[\s\S]*?v-if="canEditTag && isTagInappropriate\(tag\)"[\s\S]*?@click="handleFixTagName\(tag\)"[\s\S]*?:disabled="isFixingTag\(tag\.id\)"[\s\S]*?title="Fix Name"[\s\S]*?aria-label="Fix Name"/
  );

  // Duplicate submission prevention & loading state
  assert.match(tagsSource, /if \(fixingTagIds\.value\[tag\.id\]\) return;/);
  assert.match(tagsSource, /fixingTagIds\.value = \{ \.\.\.fixingTagIds\.value, \[tag\.id\]: true \};/);

  // Updates matching row from returned data without full-page reload or refetching entire list
  assert.match(tagsSource, /const updatedTag = await blogService\.fixBlogTagName\(tag\.id\);/);
  assert.match(tagsSource, /const targetIndex = tagsList\.value\.findIndex\(\(item\) => item\.id === tag\.id\);/);
  assert.match(tagsSource, /tagsList\.value\[targetIndex\] = \{[\s\S]*?\.\.\.updatedTag/);
  assert.doesNotMatch(tagsSource, /window\.location\.reload/);

  // Preserves existing tag data on failure and reports via handleApiError
  assert.match(tagsSource, /handleApiError\(err, 'Failed to fix blog tag name\.'\);/);

  // Existing INAPPROPRIATE filter remains untouched
  assert.match(tagsSource, /id="blog-tags-inappropriate-filter"/);
  assert.match(tagsSource, /<span>INAPPROPRIATE<\/span>/);
});
