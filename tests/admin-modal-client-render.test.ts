// File: /tests/admin-modal-client-render.test.ts
// #222: a modal opened from a link must not be server-rendered (hydration mismatch, broken layout).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';

const path = 'components/ui/UiAdminModal.vue';
const source = readFileSync(resolve(path), 'utf8');

test('UiAdminModal compiles', () => {
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template);
  const compiled = compileTemplate({ source: parsed.descriptor.template.content, filename: path, id: path });
  assert.equal(compiled.errors.length, 0);
});

test('UiAdminModal renders only after it is mounted on the client', () => {
  assert.match(source, /const isMounted = ref\(false\);/);
  assert.match(source, /onMounted\(\(\) => \{\s*isMounted\.value = true;/);
  assert.match(source, /v-if="isMounted && isOpen"/);
});
