<!-- File: /features/admin/smart-builder/builders/components/BuilderListToolbar.vue -->
<script setup lang="ts">
import { Cpu } from 'lucide-vue-next';

/**
 * Compact list toolbar: builder count and the page-size select.
 * Presentational; the page owns the page size (`v-model:items-per-page`).
 */
defineProps<{
  totalCount: number;
  pageSizes: readonly number[];
}>();

const itemsPerPage = defineModel<number>('itemsPerPage', { required: true });
</script>

<template>
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
    <div class="flex items-center gap-2.5">
      <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
        <Cpu class="w-4 h-4" />
      </div>
      <div>
        <p class="text-xs font-bold text-foreground">
          PC Builder Configurations
        </p>
        <p class="text-[11px] text-muted-foreground">
          {{ totalCount }} {{ totalCount === 1 ? 'builder' : 'builders' }} total
        </p>
      </div>
    </div>

    <div class="flex items-center gap-2 self-end sm:self-center">
      <label
        for="builders-page-size"
        class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground"
      >
        Show:
      </label>
      <select
        id="builders-page-size"
        v-model="itemsPerPage"
        class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
      >
        <option v-for="size in pageSizes" :key="size" :value="size">
          {{ size }} / page
        </option>
      </select>
    </div>
  </div>
</template>
