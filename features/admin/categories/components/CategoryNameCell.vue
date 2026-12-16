<!-- File: /features/admin/categories/components/CategoryNameCell.vue -->
<script setup lang="ts">
import { decodeHtmlEntities } from '@/utils';
import type { Category } from '@/types';

defineProps<{
  category: Category;
}>();
</script>

<template>
  <div class="flex items-center gap-3">
    <div class="w-8 h-8 bg-card border border-border rounded-lg flex items-center justify-center text-sm shadow-2xs shrink-0 group-hover:scale-105 transition-transform duration-200">
      <span>{{ category.icon || '📁' }}</span>
    </div>
    <div class="min-w-0">
      <div class="flex items-center gap-1.5">
        <h4 class="text-xs font-bold text-foreground group-hover:text-primary transition-colors leading-tight truncate">{{ decodeHtmlEntities(category.name) }}</h4>
        <span v-if="category.is_featured" class="px-1.5 py-0.2 text-[9px] font-bold rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">Featured</span>
      </div>
      <p class="text-[10px] text-muted-foreground font-mono tracking-wider mt-0.5 truncate">{{ category.id }}</p>
    </div>
  </div>
</template>
