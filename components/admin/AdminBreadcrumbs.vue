<!-- File: /components/admin/AdminBreadcrumbs.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ChevronRight, LayoutDashboard } from 'lucide-vue-next';
import { decodeHtmlEntities } from '@/utils';

/**
 * Breadcrumb trail for /admin/* pages, derived from the current route.
 * The admin section itself is implied (we're already in it), so no
 * "Admin" crumb is rendered — only the path segments under it.
 */

const ACRONYMS: Record<string, string> = {
  sms: 'SMS',
  cms: 'CMS',
  seo: 'SEO',
};

const humanize = (segment: string): string => {
  if (/^\d+$/.test(segment)) return segment;
  return segment
    .split('-')
    .map((word) => ACRONYMS[word.toLowerCase()] ?? (word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
};

const route = useRoute();
// Section folders (e.g. /admin/smart-builder) have no page of their own;
// linking to them makes Vue Router warn. Only crumbs with an exact,
// registered route are links.
const routePaths = new Set(useRouter().getRoutes().map((r) => r.path));

const crumbs = computed(() => {
  const segments = route.path.split('/').filter((p) => p !== '' && p !== 'admin');
  return segments.map((segment, index) => {
    const href = '/admin/' + segments.slice(0, index + 1).join('/');
    const current = index === segments.length - 1;
    return {
      name: humanize(segment),
      href,
      current,
      linkable: current || routePaths.has(href),
    };
  });
});
</script>

<template>
  <nav class="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground overflow-x-auto whitespace-nowrap custom-submenu-scrollbar py-1" aria-label="Breadcrumb">
    <NuxtLink to="/admin" class="hover:text-primary transition-colors shrink-0" aria-label="Admin home">
      <LayoutDashboard class="w-3.5 h-3.5" aria-hidden="true" />
    </NuxtLink>

    <template v-for="(crumb, index) in crumbs" :key="crumb.href + index">
      <ChevronRight class="w-3 h-3 shrink-0 text-muted-foreground/50" aria-hidden="true" />
      <NuxtLink
        v-if="crumb.linkable && !crumb.current"
        :to="crumb.href"
        class="hover:text-primary transition-colors shrink-0"
      >
        {{ decodeHtmlEntities(crumb.name) }}
      </NuxtLink>
      <span
        v-else
        :class="[
          'shrink-0 truncate max-w-[140px] sm:max-w-[220px]',
          crumb.current ? 'text-primary font-extrabold' : 'text-muted-foreground'
        ]"
        :aria-current="crumb.current ? 'page' : undefined"
      >
        {{ decodeHtmlEntities(crumb.name) }}
      </span>
    </template>
  </nav>
</template>
