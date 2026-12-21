// File: /tests/login-page.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';

test('pages/login.vue compiles cleanly as a responsive two-column layout with round brand logo and preserved auth logic', () => {
  const logoPath = resolve('public/bch-round-transparent-logo.png');
  assert.equal(existsSync(logoPath), true, 'Expected public/bch-round-transparent-logo.png to exist');

  const source = readFileSync(resolve('pages/login.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, 'pages/login.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/login.vue',
    id: 'pages/login.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Two-column responsive grid and overflow safety
  assert.match(source, /overflow-x-hidden/);
  assert.match(source, /grid grid-cols-1 md:grid-cols-12/);
  assert.match(source, /md:col-span-5 lg:col-span-6/);
  assert.match(source, /md:col-span-7 lg:col-span-6/);

  // Existing round logo asset from public/ with preserved aspect ratio
  assert.match(source, /src="\/bch-round-transparent-logo\.png"/);
  assert.match(source, /aspect-square object-contain/);

  // Semantic light & dark theme support
  assert.match(source, /bg-card text-card-foreground border border-border/);
  assert.match(source, /dark:/);

  // Preserved authentication behavior & links
  assert.match(source, /await authStore\.login\(\{ credential: credential\.value\.trim\(\), password: password\.value \}\)/);
  assert.match(source, /useAnalytics\(\)\.trackLogin\('password'\)/);
  assert.match(source, /if \(authStore\.isLoggedIn\)\s*\{\s*navigateTo\(redirectTarget\.value\);/);
  assert.match(source, /@submit\.prevent="handleLogin"/);
  assert.match(source, /:type="showPassword \? 'text' : 'password'"/);
  assert.match(source, /to="\/forgot-password"/);
  assert.match(source, /['"]\/signup\/['"]/);
  assert.match(source, /id="remember"/);
});
