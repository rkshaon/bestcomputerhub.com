import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../pages/admin/email/index.vue', import.meta.url), 'utf8');

test('campaign filter options are loaded across every page', () => {
  assert.match(source, /fetchAllPages\(.*getEmailCampaigns\(\{ page, page_size: size \}\)/);
  assert.doesNotMatch(source, /getEmailCampaigns\(\{ page_size: 100 \}\)/);
});
