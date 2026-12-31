<!-- File: /components/commerce/CategoryAttributeFilters.vue -->
<!--
  Attribute filter groups for a product listing (category sidebar).
  Presentational: the page fetches facets (GET /api/v1/products/attribute-facets/)
  and owns the selection state / URL sync. Counts come from the backend as-is.
-->
<script setup lang="ts">
import { ref, computed } from 'vue';
import { ChevronDown, X } from 'lucide-vue-next';
import { cn } from '@/utils';
import type { AttributeFacet, AttributeSelections } from '@/types';

interface Props {
  facets: AttributeFacet[];
  selections: AttributeSelections;
  loading?: boolean;
  /** Values shown per group before "Show more". */
  visibleValueLimit?: number;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  visibleValueLimit: 6
});

const emit = defineEmits<{
  (e: 'toggle', attributeSlug: string, valueSlug: string): void;
  (e: 'clear'): void;
}>();

const collapsed = ref<Record<string, boolean>>({});
const expandedValues = ref<Record<string, boolean>>({});

const isSelected = (attributeSlug: string, valueSlug: string) =>
  (props.selections[attributeSlug] ?? []).includes(valueSlug);

const visibleValues = (facet: AttributeFacet) =>
  expandedValues.value[facet.slug] ? facet.values : facet.values.slice(0, props.visibleValueLimit);

/** Selected values with their display labels, for the active-filter chips. */
const activeChips = computed(() => {
  const chips: Array<{ key: string; attributeSlug: string; valueSlug: string; label: string }> = [];
  for (const facet of props.facets) {
    for (const value of facet.values) {
      if (isSelected(facet.slug, value.slug)) {
        chips.push({
          key: `${facet.slug}:${value.slug}`,
          attributeSlug: facet.slug,
          valueSlug: value.slug,
          label: `${facet.name}: ${value.value}`
        });
      }
    }
  }
  return chips;
});

const toggleGroup = (slug: string) => {
  collapsed.value = { ...collapsed.value, [slug]: !collapsed.value[slug] };
};

const toggleShowMore = (slug: string) => {
  expandedValues.value = { ...expandedValues.value, [slug]: !expandedValues.value[slug] };
};
</script>

<template>
  <div class="space-y-8">
    <!-- Active attribute filters -->
    <div v-if="activeChips.length > 0" class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h4 class="text-base font-semibold tracking-tight text-foreground">Active Filters</h4>
        <button
          type="button"
          class="text-xs font-bold uppercase tracking-wider text-primary hover:underline"
          @click="emit('clear')"
        >
          Clear
        </button>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="chip in activeChips"
          :key="chip.key"
          type="button"
          class="inline-flex items-center gap-1.5 min-h-8 pl-3 pr-2 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 text-xs font-semibold hover:bg-primary/15 transition-colors"
          :aria-label="`Remove filter ${chip.label}`"
          @click="emit('toggle', chip.attributeSlug, chip.valueSlug)"
        >
          {{ chip.label }}
          <X class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>

    <!-- Loading skeleton (first load only) -->
    <div v-if="loading && facets.length === 0" class="space-y-3" aria-hidden="true">
      <div class="h-5 bg-muted rounded w-32 animate-pulse"></div>
      <div v-for="i in 4" :key="i" class="flex items-center gap-3 animate-pulse">
        <div class="w-4 h-4 rounded bg-muted"></div>
        <div class="h-3.5 bg-muted rounded w-24"></div>
      </div>
    </div>

    <!-- Facet groups -->
    <section
      v-for="facet in facets"
      :key="facet.id"
      :class="cn('space-y-3 transition-opacity', loading && 'opacity-60')"
      :aria-busy="loading"
    >
      <h4>
        <button
          type="button"
          class="w-full flex items-center justify-between gap-2 text-base font-semibold tracking-tight text-foreground text-left"
          :aria-expanded="!collapsed[facet.slug]"
          :aria-controls="`facet-${facet.slug}`"
          @click="toggleGroup(facet.slug)"
        >
          <span>
            {{ facet.name }}<span v-if="facet.unit" class="text-sm font-medium text-muted-foreground"> ({{ facet.unit }})</span>
          </span>
          <ChevronDown :class="cn('w-4 h-4 text-muted-foreground transition-transform shrink-0', collapsed[facet.slug] && '-rotate-90')" />
        </button>
      </h4>

      <div v-show="!collapsed[facet.slug]" :id="`facet-${facet.slug}`" class="space-y-2">
        <label
          v-for="value in visibleValues(facet)"
          :key="value.id"
          :class="cn(
            'flex items-center gap-3 group/label',
            value.count === 0 && !value.selected ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
          )"
        >
          <input
            type="checkbox"
            :checked="isSelected(facet.slug, value.slug)"
            :disabled="value.count === 0 && !isSelected(facet.slug, value.slug)"
            class="w-4 h-4 rounded border-muted text-primary focus:ring-primary"
            @change="emit('toggle', facet.slug, value.slug)"
          />
          <span class="flex-1 min-w-0 text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover/label:text-foreground transition-colors truncate">
            {{ value.value }}
          </span>
          <span class="text-xs font-semibold text-muted-foreground tabular-nums">({{ value.count }})</span>
        </label>

        <button
          v-if="facet.values.length > visibleValueLimit"
          type="button"
          class="text-xs font-bold uppercase tracking-wider text-primary hover:underline"
          :aria-expanded="!!expandedValues[facet.slug]"
          @click="toggleShowMore(facet.slug)"
        >
          {{ expandedValues[facet.slug] ? 'Show less' : `Show all ${facet.values.length}` }}
        </button>
      </div>
    </section>
  </div>
</template>
