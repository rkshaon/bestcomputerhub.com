import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../components/admin/email/AdminEmailCampaignForm.vue', import.meta.url), 'utf8');

test('contact lists and templates are loaded across every page', () => {
  assert.match(source, /fetchAllPages\(.*getEmailContactLists\(\{ page, page_size: size \}\)/);
  assert.match(source, /fetchAllPages\(.*getEmailTemplates\(\{ page, page_size: size \}\)/);
  assert.doesNotMatch(source, /page_size: 100/);
});
