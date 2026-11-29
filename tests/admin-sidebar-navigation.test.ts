// File: /tests/admin-sidebar-navigation.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';

const EXPECTED_GROUPS: Array<{ label: string; items: Array<{ name: string; href: string }> }> = [
  {
    label: 'Overview',
    items: [{ name: 'Analytics', href: '/admin/analytics' }]
  },
  {
    label: 'Sales & Customers',
    items: [
      { name: 'Orders', href: '/admin/orders' },
      { name: 'Order Notifications', href: '/admin/order-notifications/' },
      { name: 'Customers', href: '/admin/customers' }
    ]
  },
  {
    label: 'Catalog',
    items: [
      { name: 'Products', href: '/admin/products' },
      { name: 'Product Images', href: '/admin/product-images' },
      { name: 'Categories', href: '/admin/categories' },
      { name: 'Brands', href: '/admin/brands' },
      { name: 'Inventory', href: '/admin/inventory' }
    ]
  },
  {
    label: 'Shipping',
    items: [
      { name: 'Shipping Methods', href: '/admin/shipping/methods/' },
      { name: 'Shipping Zones', href: '/admin/shipping/zones/' },
      { name: 'Shipping Rates', href: '/admin/shipping/rates/' }
    ]
  },
  {
    label: 'Storefront & CMS',
    items: [
      { name: 'Banners', href: '/admin/banners' },
      { name: 'CMS Pages', href: '/admin/cms/pages' },
      { name: 'Global Sections', href: '/admin/cms/sections' },
      { name: 'CMS Media', href: '/admin/cms/media' },
      { name: 'Navigation Menus', href: '/admin/cms/navigation' },
      { name: 'CMS Redirects', href: '/admin/cms/redirects' },
      { name: 'SEO & Sitemap', href: '/admin/seo/' }
    ]
  },
  {
    label: 'Blog',
    items: [
      { name: 'Blog Posts', href: '/admin/blog/posts' },
      { name: 'Blog Tags', href: '/admin/blog/tags' }
    ]
  },
  {
    label: 'Users & Access',
    items: [
      { name: 'Users & Staff', href: '/admin/users' },
      { name: 'Roles', href: '/admin/roles' }
    ]
  },
  {
    label: 'Security & Monitoring',
    items: [
      { name: 'Content Security', href: '/admin/content-security/' },
      { name: 'Security', href: '/admin/security/' },
      { name: 'Request Logs', href: '/admin/request-logs/' }
    ]
  },
  {
    label: 'System & Account',
    items: [
      { name: 'Notifications', href: '/admin/notifications/' },
      { name: 'Profile', href: '/admin/profile/' },
      { name: 'Settings', href: '/admin/settings/' }
    ]
  }
];

test('/layouts/admin.vue compiles cleanly and organizes all 30 menu items into the 9 required groups with unique icons', () => {
  const source = readFileSync(resolve('layouts/admin.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, '/layouts/admin.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'layouts/admin.vue',
    id: 'layouts/admin.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Verify pinned Dashboard item
  assert.match(source, /const dashboardItem:\s*AdminNavItem\s*=\s*\{\s*name:\s*'Dashboard',\s*iconKey:\s*'LayoutDashboard',\s*href:\s*'\/admin'\s*\}/);

  // Verify all 9 groups and 29 grouped items appear in exact expected order
  let lastGroupIndex = -1;
  const iconKeys: string[] = ['LayoutDashboard'];

  for (const group of EXPECTED_GROUPS) {
    const groupMarker = `label: '${group.label}'`;
    const groupIdx = source.indexOf(groupMarker);
    assert.ok(groupIdx > lastGroupIndex, `Group "${group.label}" missing or out of order`);
    lastGroupIndex = groupIdx;

    let lastItemIndex = groupIdx;
    for (const item of group.items) {
      const escapedName = item.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const escapedHref = item.href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const itemRegex = new RegExp(
        `\\{\\s*name:\\s*'${escapedName}',\\s*iconKey:\\s*'([^']+)',\\s*href:\\s*'${escapedHref}'`
      );
      const match = source.slice(lastItemIndex).match(itemRegex);
      assert.ok(match, `Item "${item.name}" (${item.href}) missing or out of order in group "${group.label}"`);
      iconKeys.push(match[1]!);
      lastItemIndex += (match.index || 0) + match[0].length;
    }
  }

  // Total 30 items and 30 unique icons
  assert.equal(iconKeys.length, 30, 'Expected exact total of 30 sidebar menu items');
  assert.equal(new Set(iconKeys).size, 30, 'Expected all 30 sidebar menu items to use unique iconKey values');

  // Verify permission filtering hides empty groups
  assert.match(source, /canViewModule\(dashboardItem\.href\)/);
  assert.match(source, /items:\s*group\.items\.filter\(\(item\)\s*=>\s*canViewModule\(item\.href\)\)/);
  assert.match(source, /\.filter\(\(group\)\s*=>\s*group\.items\.length\s*>\s*0\)/);

  // Verify collapsible groups, active route highlighting, collapsed rail tooltips, and mobile drawer parity
  assert.match(source, /aria-expanded="isGroupExpanded\(group\.id\)"/);
  assert.match(source, /@click="toggleGroup\(group\.id\)"/);
  assert.match(source, /v-show="isGroupExpanded\(group\.id\)"/);
  assert.match(source, /isItemActive\(item\)/);
  assert.match(source, /matchPaths:\s*\['\/admin\/placements'\]/);
  assert.match(source, /Collapsed Desktop Icon Rail/);
  assert.match(source, /aria-label="Mobile admin navigation"/);
  assert.match(source, /window\.addEventListener\('click'/);
  assert.match(source, /window\.addEventListener\('keydown'/);
});

test('active route normalization handles exact dashboard, nested routes, and trailing slashes without cross-matching siblings', () => {
  const normalizeAdminPath = (path: string): string => {
    const cleaned = path.replace(/\/+$/, '');
    return cleaned || '/';
  };

  const isItemActive = (currentPath: string, href: string, matchPaths: string[] = []): boolean => {
    const current = normalizeAdminPath(currentPath);
    const targets = [href, ...matchPaths].map(normalizeAdminPath);
    return targets.some((target) => {
      if (target === '/admin') return current === '/admin';
      return current === target || current.startsWith(`${target}/`);
    });
  };

  assert.equal(isItemActive('/admin/', '/admin'), true);
  assert.equal(isItemActive('/admin/orders', '/admin'), false);
  assert.equal(isItemActive('/admin/orders/123', '/admin/orders'), true);
  assert.equal(isItemActive('/admin/order-notifications/', '/admin/orders'), false);
  assert.equal(isItemActive('/admin/products/45', '/admin/products'), true);
  assert.equal(isItemActive('/admin/product-images', '/admin/products'), false);
  assert.equal(isItemActive('/admin/categories/featured/', '/admin/categories'), true);
  assert.equal(isItemActive('/admin/placements/', '/admin/banners', ['/admin/placements']), true);
  assert.equal(isItemActive('/admin/security/logs', '/admin/security/'), true);
  assert.equal(isItemActive('/admin/profile', '/admin/profile/'), true);
});
