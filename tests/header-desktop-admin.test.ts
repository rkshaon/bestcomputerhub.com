// File: /tests/header-desktop-admin.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';

test('Header.vue restores desktop Admin button, removes unreachable sm:hidden fallback, and preserves mobile Admin button', () => {
  const source = readFileSync(resolve('components/layout/Header.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, 'Header.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'components/layout/Header.vue',
    id: 'components/layout/Header.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Shared super-admin visibility condition
  assert.match(
    source,
    /const isSuperAdmin = computed\(\(\) => \{\s*return authStore\.isLoggedIn && authStore\.isAdmin;\s*\}\);/
  );

  // Mobile row 1 preserved
  const mobileRowStart = source.indexOf('<!-- Mobile Row 1 (< md):');
  const mobileRowEnd = source.indexOf('<!-- Mobile Row 2 (< md):');
  assert.ok(mobileRowStart !== -1 && mobileRowEnd > mobileRowStart);
  const mobileRow = source.slice(mobileRowStart, mobileRowEnd);
  assert.match(
    mobileRow,
    /<NuxtLink[\s\S]*?v-if="isSuperAdmin"[\s\S]*?to="\/admin"[\s\S]*?title="Admin Panel"[\s\S]*?aria-label="Admin Panel"[\s\S]*?>[\s\S]*?<ShieldCheck class="w-5 h-5" \/>[\s\S]*?<\/NuxtLink>/
  );
  assert.ok(mobileRow.indexOf('to="/admin"') < mobileRow.indexOf('<!-- Shopping Bag -->'));

  // Desktop row checks
  const desktopRowStart = source.indexOf('<!-- Desktop Main Row (md: and up):');
  const navStart = source.indexOf('<!-- Category Navigation Row -->');
  assert.ok(desktopRowStart !== -1 && navStart > desktopRowStart);
  const desktopRow = source.slice(desktopRowStart, navStart);

  // Strip HTML comments to verify the desktop Admin link is genuinely active in DOM
  const desktopWithoutComments = desktopRow.replace(/<!--[\s\S]*?-->/g, '');
  const desktopAdminMatches = desktopWithoutComments.match(/to="\/admin"/g) || [];
  assert.equal(desktopAdminMatches.length, 1, 'Desktop row must have exactly one active /admin link');

  assert.match(
    desktopWithoutComments,
    /<NuxtLink[\s\S]*?v-if="isSuperAdmin"[\s\S]*?to="\/admin"[\s\S]*?h-\[30px\] px-3 rounded-xl[\s\S]*?title="Admin Panel"[\s\S]*?aria-label="Admin Panel"[\s\S]*?>[\s\S]*?<ShieldCheck class="w-4 h-4 text-header-foreground shrink-0" \/>[\s\S]*?<span class="hidden lg:inline">Admin<\/span>[\s\S]*?<\/NuxtLink>/
  );

  // Obsolete sm:hidden fallback removed
  assert.doesNotMatch(desktopRow, /Mobile Admin Panel Button/);
  assert.doesNotMatch(desktopRow, /sm:hidden/);

  // Minimal md-only spacing adjustments while keeping lg+ unchanged
  assert.match(desktopRow, /md:gap-3 lg:gap-6/);
  assert.match(desktopRow, /h-9 lg:h-11 w-auto max-w-\[150px\] lg:max-w-\[200px\]/);
  assert.match(desktopRow, /sm:gap-1\.5 lg:gap-2/);
});
