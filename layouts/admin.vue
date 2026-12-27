<!-- File: /layouts/admin.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';

useSeoMeta({
  robots: 'noindex, nofollow'
});

import {
  LayoutDashboard,
  Package,
  Images,
  FolderTree,
  Award,
  Tag,
  ShoppingCart,
  Users,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronDown,
  Menu,
  X,
  ShieldCheck,
  ShieldAlert,
  User as UserIcon,
  Moon,
  Sun,
  Monitor,
  Boxes,
  ExternalLink,
  Globe,
  Terminal,
  Image as ImageIcon,
  ImagePlus,
  FileText,
  Truck,
  MapPin,
  Coins,
  Mail,
  FileCode,
  LayoutTemplate,
  ArrowRightLeft,
  KeyRound,
  ScanSearch,
  Cpu,
  Layers,
  LayoutList,
  SlidersHorizontal,
  MessageSquareText,
  MessageCircleQuestion,
  Smartphone,
  Mails,
  Building2,
  BookOpenCheck,
  ShoppingBag,
  Megaphone
} from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { useUIStore } from '@/stores/ui';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useSalesService, pendingOrdersCount } from '@/composables/useSalesService';
import { useOngoingSmsCampaigns } from '@/composables/useOngoingSmsCampaigns';
import { useOngoingEmailCampaigns } from '@/composables/useOngoingEmailCampaigns';
import { cn } from '@/utils';

const route = useRoute();
const authStore = useAuthStore();
const uiStore = useUIStore();
const { canViewModule } = useAdminPermissions();
const salesService = useSalesService();
const { count: ongoingSmsCount, refresh: refreshOngoingSms, stopPolling: stopOngoingSmsPolling } = useOngoingSmsCampaigns();
const { count: ongoingEmailCount, refresh: refreshOngoingEmail, stopPolling: stopOngoingEmailPolling } = useOngoingEmailCampaigns();

const isSidebarOpen = ref(true);
const isMobileMenuOpen = ref(false);
const isThemeMenuOpen = ref(false);

const fetchPendingCount = () => {
  if (canViewModule('/admin/orders')) {
    salesService.getPendingOrdersCount().catch(() => {});
  }
  refreshOngoingSms();
  refreshOngoingEmail();
};

let pollInterval: ReturnType<typeof setInterval> | null = null;

onMounted(() => {
  fetchPendingCount();
  if (process.client) {
    pollInterval = setInterval(() => {
      fetchPendingCount();
    }, 60000);
  }
});

onUnmounted(() => {
  if (pollInterval) {
    clearInterval(pollInterval);
  }
  stopOngoingSmsPolling();
  stopOngoingEmailPolling();
});

const iconMap = {
  LayoutDashboard,
  Package,
  ImageIcon,
  Images,
  ImagePlus,
  FolderTree,
  Award,
  Tag,
  Boxes,
  ShoppingCart,
  Users,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  ScanSearch,
  BarChart3,
  Bell,
  Settings,
  UserIcon,
  Globe,
  MapPin,
  Terminal,
  FileText,
  Truck,
  Coins,
  Mail,
  FileCode,
  LayoutTemplate,
  ArrowRightLeft,
  Menu,
  Cpu,
  Layers,
  LayoutList,
  SlidersHorizontal,
  MessageSquareText,
  MessageCircleQuestion,
  Smartphone,
  Mails,
  Building2,
  BookOpenCheck,
  ShoppingBag,
  Megaphone
};

type IconKey = keyof typeof iconMap;

interface AdminNavItem {
  name: string;
  iconKey: IconKey;
  href: string;
  matchPaths?: string[];
}

interface AdminNavGroup {
  id: string;
  label: string;
  defaultExpanded: boolean;
  items: AdminNavItem[];
}

const dashboardItem: AdminNavItem = {
  name: 'Dashboard',
  iconKey: 'LayoutDashboard',
  href: '/admin'
};

const navigationGroups: AdminNavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    defaultExpanded: true,
    items: [
      { name: 'Analytics', iconKey: 'BarChart3', href: '/admin/analytics' }
    ]
  },
  {
    id: 'sales-customers',
    label: 'Sales & Customers',
    defaultExpanded: true,
    items: [
      { name: 'Orders', iconKey: 'ShoppingCart', href: '/admin/orders' },
      { name: 'Order Notifications', iconKey: 'Mail', href: '/admin/order-notifications/' },
      { name: 'SMS', iconKey: 'Smartphone', href: '/admin/sms/' },
      { name: 'Email', iconKey: 'Mails', href: '/admin/email/' },
      { name: 'Customers', iconKey: 'Users', href: '/admin/customers' }
    ]
  },
  {
    id: 'catalog',
    label: 'Catalog',
    defaultExpanded: true,
    items: [
      { name: 'Products', iconKey: 'Package', href: '/admin/products' },
      { name: 'Campaigns', iconKey: 'Megaphone', href: '/admin/campaigns' },
      { name: 'Product Images', iconKey: 'ImageIcon', href: '/admin/product-images' },
      { name: 'Categories', iconKey: 'FolderTree', href: '/admin/categories' },
      { name: 'Brands', iconKey: 'Award', href: '/admin/brands' },
      { name: 'Attributes', iconKey: 'SlidersHorizontal', href: '/admin/attributes' },
      { name: 'Reviews', iconKey: 'MessageSquareText', href: '/admin/reviews' },
      { name: 'Product Questions', iconKey: 'MessageCircleQuestion', href: '/admin/product-questions' },
      { name: 'Inventory', iconKey: 'Boxes', href: '/admin/inventory' },
      { name: 'Price Insights', iconKey: 'Coins', href: '/admin/price-insights' }
    ]
  },
  {
    id: 'accounting',
    label: 'Accounting',
    defaultExpanded: false,
    items: [
      { name: 'Chart of Accounts', iconKey: 'BookOpenCheck', href: '/admin/accounting/chart-of-accounts' },
      { name: 'Transactions', iconKey: 'ArrowRightLeft', href: '/admin/accounting/transactions' },
      { name: 'Suppliers', iconKey: 'Building2', href: '/admin/accounting/suppliers' },
      { name: 'Purchases', iconKey: 'ShoppingBag', href: '/admin/accounting/purchases' }
    ]
  },
  {
    id: 'system-builder',
    label: 'Smart Builder',
    defaultExpanded: false,
    items: [
      { name: 'Builders', iconKey: 'Cpu', href: '/admin/smart-builder/builders' },
      { name: 'Step Groups', iconKey: 'LayoutList', href: '/admin/smart-builder/step-groups' },
      { name: 'Builder Steps', iconKey: 'Layers', href: '/admin/smart-builder/steps' },
      { name: 'Step Categories', iconKey: 'FolderTree', href: '/admin/smart-builder/step-categories' }
    ]
  },
  {
    id: 'shipping',
    label: 'Shipping',
    defaultExpanded: false,
    items: [
      { name: 'Shipping Methods', iconKey: 'Truck', href: '/admin/shipping/methods/' },
      { name: 'Shipping Zones', iconKey: 'MapPin', href: '/admin/shipping/zones/' },
      { name: 'Shipping Rates', iconKey: 'Coins', href: '/admin/shipping/rates/' }
    ]
  },
  {
    id: 'storefront-cms',
    label: 'Storefront & CMS',
    defaultExpanded: false,
    items: [
      { name: 'Banners', iconKey: 'ImagePlus', href: '/admin/banners', matchPaths: ['/admin/placements'] },
      { name: 'CMS Pages', iconKey: 'FileCode', href: '/admin/cms/pages' },
      { name: 'Global Sections', iconKey: 'LayoutTemplate', href: '/admin/cms/sections' },
      { name: 'CMS Media', iconKey: 'Images', href: '/admin/cms/media' },
      { name: 'Navigation Menus', iconKey: 'Menu', href: '/admin/cms/navigation' },
      { name: 'CMS Redirects', iconKey: 'ArrowRightLeft', href: '/admin/cms/redirects' },
      { name: 'SEO & Sitemap', iconKey: 'Globe', href: '/admin/seo/' }
    ]
  },
  {
    id: 'blog',
    label: 'Blog',
    defaultExpanded: false,
    items: [
      { name: 'Blog Posts', iconKey: 'FileText', href: '/admin/blog/posts' },
      { name: 'Blog Tags', iconKey: 'Tag', href: '/admin/blog/tags' }
    ]
  },
  {
    id: 'users-access',
    label: 'Users & Access',
    defaultExpanded: false,
    items: [
      { name: 'Users & Staff', iconKey: 'ShieldCheck', href: '/admin/users' },
      { name: 'Roles', iconKey: 'KeyRound', href: '/admin/roles' }
    ]
  },
  {
    id: 'security-monitoring',
    label: 'Security & Monitoring',
    defaultExpanded: false,
    items: [
      { name: 'Content Security', iconKey: 'ScanSearch', href: '/admin/content-security/' },
      { name: 'Security', iconKey: 'ShieldAlert', href: '/admin/security/' },
      { name: 'Request Logs', iconKey: 'Terminal', href: '/admin/request-logs/' }
    ]
  },
  {
    id: 'system-account',
    label: 'System & Account',
    defaultExpanded: false,
    items: [
      { name: 'Notifications', iconKey: 'Bell', href: '/admin/notifications/' },
      { name: 'Profile', iconKey: 'UserIcon', href: '/admin/profile/' },
      { name: 'Company Settings', iconKey: 'Building2', href: '/admin/settings/company/' },
      { name: 'Settings', iconKey: 'Settings', href: '/admin/settings/' }
    ]
  }
];

const normalizeAdminPath = (path: string): string => {
  const cleaned = path.replace(/\/+$/, '');
  return cleaned || '/';
};

const isItemActive = (item: AdminNavItem): boolean => {
  const current = normalizeAdminPath(route.path);
  const targets = [item.href, ...(item.matchPaths || [])].map(normalizeAdminPath);

  return targets.some((target) => {
    if (target === '/admin') {
      return current === '/admin';
    }
    return current === target || current.startsWith(`${target}/`);
  });
};

const isGroupActive = (group: AdminNavGroup): boolean => {
  return group.items.some(isItemActive);
};

const canViewDashboard = computed(() => canViewModule(dashboardItem.href));

const filteredNavigationGroups = computed(() => {
  return navigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canViewModule(item.href))
    }))
    .filter((group) => group.items.length > 0);
});

const expandedGroups = ref<Record<string, boolean>>(
  Object.fromEntries(
    navigationGroups.map((group) => [
      group.id,
      group.defaultExpanded || isGroupActive(group)
    ])
  )
);

const isGroupExpanded = (groupId: string): boolean => !!expandedGroups.value[groupId];

const toggleGroup = (groupId: string) => {
  expandedGroups.value[groupId] = !expandedGroups.value[groupId];
};

// Automatically dismiss mobile menu overlay, expand the active group, and refresh pending count on route changes
watch(() => route.path, () => {
  isMobileMenuOpen.value = false;
  fetchPendingCount();
  for (const group of navigationGroups) {
    if (isGroupActive(group)) {
      expandedGroups.value[group.id] = true;
    }
  }
});

if (process.client) {
  // Close theme menu on click outside
  window.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (!target.closest('.theme-dropdown')) {
      isThemeMenuOpen.value = false;
    }
  });

  // Close mobile menu on Escape key press
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isMobileMenuOpen.value) {
      isMobileMenuOpen.value = false;
    }
  });
}

const toggleSidebar = () => {
  isSidebarOpen.value = !isSidebarOpen.value;
};

const handleLogout = () => {
  const route = useRoute();
  authStore.logout(route.fullPath);
};

</script>

<template>
  <div class="min-h-screen bg-background text-foreground font-sans">
    <!-- Sidebar for Desktop -->
    <aside 
      :class="cn(
        'fixed top-0 left-0 z-40 h-screen transition-all duration-300 border-r border-border bg-card text-card-foreground hidden md:block',
        isSidebarOpen ? 'w-64' : 'w-20'
      )"
    >
      <div class="flex flex-col h-full">
        <!-- Logo Area -->
        <div class="h-16 flex items-center px-4 border-b border-border overflow-hidden">
          <NuxtLink to="/admin" class="flex items-center gap-3">
            <UiBrandLogo size="sm" :show-text="isSidebarOpen" />
          </NuxtLink>
        </div>

        <!-- Navigation -->
        <nav aria-label="Admin sidebar navigation" class="flex-1 overflow-y-auto py-4 px-3 custom-scrollbar">
          <!-- Pinned Direct Dashboard Link -->
          <div v-if="canViewDashboard" class="pb-3 mb-3 border-b border-border/70">
            <NuxtLink
              :to="dashboardItem.href"
              :title="!isSidebarOpen ? dashboardItem.name : undefined"
              :aria-label="dashboardItem.name"
              :class="cn(
                'group flex items-center gap-3 rounded-xl transition-all duration-200 text-sm border',
                isSidebarOpen ? 'px-3 py-2.5' : 'justify-center px-2 py-2.5',
                isItemActive(dashboardItem)
                  ? 'bg-primary/10 text-primary font-bold border-primary/20 shadow-xs'
                  : 'bg-muted/30 border-border/60 text-foreground font-semibold hover:bg-accent hover:text-accent-foreground'
              )"
            >
              <component :is="iconMap[dashboardItem.iconKey]" class="w-5 h-5 shrink-0" />
              <span v-if="isSidebarOpen" class="whitespace-nowrap">{{ dashboardItem.name }}</span>
            </NuxtLink>
          </div>

          <!-- Expanded Desktop Collapsible Groups -->
          <div v-if="isSidebarOpen" class="space-y-3">
            <div
              v-for="group in filteredNavigationGroups"
              :key="group.id"
              class="space-y-1"
            >
              <button
                type="button"
                @click="toggleGroup(group.id)"
                :aria-expanded="isGroupExpanded(group.id)"
                :aria-controls="`desktop-group-${group.id}`"
                :class="cn(
                  'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer',
                  !isGroupExpanded(group.id) && isGroupActive(group)
                    ? 'text-primary bg-primary/5'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                )"
              >
                <span class="truncate">{{ group.label }}</span>
                <span class="flex items-center gap-1.5 shrink-0">
                  <span
                    v-if="group.id === 'sales-customers' && !isGroupExpanded(group.id) && pendingOrdersCount !== null && pendingOrdersCount > 0"
                    class="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 leading-none"
                  >
                    {{ pendingOrdersCount > 99 ? '99+' : pendingOrdersCount }}
                  </span>
                  <ChevronDown
                    :class="cn(
                      'w-3.5 h-3.5 transition-transform duration-200',
                      !isGroupExpanded(group.id) && '-rotate-90'
                    )"
                  />
                </span>
              </button>

              <div
                v-show="isGroupExpanded(group.id)"
                :id="`desktop-group-${group.id}`"
                class="space-y-0.5 pl-2 ml-2 border-l border-border/50"
              >
                <NuxtLink
                  v-for="item in group.items"
                  :key="item.href"
                  :to="item.href"
                  :class="cn(
                    'group flex items-center gap-3 px-2.5 py-2 rounded-xl transition-all duration-200 font-medium text-sm',
                    isItemActive(item)
                      ? 'bg-primary/10 text-primary font-bold'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  )"
                >
                  <component :is="iconMap[item.iconKey]" class="w-4 h-4 shrink-0" />
                  <span class="whitespace-nowrap truncate">{{ item.name }}</span>

                  <span
                    v-if="item.href === '/admin/sms/' && ongoingSmsCount > 0"
                    class="ml-auto flex items-center gap-1.5 text-[11px] font-extrabold px-2 py-0.5 rounded-full shrink-0 border bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25"
                    :title="`${ongoingSmsCount} SMS ${ongoingSmsCount === 1 ? 'campaign is' : 'campaigns are'} sending`"
                  >
                    <span class="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                    {{ ongoingSmsCount }}
                  </span>
                  <span
                    v-if="item.href === '/admin/email/' && ongoingEmailCount > 0"
                    class="ml-auto flex items-center gap-1.5 text-[11px] font-extrabold px-2 py-0.5 rounded-full shrink-0 border bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25"
                    :title="`${ongoingEmailCount} email ${ongoingEmailCount === 1 ? 'campaign is' : 'campaigns are'} sending`"
                  >
                    <span class="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                    {{ ongoingEmailCount }}
                  </span>
                  <span
                    v-if="item.href === '/admin/orders' && pendingOrdersCount !== null"
                    :class="cn(
                      'ml-auto text-[11px] font-extrabold px-2 py-0.5 rounded-full shrink-0 shadow-xs border transition-colors',
                      pendingOrdersCount > 0
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25'
                        : 'bg-muted text-muted-foreground border-border/50 font-semibold'
                    )"
                  >
                    {{ pendingOrdersCount }}
                  </span>
                </NuxtLink>
              </div>
            </div>
          </div>

          <!-- Collapsed Desktop Icon Rail (Grouped with Hairline Dividers & Tooltips) -->
          <div v-else class="space-y-2">
            <div
              v-for="(group, groupIdx) in filteredNavigationGroups"
              :key="group.id"
              class="space-y-1"
            >
              <div
                v-if="groupIdx > 0"
                class="mx-auto w-6 border-t border-border/70 my-2"
                :title="group.label"
              ></div>

              <NuxtLink
                v-for="item in group.items"
                :key="item.href"
                :to="item.href"
                :title="item.href === '/admin/orders' && pendingOrdersCount !== null ? `${group.label} — ${item.name} (${pendingOrdersCount} pending)` : `${group.label} — ${item.name}`"
                :aria-label="`${group.label}: ${item.name}`"
                :class="cn(
                  'group flex items-center justify-center px-2 py-2 rounded-xl transition-all duration-200',
                  isItemActive(item)
                    ? 'bg-primary/10 text-primary font-bold'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )"
              >
                <div class="relative shrink-0 flex items-center justify-center">
                  <component :is="iconMap[item.iconKey]" class="w-5 h-5 shrink-0" />
                  <span
                    v-if="item.href === '/admin/sms/' && ongoingSmsCount > 0"
                    class="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center text-[9px] leading-none font-black border border-amber-600 bg-amber-500 text-white shadow-xs animate-pulse"
                    :title="`${ongoingSmsCount} SMS ${ongoingSmsCount === 1 ? 'campaign is' : 'campaigns are'} sending`"
                  >
                    {{ ongoingSmsCount }}
                  </span>
                  <span
                    v-if="item.href === '/admin/email/' && ongoingEmailCount > 0"
                    class="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center text-[9px] leading-none font-black border border-amber-600 bg-amber-500 text-white shadow-xs animate-pulse"
                    :title="`${ongoingEmailCount} email ${ongoingEmailCount === 1 ? 'campaign is' : 'campaigns are'} sending`"
                  >
                    {{ ongoingEmailCount }}
                  </span>
                  <span
                    v-if="item.href === '/admin/orders' && pendingOrdersCount !== null"
                    :class="cn(
                      'absolute -top-1.5 -right-2 text-[9px] leading-none font-black px-1 min-w-[16px] h-4 rounded-full flex items-center justify-center border shadow-xs transition-colors',
                      pendingOrdersCount > 0
                        ? 'bg-amber-500 text-white border-amber-600'
                        : 'bg-muted-foreground/30 text-card-foreground border-border'
                    )"
                  >
                    {{ pendingOrdersCount > 99 ? '99+' : pendingOrdersCount }}
                  </span>
                </div>
              </NuxtLink>
            </div>
          </div>
        </nav>

        <!-- Sidebar Footer -->
        <div class="p-3 border-t border-border">
          <button 
            @click="handleLogout"
            class="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all text-sm font-medium"
          >
            <LogOut class="w-5 h-5 shrink-0" />
            <span v-if="isSidebarOpen">Logout</span>
          </button>
        </div>
      </div>

      <!-- Toggle Button -->
      <button 
        @click="toggleSidebar"
        class="absolute -right-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-card border border-border rounded-full flex items-center justify-center shadow-md text-muted-foreground hover:text-primary transition-all z-50 hidden md:flex"
        :title="isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'"
        :aria-label="isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'"
      >
        <ChevronLeft :class="cn('w-4 h-4 transition-transform duration-300', !isSidebarOpen && 'rotate-180')" />
      </button>
    </aside>

    <!-- Main Content Area -->
    <main 
      :class="cn(
        'transition-all duration-300 min-h-screen flex flex-col',
        isSidebarOpen ? 'md:ml-64' : 'md:ml-20'
      )"
    >
      <!-- Header -->
      <header class="h-16 sticky top-0 z-30 bg-card/80 backdrop-blur-md border-b border-border px-4 sm:px-6 flex items-center justify-between">
        <div class="flex items-center gap-3 sm:gap-4">
          <!-- Mobile Menu Toggle Button -->
          <button 
            @click="isMobileMenuOpen = !isMobileMenuOpen" 
            class="md:hidden h-10 w-10 flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground rounded-xl transition-colors shrink-0" 
            title="Open admin menu" 
            aria-label="Open admin menu"
          >
            <Menu class="w-6 h-6" />
          </button>
        </div>

        <div class="flex items-center gap-3">
          <!-- Visit Website -->
          <NuxtLink 
            to="/" 
            class="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 border border-border hover:border-primary/30 bg-secondary hover:bg-secondary/80 rounded-full transition-all duration-300 hover:scale-[1.02] shrink-0 text-secondary-foreground"
            title="Return to Main Marketplace"
          >
            <ExternalLink class="w-3.5 h-3.5 text-muted-foreground" />
            <span class="text-[9px] font-extrabold uppercase tracking-widest">Visit Website</span>
          </NuxtLink>

          <!-- Mobile Visit Website icon button -->
          <NuxtLink 
            to="/" 
            class="sm:hidden h-9 w-9 flex items-center justify-center hover:bg-accent border border-border text-muted-foreground hover:text-foreground rounded-xl transition-all shrink-0"
            title="Return to Main Marketplace"
            aria-label="Return to Main Marketplace"
          >
            <ExternalLink class="w-4 h-4" />
          </NuxtLink>

          <!-- Theme Toggle Dropdown -->
          <div class="relative theme-dropdown">
            <button 
              @click="isThemeMenuOpen = !isThemeMenuOpen"
              class="p-2 text-muted-foreground hover:bg-accent hover:text-foreground rounded-xl transition-colors flex items-center justify-center h-9 w-9"
              title="Change theme"
              aria-label="Change theme"
            >
              <Sun v-if="uiStore.themeMode === 'light'" class="w-5 h-5" />
              <Moon v-else-if="uiStore.themeMode === 'dark'" class="w-5 h-5" />
              <Monitor v-else class="w-5 h-5" />
            </button>

            <transition
              enter-active-class="transition duration-200 ease-out"
              enter-from-class="transform scale-95 opacity-0"
              enter-to-class="transform scale-100 opacity-100"
              leave-active-class="transition duration-75 ease-in"
              leave-from-class="transform scale-100 opacity-100"
              leave-to-class="transform scale-95 opacity-0"
            >
              <div v-if="isThemeMenuOpen" class="absolute top-full right-0 mt-2 w-40 bg-popover text-popover-foreground border border-border rounded-2xl shadow-xl p-2 z-50">
                <button 
                  v-for="mode in ['light', 'dark', 'system'] as const" 
                  :key="mode"
                  @click="uiStore.setTheme(mode); isThemeMenuOpen = false"
                  :class="cn(
                    'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-colors',
                    uiStore.themeMode === mode ? 'bg-primary/10 text-primary font-bold' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  )"
                >
                  <Sun v-if="mode === 'light'" class="w-4 h-4" />
                  <Moon v-else-if="mode === 'dark'" class="w-4 h-4" />
                  <Monitor v-else class="w-4 h-4" />
                  <span>{{ mode }}</span>
                </button>
              </div>
            </transition>
          </div>

          <!-- User Profile -->
          <NuxtLink to="/admin/profile" class="flex items-center gap-3 pl-3 border-l border-border hover:opacity-80 transition-opacity">
            <div class="text-right hidden lg:block">
              <p class="text-xs font-bold leading-none">{{ authStore.user?.name || 'Admin User' }}</p>
              <p class="text-[10px] text-muted-foreground uppercase tracking-widest font-bold mt-1">
                {{ authStore.user?.is_superadmin || authStore.user?.is_superuser ? 'Super Admin' : (authStore.user?.role?.toUpperCase() || 'Admin') }}
              </p>
            </div>
            <div class="w-9 h-9 rounded-xl bg-muted border border-border flex items-center justify-center overflow-hidden">
              <img v-if="authStore.user?.avatar" :src="authStore.user.avatar" :alt="authStore.user?.name || 'User avatar'" class="w-full h-full object-cover" />
              <UserIcon v-else class="w-5 h-5 text-muted-foreground" />
            </div>
          </NuxtLink>
        </div>
      </header>

      <!-- Content -->
      <div class="flex-1 p-4 sm:p-6 lg:p-8">
        <!-- Breadcrumbs & Header Row -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div class="flex items-center gap-3 flex-wrap">
            <AdminBreadcrumbs />
            <slot name="header-title" />
          </div>

          <slot name="header-actions" />
        </div>

        <slot />
      </div>
    </main>

    <!-- Mobile Sidebar Backdrop & Drawer -->
    <div v-if="isMobileMenuOpen" class="fixed inset-0 z-50 md:hidden overflow-hidden">
      <!-- Backdrop -->
      <div 
        class="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        @click="isMobileMenuOpen = false"
      ></div>

      <!-- Drawer Panel -->
      <div class="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-card text-card-foreground shadow-2xl flex flex-col h-full animate-in slide-in-from-left duration-300">
        <!-- Drawer Header -->
        <div class="h-16 flex items-center justify-between px-4 border-b border-border shrink-0">
          <NuxtLink to="/admin" @click="isMobileMenuOpen = false" class="flex items-center gap-3">
            <UiBrandLogo size="sm" :show-text="true" />
          </NuxtLink>
          <button 
            @click="isMobileMenuOpen = false" 
            class="h-10 w-10 flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground rounded-xl transition-colors" 
            title="Close admin menu" 
            aria-label="Close admin menu"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <!-- Drawer Navigation -->
        <nav aria-label="Mobile admin navigation" class="flex-1 overflow-y-auto py-4 px-3 custom-scrollbar">
          <!-- Pinned Direct Dashboard Link -->
          <div v-if="canViewDashboard" class="pb-3 mb-3 border-b border-border/70">
            <NuxtLink
              :to="dashboardItem.href"
              @click="isMobileMenuOpen = false"
              :class="cn(
                'group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-sm border',
                isItemActive(dashboardItem)
                  ? 'bg-primary/10 text-primary font-bold border-primary/20 shadow-xs'
                  : 'bg-muted/30 border-border/60 text-foreground font-semibold hover:bg-accent hover:text-accent-foreground'
              )"
            >
              <component :is="iconMap[dashboardItem.iconKey]" class="w-5 h-5 shrink-0" />
              <span class="whitespace-nowrap">{{ dashboardItem.name }}</span>
            </NuxtLink>
          </div>

          <!-- Collapsible Groups -->
          <div class="space-y-3">
            <div
              v-for="group in filteredNavigationGroups"
              :key="group.id"
              class="space-y-1"
            >
              <button
                type="button"
                @click="toggleGroup(group.id)"
                :aria-expanded="isGroupExpanded(group.id)"
                :aria-controls="`mobile-group-${group.id}`"
                :class="cn(
                  'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer',
                  !isGroupExpanded(group.id) && isGroupActive(group)
                    ? 'text-primary bg-primary/5'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                )"
              >
                <span class="truncate">{{ group.label }}</span>
                <span class="flex items-center gap-1.5 shrink-0">
                  <span
                    v-if="group.id === 'sales-customers' && !isGroupExpanded(group.id) && pendingOrdersCount !== null && pendingOrdersCount > 0"
                    class="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 leading-none"
                  >
                    {{ pendingOrdersCount > 99 ? '99+' : pendingOrdersCount }}
                  </span>
                  <ChevronDown
                    :class="cn(
                      'w-3.5 h-3.5 transition-transform duration-200',
                      !isGroupExpanded(group.id) && '-rotate-90'
                    )"
                  />
                </span>
              </button>

              <div
                v-show="isGroupExpanded(group.id)"
                :id="`mobile-group-${group.id}`"
                class="space-y-0.5 pl-2 ml-2 border-l border-border/50"
              >
                <NuxtLink
                  v-for="item in group.items"
                  :key="item.href"
                  :to="item.href"
                  @click="isMobileMenuOpen = false"
                  :class="cn(
                    'group flex items-center gap-3 px-2.5 py-2.5 rounded-xl transition-all duration-200 font-medium text-sm',
                    isItemActive(item)
                      ? 'bg-primary/10 text-primary font-bold'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  )"
                >
                  <component :is="iconMap[item.iconKey]" class="w-4 h-4 shrink-0" />
                  <span class="whitespace-nowrap truncate">{{ item.name }}</span>
                  <span
                    v-if="item.href === '/admin/sms/' && ongoingSmsCount > 0"
                    class="ml-auto flex items-center gap-1.5 text-[11px] font-extrabold px-2 py-0.5 rounded-full shrink-0 border bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25"
                    :title="`${ongoingSmsCount} SMS ${ongoingSmsCount === 1 ? 'campaign is' : 'campaigns are'} sending`"
                  >
                    <span class="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                    {{ ongoingSmsCount }}
                  </span>
                  <span
                    v-if="item.href === '/admin/email/' && ongoingEmailCount > 0"
                    class="ml-auto flex items-center gap-1.5 text-[11px] font-extrabold px-2 py-0.5 rounded-full shrink-0 border bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25"
                    :title="`${ongoingEmailCount} email ${ongoingEmailCount === 1 ? 'campaign is' : 'campaigns are'} sending`"
                  >
                    <span class="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                    {{ ongoingEmailCount }}
                  </span>
                  <span
                    v-if="item.href === '/admin/orders' && pendingOrdersCount !== null"
                    :class="cn(
                      'ml-auto text-[11px] font-extrabold px-2 py-0.5 rounded-full shrink-0 shadow-xs border transition-colors',
                      pendingOrdersCount > 0
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25'
                        : 'bg-muted text-muted-foreground border-border/50 font-semibold'
                    )"
                  >
                    {{ pendingOrdersCount }}
                  </span>
                </NuxtLink>
              </div>
            </div>
          </div>
        </nav>

        <!-- Drawer Footer -->
        <div class="p-3 border-t border-border shrink-0">
          <button 
            @click="handleLogout(); isMobileMenuOpen = false"
            class="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all text-sm font-medium"
          >
            <LogOut class="w-5 h-5 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.2);
  border-radius: 10px;
}
.custom-scrollbar:hover::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.4);
}
</style>
