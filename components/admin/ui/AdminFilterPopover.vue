<!-- File: /components/admin/ui/AdminFilterPopover.vue -->
<script setup lang="ts">
import { ref } from 'vue';
import { onClickOutside, onKeyStroke } from '@vueuse/core';
import { SlidersHorizontal } from 'lucide-vue-next';

/**
 * A "Filters" button with an active-count badge that opens a panel for the
 * less-used filters (default slot). Display only: the page owns the filter
 * state and passes how many are active. The panel closes on an outside
 * click or Escape; its content stays mounted so ids and state persist.
 */
withDefaults(defineProps<{ activeCount?: number; label?: string }>(), {
  activeCount: 0,
  label: 'Filters'
});

const open = ref(false);
const root = ref<HTMLElement | null>(null);

onClickOutside(root, () => { open.value = false; });
onKeyStroke('Escape', () => { open.value = false; });
</script>

<template>
  <div ref="root" class="relative">
    <button
      type="button"
      class="h-9 px-3 rounded-lg border border-border bg-card text-xs font-medium text-foreground hover:bg-muted/50 transition-all flex items-center gap-1.5 cursor-pointer select-none"
      :class="open || activeCount > 0 ? 'border-primary text-primary' : ''"
      :aria-expanded="open"
      aria-haspopup="true"
      @click="open = !open"
    >
      <SlidersHorizontal class="w-3.5 h-3.5" />
      <span>{{ label }}</span>
      <span
        v-if="activeCount > 0"
        class="min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center"
      >{{ activeCount }}</span>
    </button>

    <div
      v-show="open"
      class="absolute right-0 z-30 mt-2 w-[min(92vw,420px)] bg-card border border-border rounded-xl shadow-lg p-3.5 space-y-3"
      role="group"
      :aria-label="label"
    >
      <slot />
    </div>
  </div>
</template>
