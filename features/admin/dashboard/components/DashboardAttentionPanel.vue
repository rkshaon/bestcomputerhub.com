<!-- File: /features/admin/dashboard/components/DashboardAttentionPanel.vue -->
<script setup lang="ts">
import { CircleCheck, TriangleAlert, RotateCw } from 'lucide-vue-next';
import UiCard from '@/components/ui/UiCard.vue';
import type { AttentionItem, AttentionTone } from '@/utils/productOverview';

/**
 * "Needs attention" panel at the top of the admin dashboard. Display only:
 * the page fetches (see useDashboardAttention) and passes the items.
 */
defineProps<{
  items: AttentionItem[];
  isLoading: boolean;
  error: string | null;
  hasLoaded: boolean;
}>();

defineEmits<{ (e: 'retry'): void }>();

const toneClass: Record<AttentionTone, string> = {
  warning: 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400',
  danger: 'bg-rose-100 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400',
  info: 'bg-sky-100 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400'
};
</script>

<template>
  <section aria-label="Needs attention">
    <UiCard class="p-3 sm:p-4 rounded-xl space-y-3">
      <div class="flex items-center justify-between gap-3">
        <h2 class="flex items-center gap-2 text-sm font-display font-bold tracking-tight text-foreground">
          <TriangleAlert class="w-4 h-4 text-orange-500" />
          Needs attention
        </h2>
        <span v-if="isLoading" class="text-[10px] text-muted-foreground">Updating…</span>
      </div>

      <div v-if="error" class="flex items-center justify-between gap-4 text-sm" role="alert">
        <p class="font-medium text-destructive">{{ error }}</p>
        <button type="button" class="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline shrink-0 cursor-pointer" @click="$emit('retry')">
          <RotateCw class="w-3.5 h-3.5" /> Try again
        </button>
      </div>

      <div v-else-if="!hasLoaded" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" role="status" aria-label="Loading attention list">
        <div v-for="n in 3" :key="n" class="h-14 rounded-xl bg-muted animate-pulse" />
      </div>

      <p v-else-if="items.length === 0" class="flex items-center gap-2 text-sm text-muted-foreground">
        <CircleCheck class="w-4 h-4 text-emerald-500" /> Nothing needs attention right now.
      </p>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <NuxtLink
          v-for="item in items"
          :key="item.key"
          :to="item.to"
          class="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-muted/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <span :class="['min-w-9 h-9 px-2 rounded-xl flex items-center justify-center text-sm font-display font-bold shrink-0', toneClass[item.tone]]">
            {{ item.count.toLocaleString('en-US') }}
          </span>
          <span class="min-w-0">
            <span class="block text-xs font-bold text-foreground truncate">{{ item.label }}</span>
            <span class="block text-[10px] text-muted-foreground truncate">{{ item.hint }}</span>
          </span>
        </NuxtLink>
      </div>
    </UiCard>
  </section>
</template>
