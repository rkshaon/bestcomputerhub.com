<script setup lang="ts">
import { ref } from 'vue';
import { ChevronDown } from 'lucide-vue-next';
import { cn } from '@/utils';
import { PRODUCT_AVAILABILITY_OPTIONS, type ProductAvailabilityFilter } from '@/utils/productAvailabilityFilter';

// Product listing filter sidebar: reset / mobile toggle, availability, price range slider and page-specific slots.
// The search box lives above the products (ListingSearch), not here.
const props = withDefaults(defineProps<{
  minPriceLimit: number;
  maxPriceLimit: number;
  priceSliderDisabled: boolean;
  activeFilterCount: number;
  panelId?: string;
}>(), {
  panelId: 'listing-filter-panel'
});

const emit = defineEmits<{
  reset: [];
}>();

// v-model on the native input keeps Vue's text-input handling.
const maxPrice = defineModel<number | string>('maxPrice', { required: true });
const availability = defineModel<ProductAvailabilityFilter>('availability', { required: true });

// In stock, Out of stock, Upcoming, then All (the same order as the Brands / Categories lists).
const availabilityChoices = [
  ...PRODUCT_AVAILABILITY_OPTIONS.filter(option => option.value !== 'all'),
  { value: 'all' as const, label: 'All' }
];

const isMobileFiltersOpen = ref(false);
</script>

<template>
  <aside class="w-full lg:w-64 xl:w-72 shrink-0 space-y-8">
    <div class="flex items-center justify-between gap-4 pb-6 border-b border-border/60">
      <h3 class="h-11 font-display font-bold tracking-tight text-[20px] text-foreground flex items-center">Filters</h3>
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
        <h4 class="text-base font-semibold tracking-tight text-foreground">Availability</h4>
        <div class="space-y-2">
          <label
            v-for="choice in availabilityChoices"
            :key="choice.value"
            class="flex items-center gap-3 cursor-pointer group/label"
          >
            <input
              v-model="availability"
              type="radio"
              :name="`${props.panelId}-availability`"
              :value="choice.value"
              class="w-4 h-4 rounded-full border-muted text-primary focus:ring-primary"
            />
            <span class="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover/label:text-foreground transition-colors">
              {{ choice.label }}
            </span>
          </label>
        </div>
      </div>

      <div class="space-y-3">
        <h4 class="text-base font-semibold tracking-tight text-foreground">Price Range</h4>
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
