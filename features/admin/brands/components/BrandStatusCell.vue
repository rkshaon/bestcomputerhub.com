<!-- File: /features/admin/brands/components/BrandStatusCell.vue -->
<script setup lang="ts">
import { cn } from '@/utils';
import type { Brand } from '@/types';

defineProps<{
  brand: Brand;
}>();
</script>

<template>
  <div class="flex items-center gap-2">
    <span :class="cn(
      'w-2 h-2 rounded-full ring-4',
      brand.is_active !== false 
        ? 'bg-emerald-500 ring-emerald-500/10' 
        : 'bg-slate-300 dark:bg-slate-700 ring-slate-300/10 dark:ring-slate-700/10'
    )"></span>
    <span class="text-[10px] uppercase font-bold tracking-widest" :class="brand.is_active !== false ? 'text-emerald-500' : 'text-slate-400'">
      {{ brand.is_active !== false ? 'Active' : 'Inactive' }}
    </span>
  </div>
</template>
