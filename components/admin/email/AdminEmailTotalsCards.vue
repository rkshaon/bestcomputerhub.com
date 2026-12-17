<!-- File: /components/admin/email/AdminEmailTotalsCards.vue -->
<script setup lang="ts">
import type { Component } from 'vue';
import UiCard from '@/components/ui/UiCard.vue';

/**
 * Current totals for the Email Lists and Do-not-message pages (twin of
 * `AdminSmsTotalsCards`). Display only: the page fetches the summary and
 * passes the cards. The cards are not buttons, since there is nothing to
 * filter by.
 */
export interface EmailTotalsCard {
  key: string;
  label: string;
  value: number;
  note?: string;
  icon: Component;
  /** Colours of the icon badge. */
  tone: string;
}

withDefaults(defineProps<{
  cards: EmailTotalsCard[];
  isLoading?: boolean;
  error?: string | null;
}>(), { isLoading: false, error: null });

const emit = defineEmits<{ (e: 'retry'): void }>();

const count = (value: number): string => value.toLocaleString('en-US');
</script>

<template>
  <div class="grid grid-cols-2 gap-3" aria-label="Email totals">
    <template v-if="isLoading && !cards.length">
      <UiCard v-for="n in 2" :key="n" class="flex items-center gap-3 p-3 rounded-xl" role="status" aria-label="Loading totals">
        <div class="w-9 h-9 rounded-xl bg-muted animate-pulse shrink-0" />
        <div class="min-w-0 flex-1 space-y-1.5">
          <div class="h-2.5 w-20 rounded bg-muted animate-pulse" />
          <div class="h-5 w-12 rounded bg-muted animate-pulse" />
        </div>
      </UiCard>
    </template>

    <UiCard v-else-if="error" class="col-span-2 p-3 flex items-center justify-between gap-4" role="alert">
      <p class="text-sm font-medium text-destructive">{{ error }}</p>
      <button type="button" class="text-xs font-bold text-primary hover:underline shrink-0 cursor-pointer" @click="emit('retry')">Try again</button>
    </UiCard>

    <template v-else>
      <UiCard v-for="card in cards" :key="card.key" class="flex items-center gap-3 p-3 rounded-xl">
        <div :class="['w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-inner', card.tone]">
          <component :is="card.icon" class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">{{ card.label }}</p>
          <p class="text-xl font-display font-bold tracking-tight text-foreground leading-tight">{{ count(card.value) }}</p>
          <p v-if="card.note" class="text-[10px] text-muted-foreground truncate">{{ card.note }}</p>
        </div>
      </UiCard>
    </template>
  </div>
</template>
