<!-- File: /components/home/QuickLinks.vue -->
<script setup lang="ts">
import { computed, resolveComponent } from 'vue';
import {
  Wrench,
  Sliders,
  Settings,
  AlertCircle,
  Headphones,
  Sparkles,
  type LucideIcon
} from 'lucide-vue-next';
import { resolveNavigationLink } from '@/utils/cms';
import type { HomeQuickLinkItem } from '@/utils/homeCmsContent';

const props = defineProps<{
  heading?: string | null;
  items?: HomeQuickLinkItem[] | null;
}>();

interface DisplayQuickLink {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  badge?: string;
  badgeVariant?: 'destructive' | 'primary' | 'amber';
  href?: string;
  external?: boolean;
}

const DEFAULT_QUICK_LINKS: DisplayQuickLink[] = [
  {
    id: 'repair-hub',
    title: 'Repair Hub',
    description: 'Expert hardware repair & component diagnostics',
    icon: Wrench,
  },
  {
    id: 'tools',
    title: 'Tools',
    description: 'System utilities & diagnostic software',
    icon: Sliders,
  },
  {
    id: 'servicing-center',
    title: 'Servicing Center',
    description: 'Professional maintenance & cleaning',
    icon: Settings,
  },
  {
    id: 'raise-complain',
    title: 'Raise a Complain',
    description: 'Report issues & get resolution support',
    icon: AlertCircle,
  },
  {
    id: 'help-center',
    title: 'Help Center',
    description: 'Customer service & technical support',
    icon: Headphones,
  },
  {
    id: 'ai-mode',
    title: 'AI Mode',
    description: 'Intelligent hardware recommendations',
    icon: Sparkles,
    badge: 'New',
    badgeVariant: 'amber',
  },
];

// Admin-authored icon is a free-text key; map it through a fixed allow-list
// of the icons this tile grid already uses. An unrecognized or empty key
// falls back to a generic icon instead of rendering nothing.
const ICON_MAP: Record<string, LucideIcon> = {
  wrench: Wrench,
  repair: Wrench,
  sliders: Sliders,
  tools: Sliders,
  settings: Settings,
  service: Settings,
  'alert-circle': AlertCircle,
  alert: AlertCircle,
  complaint: AlertCircle,
  headphones: Headphones,
  support: Headphones,
  help: Headphones,
  sparkles: Sparkles,
  ai: Sparkles,
};
const DEFAULT_ICON: LucideIcon = Settings;

const resolveIcon = (key: string): LucideIcon => ICON_MAP[key.trim().toLowerCase()] || DEFAULT_ICON;

const displayItems = computed<DisplayQuickLink[]>(() => {
  if (props.items && props.items.length > 0) {
    return props.items.map((item, index) => {
      const link = resolveNavigationLink({ url: item.url });
      return {
        id: `cms-quick-link-${index}`,
        title: item.title,
        description: item.description,
        icon: resolveIcon(item.icon),
        badge: item.badge || undefined,
        badgeVariant: item.badge ? 'primary' : undefined,
        href: link?.href,
        external: link?.external,
      };
    });
  }
  return DEFAULT_QUICK_LINKS;
});

const tileTag = (item: DisplayQuickLink) => {
  if (!item.href) return 'div';
  return item.external ? 'a' : resolveComponent('NuxtLink');
};
</script>

<template>
  <section class="container mx-auto px-4" aria-label="Quick Access Navigation">
    <h2 v-if="heading" class="text-[24px] font-display font-bold tracking-tight text-foreground mb-3">
      {{ heading }}
    </h2>
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
      <component
        :is="tileTag(item)"
        v-for="item in displayItems"
        :key="item.id"
        :to="!item.external ? item.href : undefined"
        :href="item.external ? item.href : undefined"
        :target="item.external ? '_blank' : undefined"
        :rel="item.external ? 'noopener noreferrer' : undefined"
        class="group relative flex flex-col justify-between p-4 rounded-2xl bg-card border border-border/60 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 select-none"
      >
        <div>
          <div class="flex items-center justify-between mb-3">
            <div class="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 shrink-0">
              <component :is="item.icon" class="w-5 h-5" aria-hidden="true" />
            </div>

            <span
              v-if="item.badge"
              :class="[
                'text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider',
                item.badgeVariant === 'destructive' ? 'bg-destructive/10 text-destructive' : '',
                item.badgeVariant === 'amber' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : '',
                item.badgeVariant === 'primary' ? 'bg-primary/10 text-primary' : '',
              ]"
            >
              {{ item.badge }}
            </span>
          </div>

          <h3 class="text-sm font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
            {{ item.title }}
          </h3>
          <p class="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed font-normal">
            {{ item.description }}
          </p>
        </div>
      </component>
    </div>
  </section>
</template>
