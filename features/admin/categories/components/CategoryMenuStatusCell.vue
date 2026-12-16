<!-- File: /features/admin/categories/components/CategoryMenuStatusCell.vue -->
<script setup lang="ts">
import { cn } from '@/utils';
import type { Category } from '@/types';

defineProps<{
  category: Category;
}>();
</script>

<template>
  <div class="flex items-center gap-1.5">
    <span :class="cn(
      'w-1.5 h-1.5 rounded-full ring-2',
      category.show_in_menu === true
        ? 'bg-emerald-500 ring-emerald-500/10'
        : 'bg-muted-foreground/30 ring-muted-foreground/10'
    )"></span>
    <span class="text-xs font-semibold" :class="category.show_in_menu === true ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'">
      {{ category.show_in_menu === true ? 'In Menu' : 'Hidden' }}
    </span>
  </div>
</template>
