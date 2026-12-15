<!-- File: /components/admin/ui/AdminStatCard.vue -->
<script setup lang="ts">
import UiCard from '@/components/ui/UiCard.vue';

/**
 * A clickable summary card: coloured icon badge, label, value and an
 * optional note line. Display only: the page owns the numbers and the
 * filter state, and handles `click`. The icon goes in the `icon` slot and
 * `iconClass` carries the badge colours.
 */
defineProps<{
  label: string;
  value: string | number;
  note?: string;
  iconClass?: string;
  active?: boolean;
  title?: string;
}>();
</script>

<template>
  <button
    type="button"
    class="text-left rounded-xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
    :aria-pressed="active"
    :title="title"
  >
    <UiCard :class="['flex items-center gap-3 p-3 rounded-xl h-full transition-colors hover:bg-muted/50', active && 'border-primary ring-1 ring-primary bg-primary/5']">
      <div :class="['w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-inner', iconClass]">
        <slot name="icon" />
      </div>
      <div class="min-w-0">
        <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">{{ label }}</p>
        <p class="text-xl font-display font-bold tracking-tight text-foreground leading-tight">{{ value }}</p>
        <p v-if="note" class="text-[10px] text-muted-foreground truncate">{{ note }}</p>
      </div>
    </UiCard>
  </button>
</template>
