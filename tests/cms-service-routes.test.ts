// File: /tests/cms-service-routes.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const service = readFileSync(resolve('composables/useCmsService.ts'), 'utf8');
const redirectsPage = readFileSync(resolve('pages/admin/cms/redirects/index.vue'), 'utf8');

test('useCmsService does not call routes the backend does not serve', () => {
  assert.doesNotMatch(service, /\/redirects\/\$\{/, 'redirects are read-only');
  assert.doesNotMatch(service, /'\/api\/v1\/cms\/redirects\/',\s*\{\s*method: 'POST'/);
  assert.doesNotMatch(service, /revisions\/\$\{revisionId\}\/rollback/);
  assert.doesNotMatch(service, /pages\/\$\{pageId\}\/preview\//);
  assert.doesNotMatch(service, /getPageSections|createRedirect|deleteRedirect|previewPage/);
});

test('page rollback posts revision_id to the page rollback route', () => {
  assert.match(service, /pages\/\$\{pageId\}\/rollback\/`, \{\s*method: 'POST',\s*body: \{ revision_id: revisionId \}/);
});

test('page preview issues a token then reads the public preview route', () => {
  assert.match(service, /pages\/\$\{pageId\}\/preview-token\//);
  assert.match(service, /\/api\/v1\/cms\/public\/preview\/\$\{encodeURIComponent\(token\)\}\//);
});

test('document upload sends the file under the backend field name', () => {
  assert.match(service, /formData\.append\('file', payload\.document\)/);
  assert.doesNotMatch(service, /formData\.append\('document'/);
});

test('redirects admin page is read-only', () => {
  assert.doesNotMatch(redirectsPage, /deleteRedirect|openDelete|Trash2|New Redirect/);
});
