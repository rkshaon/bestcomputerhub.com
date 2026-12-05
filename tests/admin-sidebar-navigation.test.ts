// File: /tests/admin-sidebar-navigation.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';
import * as lucideIcons from 'lucide-vue-next';

const EXPECTED_GROUPS: Array<{
  id: string;
  label: string;
  defaultExpanded: boolean;
  items: Array<{ name: string; href: string; iconKey?: string }>;
}> = [
  {
    id: 'overview',
    label: 'Overview',
    defaultExpanded: true,
    items: [{ name: 'Analytics', href: '/admin/analytics' }]
  },
  {
    id: 'sales-customers',
    label: 'Sales & Customers',
    defaultExpanded: true,
    items: [
      { name: 'Orders', href: '/admin/orders' },
      { name: 'Order Notifications', href: '/admin/order-notifications/' },
      { name: 'Customers', href: '/admin/customers' }
    ]
  },
  {
    id: 'catalog',
    label: 'Catalog',
    defaultExpanded: true,
    items: [
      { name: 'Products', href: '/admin/products' },
      { name: 'Product Images', href: '/admin/product-images' },
      { name: 'Categories', href: '/admin/categories' },
      { name: 'Brands', href: '/admin/brands' },
      { name: 'Inventory', href: '/admin/inventory' }
    ]
  },
  {
    id: 'system-builder',
    label: 'System Builder',
    defaultExpanded: false,
    items: [
      { name: 'Builders', href: '/admin/system-builder/builders', iconKey: 'Cpu' },
      { name: 'Step Groups', href: '/admin/system-builder/step-groups', iconKey: 'LayoutList' },
      { name: 'Builder Steps', href: '/admin/system-builder/steps', iconKey: 'Layers' },
      { name: 'Step Categories', href: '/admin/system-builder/step-categories', iconKey: 'FolderTree' }
    ]
  },
  {
    id: 'shipping',
    label: 'Shipping',
    defaultExpanded: false,
    items: [
      { name: 'Shipping Methods', href: '/admin/shipping/methods/' },
      { name: 'Shipping Zones', href: '/admin/shipping/zones/' },
      { name: 'Shipping Rates', href: '/admin/shipping/rates/' }
    ]
  },
  {
    id: 'storefront-cms',
    label: 'Storefront & CMS',
    defaultExpanded: false,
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
    id: 'blog',
    label: 'Blog',
    defaultExpanded: false,
    items: [
      { name: 'Blog Posts', href: '/admin/blog/posts' },
      { name: 'Blog Tags', href: '/admin/blog/tags' }
    ]
  },
  {
    id: 'users-access',
    label: 'Users & Access',
    defaultExpanded: false,
    items: [
      { name: 'Users & Staff', href: '/admin/users' },
      { name: 'Roles', href: '/admin/roles' }
    ]
  },
  {
    id: 'security-monitoring',
    label: 'Security & Monitoring',
    defaultExpanded: false,
    items: [
      { name: 'Content Security', href: '/admin/content-security/' },
      { name: 'Security', href: '/admin/security/' },
      { name: 'Request Logs', href: '/admin/request-logs/' }
    ]
  },
  {
    id: 'system-account',
    label: 'System & Account',
    defaultExpanded: false,
    items: [
      { name: 'Notifications', href: '/admin/notifications/' },
      { name: 'Profile', href: '/admin/profile/' },
      { name: 'Settings', href: '/admin/settings/' }
    ]
  }
];

test('/layouts/admin.vue compiles cleanly and organizes all 34 menu items into the 10 required groups with valid registered icons', () => {
  const source = readFileSync(resolve('layouts/admin.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, '/layouts/admin.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'layouts/admin.vue',
    id: 'layouts/admin.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Extract imported Lucide icon identifiers (including aliases like `User as UserIcon`)
  const lucideImportMatch = source.match(/import\s*\{([^}]*)\}\s*from\s*'lucide-vue-next';/);
  assert.ok(lucideImportMatch, 'Expected lucide-vue-next icon imports in /layouts/admin.vue');
  const importedLucideIcons = new Set(
    lucideImportMatch[1]!
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const aliasMatch = entry.match(/^([A-Za-z0-9_]+)\s+as\s+([A-Za-z0-9_]+)$/);
        const exportedName = aliasMatch ? aliasMatch[1]! : entry;
        const localName = aliasMatch ? aliasMatch[2]! : entry;
        assert.ok(
          exportedName in lucideIcons,
          `Imported Lucide icon "${exportedName}" is not exported by lucide-vue-next`
        );
        return localName;
      })
  );

  // Extract registered iconMap keys and verify each maps to an imported Lucide icon
  const iconMapMatch = source.match(/const iconMap\s*=\s*\{([\s\S]*?)\};/);
  assert.ok(iconMapMatch, 'Expected iconMap registry in /layouts/admin.vue');
  const registeredIcons = new Set<string>();
  for (const rawEntry of iconMapMatch[1]!.split(',')) {
    const entry = rawEntry.trim();
    if (!entry) continue;
    const keyValMatch = entry.match(/^([A-Za-z0-9_]+)\s*:\s*([A-Za-z0-9_]+)$/);
    if (keyValMatch) {
      const [, key, identifier] = keyValMatch;
      assert.ok(
        importedLucideIcons.has(identifier!),
        `iconMap key "${key}" references unregistered Lucide icon "${identifier}"`
      );
      registeredIcons.add(key!);
    } else {
      assert.ok(/^[A-Za-z0-9_]+$/.test(entry), `Invalid iconMap entry "${entry}"`);
      assert.ok(
        importedLucideIcons.has(entry),
        `iconMap key "${entry}" is not imported from lucide-vue-next`
      );
      registeredIcons.add(entry);
    }
  }
  assert.ok(registeredIcons.size > 0, 'iconMap must register icons');

  // Verify pinned Dashboard item
  assert.match(
    source,
    /const dashboardItem:\s*AdminNavItem\s*=\s*\{\s*name:\s*'Dashboard',\s*iconKey:\s*'LayoutDashboard',\s*href:\s*'\/admin'\s*\}/
  );

  // Extract navigationGroups block to validate exact group & item counts without extra unregistered entries
  const navGroupsMatch = source.match(/const navigationGroups:\s*AdminNavGroup\[\]\s*=\s*\[([\s\S]*?)\n\];/);
  assert.ok(navGroupsMatch, 'Expected navigationGroups definition in /layouts/admin.vue');
  const navGroupsBlock = navGroupsMatch[1]!;

  const declaredGroupMatches = [...navGroupsBlock.matchAll(/id:\s*'([^']+)'/g)];
  const declaredGroupIds = declaredGroupMatches.map((m) => m[1]!);
  assert.equal(declaredGroupIds.length, 10, 'Expected exact total of 10 navigation groups');
  assert.deepEqual(
    declaredGroupIds,
    EXPECTED_GROUPS.map((g) => g.id),
    'Expected exact 10 navigation groups in exact order'
  );

  const declaredItemHrefs = [...navGroupsBlock.matchAll(/\{\s*name:\s*'[^']+',\s*iconKey:\s*'[^']+',\s*href:\s*'([^']+)'/g)].map(
    (m) => m[1]!
  );
  assert.equal(declaredItemHrefs.length, 33, 'Expected exact total of 33 grouped sidebar items');
  for (const href of declaredItemHrefs) {
    assert.ok(href.startsWith('/admin/'), `Navigation item href "${href}" must reside under /admin/`);
  }

  // Verify all 10 groups and 33 grouped items appear in exact expected order and group placement
  const iconKeys: string[] = ['LayoutDashboard'];

  for (let groupIndex = 0; groupIndex < EXPECTED_GROUPS.length; groupIndex++) {
    const group = EXPECTED_GROUPS[groupIndex]!;
    const groupStart = declaredGroupMatches[groupIndex]!.index ?? 0;
    const groupEnd =
      groupIndex + 1 < declaredGroupMatches.length
        ? (declaredGroupMatches[groupIndex + 1]!.index ?? navGroupsBlock.length)
        : navGroupsBlock.length;
    const groupSlice = navGroupsBlock.slice(groupStart, groupEnd);

    const groupPattern = new RegExp(
      `id:\\s*'${group.id}',\\s*label:\\s*'${group.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}',\\s*defaultExpanded:\\s*${group.defaultExpanded}`
    );
    const groupMatch = groupSlice.match(groupPattern);
    assert.ok(
      groupMatch,
      `Group "${group.label}" (id: "${group.id}", defaultExpanded: ${group.defaultExpanded}) missing or misconfigured`
    );

    const groupDeclaredItems = [
      ...groupSlice.matchAll(/\{\s*name:\s*'[^']+',\s*iconKey:\s*'[^']+',\s*href:\s*'[^']+'/g)
    ];
    assert.equal(
      groupDeclaredItems.length,
      group.items.length,
      `Group "${group.label}" should contain exact count of ${group.items.length} items`
    );

    let lastItemIndex = (groupMatch.index || 0) + groupMatch[0].length;
    for (const item of group.items) {
      const escapedName = item.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const escapedHref = item.href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const itemRegex = new RegExp(
        `\\{\\s*name:\\s*'${escapedName}',\\s*iconKey:\\s*'([^']+)',\\s*href:\\s*'${escapedHref}'`
      );
      const match = groupSlice.slice(lastItemIndex).match(itemRegex);
      assert.ok(match, `Item "${item.name}" (${item.href}) missing or out of order in group "${group.label}"`);
      const iconKey = match[1]!;
      if (item.iconKey) {
        assert.equal(
          iconKey,
          item.iconKey,
          `Item "${item.name}" should use registered iconKey "${item.iconKey}"`
        );
      }
      iconKeys.push(iconKey);
      lastItemIndex += (match.index || 0) + match[0].length;
    }
  }

  // Verify total 34 items and every item references a valid registered icon in iconMap (sharing icons like FolderTree is allowed)
  assert.equal(iconKeys.length, 34, 'Expected exact total of 34 sidebar menu items');
  for (const iconKey of iconKeys) {
    assert.ok(
      registeredIcons.has(iconKey),
      `Sidebar navigation item references unregistered iconKey "${iconKey}"`
    );
  }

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
  assert.equal(isItemActive('/admin/system-builder/builders', '/admin/system-builder/builders'), true);
  assert.equal(isItemActive('/admin/system-builder/builders/42/', '/admin/system-builder/builders'), true);
  assert.equal(isItemActive('/admin/system-builder/steps', '/admin/system-builder/steps'), true);
  assert.equal(isItemActive('/admin/system-builder/steps/7', '/admin/system-builder/steps'), true);
  assert.equal(isItemActive('/admin/system-builder/step-categories', '/admin/system-builder/step-categories'), true);
  assert.equal(isItemActive('/admin/system-builder/step-categories', '/admin/system-builder/steps'), false);
  assert.equal(isItemActive('/admin/system-builder/steps', '/admin/system-builder/step-categories'), false);
  assert.equal(isItemActive('/admin/system-builder/builders', '/admin'), false);
});
