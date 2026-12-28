// File: /tests/footer-mobile-space.test.ts
// #761: the mobile footer only clears the fixed bottom navigation bar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const footer = readFileSync(new URL('../components/layout/Footer.vue', import.meta.url), 'utf8');

test('the footer bottom padding on mobile is 4.5rem plus the safe area, and unchanged from md up', () => {
  assert.match(footer, /pb-\[calc\(4\.5rem_\+_env\(safe-area-inset-bottom,0px\)\)\] md:pb-8/);
  // The old, larger value is gone.
  assert.doesNotMatch(footer, /8\.5rem/);
});
