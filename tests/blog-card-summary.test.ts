// File: /tests/blog-card-summary.test.ts
// #743: the blog card summary is editable in the admin form and shown on /blog/ cards only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('the blog types carry the editable summary and the list card summary', () => {
  const types = read('types/blog.ts');
  assert.match(types, /summary\?: string;/);
  assert.match(types, /card_summary\?: string;/);
});

test('the service sends the trimmed summary with a post', () => {
  const service = read('composables/useBlogService.ts');
  assert.match(service, /payload\.summary !== undefined[\s\S]{0,80}formData\.append\('summary', payload\.summary\.trim\(\)\)/);
});

test('the admin form loads, resets and saves the summary with a 160 character limit', () => {
  const form = read('features/admin/blog/posts/composables/useBlogPostForm.ts');
  assert.match(form, /const formSummary = ref\(''\)/);
  assert.match(form, /formSummary\.value = ''/);
  assert.match(form, /formSummary\.value = post\.summary \|\| ''/);
  assert.match(form, /summary: formSummary\.value/);
  assert.match(form, /^\s+formSummary,$/m);

  const modal = read('components/admin/blog/BlogPostFormModal.vue');
  assert.match(modal, /v-model="formSummary"/);
  assert.match(modal, /:maxlength="BLOG_SUMMARY_MAX_LENGTH"/);
  assert.match(modal, /formSummary\.length\s*\}\}\/\{\{\s*BLOG_SUMMARY_MAX_LENGTH/);
  assert.match(read('utils/blogPost.ts'), /BLOG_SUMMARY_MAX_LENGTH = 160/);
});

test('the admin view modal shows the summary', () => {
  assert.match(read('components/admin/blog/BlogPostViewModal.vue'), /v-if="post\.summary"[\s\S]{0,400}\{\{ post\.summary \}\}/);
});

test('the /blog/ card shows the card summary in at most three lines, and the post page does not', () => {
  const list = read('pages/blog/index.vue');
  assert.match(list, /<p\s+v-if="post\.card_summary"\s+class="text-sm leading-5 text-muted-foreground line-clamp-3"/);
  assert.match(list, /decodeHtmlEntities\(post\.card_summary\)/);

  const detail = read('pages/blog/[slug].vue');
  assert.doesNotMatch(detail, /card_summary/);
  assert.doesNotMatch(detail, /post\.value\??\.summary/);
});
