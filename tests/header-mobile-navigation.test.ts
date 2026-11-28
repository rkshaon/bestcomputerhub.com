// File: /tests/header-mobile-navigation.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';

test('HeaderMobileDrawer.vue compiles cleanly without duplicate Admin/Account/Login links or empty bordered wrapper', () => {
  const source = readFileSync(resolve('components/layout/HeaderMobileDrawer.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, 'HeaderMobileDrawer.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'components/layout/HeaderMobileDrawer.vue',
    id: 'components/layout/HeaderMobileDrawer.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Removed duplicate links and empty wrapper
  assert.doesNotMatch(source, /to="\/admin"/);
  assert.doesNotMatch(source, /Admin Panel/);
  assert.doesNotMatch(source, /\/my-account\//);
  assert.doesNotMatch(source, /Hello, Login/);
  assert.doesNotMatch(source, /Secondary Support \/ Corporate Links/);
  assert.doesNotMatch(source, /border-t border-header-border\/50/);

  // Cleaned up unused imports/computed properties
  assert.doesNotMatch(source, /useAuthStore/);
  assert.doesNotMatch(source, /isSuperAdmin/);
  assert.doesNotMatch(source, /ShieldCheck/);
  assert.doesNotMatch(source, /useToast/);
  assert.doesNotMatch(source, /STORE_CONTACT/);

  // Category navigation remains intact
  assert.match(source, /categoryService\.getCategoryUrl\(cat,\s*allCategories\)/);
  assert.match(source, /toggleMobileCategory\(cat\.id\)/);
  assert.match(source, /getSubCategories\(cat\)/);
});

test('Header.vue relocates mobile Admin Panel button before Shopping Bag and preserves desktop navigation without duplicates', () => {
  const source = readFileSync(resolve('components/layout/Header.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, 'Header.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'components/layout/Header.vue',
    id: 'components/layout/Header.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Admin visibility condition uses authStore.isLoggedIn && authStore.isAdmin
  assert.match(source, /const isSuperAdmin = computed\(\(\) => \{\s*return authStore\.isLoggedIn && authStore\.isAdmin;\s*\}\);/);

  // Exactly two /admin links: one in mobile row 1, one in desktop row
  const adminLinks = source.match(/to="\/admin"/g) || [];
  assert.equal(adminLinks.length, 2);

  // Mobile Row 1 has Admin Panel link immediately before Shopping Bag
  const mobileRowStart = source.indexOf('<!-- Mobile Row 1 (< md):');
  const mobileRowEnd = source.indexOf('<!-- Mobile Row 2 (< md):');
  assert.ok(mobileRowStart !== -1 && mobileRowEnd > mobileRowStart);
  const mobileRow = source.slice(mobileRowStart, mobileRowEnd);

  const mobileAdminIdx = mobileRow.indexOf('to="/admin"');
  const mobileBagIdx = mobileRow.indexOf('<!-- Shopping Bag -->');
  assert.ok(mobileAdminIdx !== -1 && mobileBagIdx !== -1 && mobileAdminIdx < mobileBagIdx, 'Mobile Admin link must appear immediately before Shopping Bag');
  assert.match(
    mobileRow,
    /<NuxtLink[\s\S]*?v-if="isSuperAdmin"[\s\S]*?to="\/admin"[\s\S]*?title="Admin Panel"[\s\S]*?aria-label="Admin Panel"[\s\S]*?>[\s\S]*?<ShieldCheck class="w-5 h-5" \/>[\s\S]*?<\/NuxtLink>/
  );

  // Desktop container no longer has the unreachable sm:hidden Mobile Admin button
  const desktopRowStart = source.indexOf('<!-- Desktop Main Row (md: and up):');
  const navStart = source.indexOf('<!-- Category Navigation Row -->');
  assert.ok(desktopRowStart !== -1 && navStart > desktopRowStart);
  const desktopRow = source.slice(desktopRowStart, navStart);

  assert.doesNotMatch(desktopRow, /Mobile Admin Panel Button/);
  assert.doesNotMatch(desktopRow, /class="sm:hidden[^"]*"[\s\S]*?to="\/admin"/);
  assert.match(desktopRow, /to="\/admin"[\s\S]*?<span>Admin<\/span>/);
  assert.match(desktopRow, /:to="authStore\.isLoggedIn \? '\/my-account\/' : '\/login\/'"/);

  // Desktop category navigation and mega menu remain intact
  assert.match(source, /<HeaderMegaMenu/);
});

test('BottomNav.vue continues displaying Account for authenticated users and Login for guests', () => {
  const source = readFileSync(resolve('components/layout/BottomNav.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, 'BottomNav.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'components/layout/BottomNav.vue',
    id: 'components/layout/BottomNav.vue'
  });
  assert.equal(compiled.errors.length, 0);

  assert.match(source, /return authStore\.isLoggedIn \? '\/my-account\/' : '\/login\/';/);
  assert.match(source, /return authStore\.isLoggedIn \? 'Account' : 'Login';/);
});
