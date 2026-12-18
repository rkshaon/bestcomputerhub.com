<!-- File: /features/admin/categories/components/CategoryStatCards.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Layers, FolderOpen, ChevronDown, Menu, ListTree } from 'lucide-vue-next';
import type { CategorySummaryResponse } from '@/types';

const props = defineProps<{
  summary: CategorySummaryResponse;
}>();

const cards = computed(() => [
  { label: 'All categories', value: props.summary.total_categories, icon: Layers, tone: 'bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400' },
  { label: 'Main Categories', value: props.summary.root_categories, icon: FolderOpen, tone: 'bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400' },
  { label: 'Sub-Categories', value: props.summary.sub_categories, icon: ChevronDown, tone: 'bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400' },
  { label: 'Menu Categories', value: props.summary.menu_categories ?? 0, icon: Menu, tone: 'bg-blue-100 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400' },
  { label: 'Sub-Menu Categories', value: props.summary.sub_menu_categories ?? 0, icon: ListTree, tone: 'bg-purple-100 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400' },
]);
</script>

<template>
  <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
    <UiCard v-for="card in cards" :key="card.label" class="flex items-center gap-3 p-3 rounded-xl">
      <div :class="['w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-inner', card.tone]">
        <component :is="card.icon" class="w-4 h-4" />
      </div>
      <div class="min-w-0">
        <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">{{ card.label }}</p>
        <p class="text-xl font-display font-bold tracking-tight text-foreground leading-tight">{{ card.value }}</p>
      </div>
    </UiCard>
  </div>
</template>
