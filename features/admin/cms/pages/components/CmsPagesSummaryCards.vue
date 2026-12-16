<!-- File: /features/admin/cms/pages/components/CmsPagesSummaryCards.vue -->
<script setup lang="ts">
import { FileCode, CheckCircle2 } from 'lucide-vue-next';
import UiCard from '@/components/ui/UiCard.vue';

defineProps<{
  totalCount: number;
  publishedCount: number;
}>();
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
    <UiCard class="flex items-center gap-3.5 p-3.5 rounded-xl">
      <div class="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
        <FileCode class="w-5 h-5" />
      </div>
      <div>
        <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Total CMS Pages</p>
        <p class="text-2xl font-display font-extrabold tracking-tight text-foreground leading-tight">{{ totalCount }}</p>
      </div>
    </UiCard>
  
    <UiCard class="flex items-center gap-3.5 p-3.5 rounded-xl">
      <div class="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
        <CheckCircle2 class="w-5 h-5" />
      </div>
      <div>
        <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Published Pages</p>
        <p class="text-2xl font-display font-extrabold tracking-tight text-foreground leading-tight">{{ publishedCount }}</p>
      </div>
    </UiCard>
  </div>
</template>
