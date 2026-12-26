// File: /tests/blog-h1-header-overflow.test.ts
// #735: article bodies must not add H1s, and the header's offscreen measurement container
// must not extend the page width.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { normalizeCmsRichTextHtml } from '../utils/cms';

test('H1 elements in article content become H2 and keep their attributes and children', () => {
  const html = normalizeCmsRichTextHtml(
    '<h1 class="x" id="a">What is <strong>solar</strong>?</h1><p>Text</p><h2>Second</h2><h3>Third</h3>'
  );
  assert.doesNotMatch(html, /<h1/i);
  assert.match(html, /<h2[^>]*class="x"[^>]*>What is <strong>solar<\/strong>\?<\/h2>/);
  assert.match(html, /<h2>Second<\/h2>/);
  assert.match(html, /<h3>Third<\/h3>/);
});

test('content without an H1 is unchanged and empty input stays empty', () => {
  assert.equal(normalizeCmsRichTextHtml('<p>Plain</p>'), '<p>Plain</p>');
  assert.equal(normalizeCmsRichTextHtml(''), '');
  assert.equal(normalizeCmsRichTextHtml(null), '');
});

test('the blog post page still builds its table of contents from H2 and H3', () => {
  const source = readFileSync(resolve('pages/blog/[slug].vue'), 'utf8');
  assert.match(source, /normalizeCmsRichTextHtml\(baseHtml\)/);
  assert.match(source, /<h\(\[23\]\)/);
});

test('the header measurement container is fixed so it cannot widen the page', () => {
  const source = readFileSync(resolve('components/layout/Header.vue'), 'utf8');
  assert.match(source, /class="fixed top-0 left-0 -z-50 pointer-events-none opacity-0 invisible flex items-center flex-nowrap"/);
  assert.doesNotMatch(source, /class="absolute top-0 left-0 -z-50 pointer-events-none opacity-0/);
});
