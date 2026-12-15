<!-- File: /components/admin/ui/AdminActiveFilters.vue -->
<script setup lang="ts">
import { X } from 'lucide-vue-next';

/**
 * Removable chips for the filters currently applied, plus one "Clear all".
 * Display only: the page decides what is active and what removing does.
 */
export interface ActiveFilterChip {
  key: string;
  label: string;
}

defineProps<{ chips: ActiveFilterChip[] }>();
const emit = defineEmits<{
  (e: 'remove', key: string): void;
  (e: 'clear'): void;
}>();
</script>

<template>
  <div v-if="chips.length" class="flex flex-wrap items-center gap-2" aria-label="Active filters">
    <button
      v-for="chip in chips"
      :key="chip.key"
      type="button"
      class="h-7 pl-2.5 pr-1.5 rounded-full border border-primary/40 bg-primary/10 text-primary text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:bg-primary/20 transition-colors"
      :title="`Remove filter: ${chip.label}`"
      @click="emit('remove', chip.key)"
    >
      <span>{{ chip.label }}</span>
      <X class="w-3 h-3" />
    </button>
    <button
      type="button"
      class="text-[11px] font-bold text-muted-foreground hover:text-foreground underline-offset-2 hover:underline cursor-pointer"
      @click="emit('clear')"
    >Clear all</button>
  </div>
</template>
