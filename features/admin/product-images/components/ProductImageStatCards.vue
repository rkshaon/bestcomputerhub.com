<script setup lang="ts">
import { Image as ImageIcon, Crop, Package, Sparkles } from 'lucide-vue-next';
import UiCard from '@/components/ui/UiCard.vue';
import type { ProductImageSummaryResponse } from '@/types';

defineProps<{
  summary: ProductImageSummaryResponse;
  isHighResolutionFilter: boolean;
  isRatioMismatchFilter: boolean;
}>();

const emit = defineEmits<{
  (e: 'select-all'): void;
  (e: 'toggle-high-resolution'): void;
  (e: 'toggle-ratio-mismatch'): void;
}>();
</script>

<template>
  <div class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
    <!-- Total Products Card (Informational) -->
    <UiCard class="flex items-center gap-3 p-3 rounded-xl">
      <div class="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 shadow-inner">
        <Package class="w-4 h-4" />
      </div>
      <div class="min-w-0">
        <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">Total Products</p>
        <p class="text-xl font-display font-bold tracking-tight text-foreground leading-tight">{{ summary.total_products }}</p>
      </div>
    </UiCard>

    <!-- Total Images Card (Click to clear image status filters) -->
    <UiCard
      role="button"
      tabindex="0"
      :aria-pressed="!isHighResolutionFilter && !isRatioMismatchFilter"
      @click="emit('select-all')"
      @keydown.enter="emit('select-all')"
      @keydown.space.prevent="emit('select-all')"
      :class="[
        'flex items-center justify-between gap-3 p-3 rounded-xl cursor-pointer transition-all select-none',
        !isHighResolutionFilter && !isRatioMismatchFilter
          ? 'ring-2 ring-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-500/40 shadow-xs'
          : 'hover:border-emerald-500/40 hover:bg-muted/30'
      ]"
      title="Show all product images"
    >
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-inner">
          <ImageIcon class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">Total Images</p>
          <p class="text-xl font-display font-bold tracking-tight text-foreground leading-tight">{{ summary.total_product_images }}</p>
        </div>
      </div>
      <span 
        v-if="!isHighResolutionFilter && !isRatioMismatchFilter" 
        class="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
        title="All images active"
      ></span>
    </UiCard>

    <!-- High Resolution Card (Click to filter high-resolution images) -->
    <UiCard
      role="button"
      tabindex="0"
      :aria-pressed="isHighResolutionFilter"
      @click="emit('toggle-high-resolution')"
      @keydown.enter="emit('toggle-high-resolution')"
      @keydown.space.prevent="emit('toggle-high-resolution')"
      :class="[
        'flex items-center justify-between gap-3 p-3 rounded-xl cursor-pointer transition-all select-none',
        isHighResolutionFilter
          ? 'ring-2 ring-blue-500/50 bg-blue-50/50 dark:bg-blue-950/20 border-blue-500/40 shadow-xs'
          : 'hover:border-blue-500/40 hover:bg-muted/30'
      ]"
      title="Filter high resolution images (>500px)"
    >
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-inner">
          <Sparkles class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">High Resolution (>500px)</p>
          <p class="text-xl font-display font-bold tracking-tight text-foreground leading-tight">{{ summary.high_resolution_images }}</p>
        </div>
      </div>
      <span 
        v-if="isHighResolutionFilter" 
        class="w-2 h-2 rounded-full bg-blue-500 shrink-0"
        title="High resolution filter active"
      ></span>
    </UiCard>

    <!-- Non-Square Ratio Card (Click to filter non-square images) -->
    <UiCard
      role="button"
      tabindex="0"
      :aria-pressed="isRatioMismatchFilter"
      @click="emit('toggle-ratio-mismatch')"
      @keydown.enter="emit('toggle-ratio-mismatch')"
      @keydown.space.prevent="emit('toggle-ratio-mismatch')"
      :class="[
        'flex items-center justify-between gap-3 p-3 rounded-xl cursor-pointer transition-all select-none',
        isRatioMismatchFilter
          ? 'ring-2 ring-amber-500/50 bg-amber-50/50 dark:bg-amber-950/20 border-amber-500/40 shadow-xs'
          : 'hover:border-amber-500/40 hover:bg-muted/30'
      ]"
      title="Filter non-square ratio images"
    >
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-inner">
          <Crop class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">Non-Square Ratio</p>
          <p class="text-xl font-display font-bold tracking-tight text-foreground leading-tight">{{ summary.ratio_mismatch_images }}</p>
        </div>
      </div>
      <span 
        v-if="isRatioMismatchFilter" 
        class="w-2 h-2 rounded-full bg-amber-500 shrink-0"
        title="Non-square ratio filter active"
      ></span>
    </UiCard>
  </div>
</template>
