<script setup lang="ts">
import { ref } from 'vue';
import { SlidersHorizontal, Search, ChevronDown } from 'lucide-vue-next';
import { cn } from '@/utils';

// Product listing filter sidebar: header, search, price slider and page-specific slots.
const props = withDefaults(defineProps<{
  searchTitle: string;
  searchPlaceholder?: string;
  minPriceLimit: number;
  maxPriceLimit: number;
  priceSliderDisabled: boolean;
  activeFilterCount: number;
  panelId?: string;
}>(), {
  searchPlaceholder: 'Search collection...',
  panelId: 'listing-filter-panel'
});

const emit = defineEmits<{
  reset: [];
}>();

// v-model on the native inputs keeps Vue's text-input handling (it waits for
// IME composition to finish before updating the search query).
const searchQuery = defineModel<string>('searchQuery', { required: true });
const maxPrice = defineModel<number | string>('maxPrice', { required: true });

const isMobileFiltersOpen = ref(false);
</script>

<template>
  <aside class="w-full lg:w-64 xl:w-72 shrink-0 space-y-8">
    <div class="flex items-center justify-between gap-4 pb-6 border-b border-border/60">
      <h3 class="h-11 font-display font-bold tracking-tight text-[20px] text-foreground flex items-center gap-2">
        <SlidersHorizontal class="w-4.5 h-4.5 text-primary" />
        Advanced Filters
      </h3>
      <div class="flex items-center gap-3">
        <button
          type="button"
          @click="emit('reset')"
          class="text-xs font-bold uppercase tracking-wider text-primary hover:underline transition-all"
        >
          Reset All
        </button>
        <button
          type="button"
          class="lg:hidden inline-flex items-center gap-1.5 h-11 px-3 rounded-xl border border-border/85 text-xs font-bold uppercase tracking-wider text-foreground"
          :aria-expanded="isMobileFiltersOpen"
          :aria-controls="props.panelId"
          @click="isMobileFiltersOpen = !isMobileFiltersOpen"
        >
          {{ isMobileFiltersOpen ? 'Hide' : 'Show' }}<span v-if="props.activeFilterCount > 0"> ({{ props.activeFilterCount }})</span>
          <ChevronDown :class="cn('w-4 h-4 transition-transform', isMobileFiltersOpen && 'rotate-180')" />
        </button>
      </div>
    </div>

    <div :id="props.panelId" :class="cn('space-y-8', isMobileFiltersOpen ? 'block' : 'hidden lg:block')">
      <div class="space-y-3">
        <h4 class="text-[18px] font-bold tracking-tight text-foreground">{{ props.searchTitle }}</h4>
        <div class="relative">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            v-model="searchQuery"
            type="text"
            :placeholder="props.searchPlaceholder"
            class="w-full h-11 bg-background border border-border/85 rounded-xl pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
          />
        </div>
      </div>

      <div class="space-y-3">
        <h4 class="text-[18px] font-bold tracking-tight text-foreground">Price Threshold</h4>
        <div class="space-y-4">
          <input
            type="range"
            v-model="maxPrice"
            :min="props.minPriceLimit"
            :max="props.maxPriceLimit"
            :disabled="props.priceSliderDisabled"
            step="100"
            class="w-full h-2 bg-muted rounded-full appearance-none cursor-pointer accent-primary disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <div class="flex items-center justify-between text-xs font-bold">
            <span class="bg-muted px-3 py-1 rounded-md">Tk {{ props.minPriceLimit }}</span>
            <span v-if="!props.priceSliderDisabled" class="text-primary bg-primary/10 px-3 py-1 rounded-md">Up to Tk {{ maxPrice }}</span>
            <span v-else class="text-muted-foreground bg-muted px-3 py-1 rounded-md">No priced items</span>
          </div>
        </div>
      </div>

      <slot name="extra" />
      <slot name="attributes" />
    </div>
  </aside>
</template>
