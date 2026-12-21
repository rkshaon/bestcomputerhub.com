// File: /tests/signup-page.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';

test('pages/signup.vue compiles cleanly, mirrors login two-column design, reuses round logo, and preserves signup logic', () => {
  const logoPath = resolve('public/bch-round-transparent-logo.png');
  assert.equal(existsSync(logoPath), true, 'Expected public/bch-round-transparent-logo.png to exist');

  const signupSource = readFileSync(resolve('pages/signup.vue'), 'utf8');
  const loginSource = readFileSync(resolve('pages/login.vue'), 'utf8');

  const parsed = parse(signupSource);
  assert.ok(parsed.descriptor.template, 'pages/signup.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/signup.vue',
    id: 'pages/signup.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Consistent two-column shell and round logo asset with /login
  assert.match(signupSource, /overflow-x-hidden/);
  assert.match(signupSource, /grid grid-cols-1 md:grid-cols-12/);
  assert.match(signupSource, /md:col-span-5 lg:col-span-6/);
  assert.match(signupSource, /md:col-span-7 lg:col-span-6/);
  assert.match(signupSource, /src="\/bch-round-transparent-logo\.png"/);
  assert.match(loginSource, /src="\/bch-round-transparent-logo\.png"/);
  assert.match(signupSource, /aspect-square object-contain/);
  assert.match(signupSource, /bg-card text-card-foreground border border-border/);
  assert.match(signupSource, /dark:/);

  // Preserved signup fields in order and bindings
  const firstIdx = signupSource.indexOf('v-model="firstName"');
  const middleIdx = signupSource.indexOf('v-model="middleName"');
  const lastIdx = signupSource.indexOf('v-model="lastName"');
  const emailIdx = signupSource.indexOf('v-model="email"');
  const phoneIdx = signupSource.indexOf('v-model="phone"');
  const passwordIdx = signupSource.indexOf('v-model="password"');
  const confirmIdx = signupSource.indexOf('v-model="confirmPassword"');
  assert.ok(
    firstIdx !== -1 &&
      firstIdx < middleIdx &&
      middleIdx < lastIdx &&
      lastIdx < emailIdx &&
      emailIdx < phoneIdx &&
      phoneIdx < passwordIdx &&
      passwordIdx < confirmIdx,
    'All signup fields must appear in their original order'
  );

  // Preserved logic, states, visibility toggles, and links
  assert.match(signupSource, /@submit\.prevent="handleSignUp"/);
  assert.match(signupSource, /await authStore\.signUp\(/);
  assert.match(signupSource, /v-if="isSuccess"/);
  assert.match(signupSource, /v-if="error"/);
  assert.match(signupSource, /:type="showPassword \? 'text' : 'password'"/);
  assert.match(signupSource, /:type="showConfirmPassword \? 'text' : 'password'"/);
  assert.match(signupSource, /to="\/terms\/"/);
  assert.match(signupSource, /to="\/privacy-policy\/"/);
  assert.match(signupSource, /['"]\/login\/['"]/);
});
