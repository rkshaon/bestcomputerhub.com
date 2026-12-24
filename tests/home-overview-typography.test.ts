import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../pages/index.vue', import.meta.url), 'utf8');

test('built-in and CMS overview share one body class constant', () => {
  assert.match(source, /const OVERVIEW_BODY_CLASSES = '/);
  assert.match(source, /:class="OVERVIEW_BODY_CLASSES"\s+v-html="homepageRichText"/);
  assert.match(source, /:class="\[OVERVIEW_BODY_CLASSES, OVERVIEW_HEADING_CLASSES\]"\s+v-html="overviewCmsHtml"/);
});

test('CMS overview heading matches the built-in 26px centered display heading', () => {
  const m = source.match(/const OVERVIEW_HEADING_CLASSES = '([^']*)'/);
  assert.ok(m);
  for (const cls of ['[&_h2]:text-[26px]', '[&_h2]:font-display', '[&_h2]:font-black', '[&_h2]:text-center']) {
    assert.ok((m[1] ?? '').includes(cls), cls);
  }
});

test('CMS overview is sanitized and no longer uses the generic prose renderer', () => {
  assert.ok(source.includes('sanitizeCmsHtml(homeCmsContent.value.overviewHtml'));
  assert.ok(!source.includes('CmsRichTextSection'));
});
