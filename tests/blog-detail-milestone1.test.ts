// File: /tests/blog-detail-milestone1.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';
import { normalizeCmsRichTextHtml, sanitizeCmsHtml } from '../utils/cms';

test('blog detail page satisfies Milestone 1 structural, CSS wrapper, mobile clearance, and landmark fixes', () => {
  const blogSource = readFileSync(resolve('pages/blog/[slug].vue'), 'utf8');
  const cssSource = readFileSync(resolve('assets/css/main.css'), 'utf8');
  const defaultLayoutSource = readFileSync(resolve('layouts/default.vue'), 'utf8');

  const parsed = parse(blogSource);
  assert.ok(parsed.descriptor.template, '/pages/blog/[slug].vue must have a template');
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/blog/[slug].vue',
    id: 'pages/blog/[slug].vue'
  });
  assert.equal(compiled.errors.length, 0);

  // 1. .cms-prose wrapper class & CSS selector fix
  assert.match(blogSource, /class="cms-prose max-w-none/);
  assert.match(blogSource, /:class="\['cms-prose-content',\s*fontSizeClass\]"/);
  assert.match(cssSource, /\.cms-prose\s*>\s*\.cms-prose-content\s*>\s*:first-child/);
  assert.match(cssSource, /\.cms-prose\s*>\s*\.cms-prose-content\s*>\s*:last-child/);
  assert.match(cssSource, /\.cms-prose\s+\.cms-table-wrap/);

  // 2. Normalizer integrated after sanitization in tocAndProcessedContent
  assert.match(blogSource, /normalizeCmsRichTextHtml/);

  // 3. Route-scoped mobile header clearance without altering /layouts/default.vue
  assert.match(blogSource, /<div class="bg-background text-foreground pt-5 sm:pt-8 md:pt-0 pb-16 sm:pb-20">/);
  assert.match(defaultLayoutSource, /<main\s+class="flex-grow pt-24 md:pt-0"/);

  // 4. Nested <main> landmark removed from /pages/blog/[slug].vue
  assert.doesNotMatch(blogSource, /<main\b/i);
  assert.doesNotMatch(blogSource, /<\/main>/i);
  assert.match(blogSource, /<div class="lg:col-span-8 xl:col-span-9 min-w-0">/);
});

test('normalizeCmsRichTextHtml strips leading, trailing, and consecutive empty blocks while preserving meaningful content', () => {
  const raw = `
    <p><br></p>
    <p>&nbsp;</p>
    <div><br></div>
    <h2>First Heading</h2>
    <p>Paragraph one.</p>
    <p><br></p>
    <p>&nbsp;</p>
    <p>   </p>
    <p>Paragraph two with&nbsp;non-breaking space and<br>line break.</p>
    <div><p>Nested paragraph</p><p><br></p></div>
    <div><span>&nbsp;</span></div>
    <p><br></p>
    <p>&nbsp;</p>
  `;

  const clean = normalizeCmsRichTextHtml(sanitizeCmsHtml(raw));
  assert.ok(clean.startsWith('<h2>First Heading</h2>'), `Expected heading first, got: ${clean}`);
  assert.ok(clean.endsWith('<div><p>Nested paragraph</p></div>'), `Expected nested div last, got: ${clean}`);
  assert.match(clean, /<p>Paragraph one\.<\/p>\s*<p>Paragraph two with&nbsp;non-breaking space and<br>line break\.<\/p>/);
  assert.doesNotMatch(clean, /<p>(?:<br>|&nbsp;|\s)*<\/p>/i);
});

test('normalizeCmsRichTextHtml preserves paragraphs with images, lists, blockquotes, code blocks, and headings', () => {
  const raw = `
    <p><br></p>
    <p><img src="https://cdn.example.com/photo.jpg" alt="Hardware"></p>
    <ul>
      <li>CPU</li>
      <li><br></li>
      <li>GPU<ul><li>VRAM</li></ul></li>
    </ul>
    <blockquote><p>Quoted benchmark insight</p><p>&nbsp;</p></blockquote>
    <pre><code>line 1\n\nline 2</code></pre>
    <h3>Subheading</h3>
    <p>&nbsp;</p>
  `;

  const clean = normalizeCmsRichTextHtml(sanitizeCmsHtml(raw));
  assert.match(clean, /<p><img[^>]+src="https:\/\/cdn\.example\.com\/photo\.jpg"[^>]*><\/p>/);
  assert.match(clean, /<ul>\s*<li>CPU<\/li>\s*<li>GPU<ul><li>VRAM<\/li><\/ul><\/li>\s*<\/ul>/);
  assert.match(clean, /<blockquote>\s*<p>Quoted benchmark insight<\/p>\s*<\/blockquote>/);
  assert.match(clean, /<pre><code>line 1\n\nline 2<\/code><\/pre>/);
  assert.match(clean, /<h3>Subheading<\/h3>$/);
});

test('normalizeCmsRichTextHtml wraps tables once in overflow-x-auto without double wrapping and preserves cells', () => {
  const raw = `
    <p>Specs below:</p>
    <table>
      <thead>
        <tr><th>Spec</th><th>Value</th><th>Notes</th></tr>
      </thead>
      <tbody>
        <tr><td>Socket</td><td>AM5</td><td></td></tr>
      </tbody>
    </table>
    <div class="overflow-x-auto">
      <table>
        <thead><tr><th>Already</th><th>Wrapped</th></tr></thead>
        <tbody><tr><td>Yes</td><td>Once</td></tr></tbody>
      </table>
    </div>
  `;

  const once = normalizeCmsRichTextHtml(sanitizeCmsHtml(raw));
  const twice = normalizeCmsRichTextHtml(once);

  assert.equal(twice, once, 'Normalization and table wrapping must be idempotent');

  const wrapperClasses = Array.from(once.matchAll(/<div[^>]+class="([^"]+)"[^>]*>\s*<table/g)).map((m) =>
    (m[1] || '').split(/\s+/)
  );
  assert.equal(wrapperClasses.length, 2, 'Expected exactly two single-wrapped table containers');
  for (const classes of wrapperClasses) {
    assert.ok(classes.includes('cms-table-wrap'), 'Wrapper must include cms-table-wrap');
    assert.ok(classes.includes('overflow-x-auto'), 'Wrapper must include overflow-x-auto');
    assert.ok(classes.includes('w-full'), 'Wrapper must include w-full');
  }
  assert.doesNotMatch(once, /cms-table-wrap[^>]*>\s*<div[^>]*cms-table-wrap/);
  assert.match(once, /<td><\/td>/, 'Empty table cells must be preserved to keep column alignment');
});
