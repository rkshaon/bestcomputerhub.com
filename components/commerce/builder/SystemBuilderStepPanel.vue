<!-- File: /components/commerce/builder/SystemBuilderStepPanel.vue -->
<script setup lang="ts">
import { getEffectivePrice } from '@/utils/productPrice';
import { ref, computed, watch, onMounted } from 'vue';
import { refDebounced } from '@vueuse/core';
import { Minus, Plus, X } from 'lucide-vue-next';
import type { BuilderStep, BuilderStepProductsOrdering, Product } from '@/types';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { extractErrorMessage } from '@/composables/useToast';
import { formatCurrency, decodeHtmlEntities } from '@/utils';
import { getProductAvailability, UPCOMING_PRICE_LABEL } from '@/utils/productAvailability';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiLoader from '@/components/ui/UiLoader.vue';
import SystemBuilderStepProductCard from './SystemBuilderStepProductCard.vue';

export interface StepSelection {
  product: Product;
  quantity: number;
}

const props = defineProps<{
  builderSlug: string;
  step: BuilderStep;
  modelValue: StepSelection | null;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: StepSelection | null): void;
}>();

const PAGE_SIZE = 12;

const systemBuilderService = useSystemBuilderService();

const items = ref<Product[]>([]);
const count = ref(0);
const pages = ref(1);
const page = ref(1);
const isLoading = ref(false);
const loadError = ref<string | null>(null);

const searchQuery = ref('');
const debouncedSearch = refDebounced(searchQuery, 300);
// Default to the most expensive parts first (#231); "Recommended" (backend order) stays selectable.
const DEFAULT_ORDERING: BuilderStepProductsOrdering = 'price_high';
const ordering = ref<BuilderStepProductsOrdering | ''>(DEFAULT_ORDERING);

const ORDERING_OPTIONS: { value: BuilderStepProductsOrdering | ''; label: string }[] = [
  { value: '', label: 'Recommended' },
  { value: 'price_low', label: 'Price: Low to High' },
  { value: 'price_high', label: 'Price: High to Low' },
  { value: 'popularity', label: 'Most Popular' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'latest', label: 'Newest' }
];

let activeRequestId = 0;

const loadProducts = async () => {
  const requestId = ++activeRequestId;
  isLoading.value = true;
  loadError.value = null;

  try {
    const response = await systemBuilderService.getStepProducts(props.builderSlug, props.step.slug, {
      page: page.value,
      page_size: PAGE_SIZE,
      search: debouncedSearch.value || undefined,
      ordering: ordering.value || undefined
    });
    if (requestId !== activeRequestId) return;
    items.value = response.results;
    count.value = response.count;
    pages.value = response.pages || 1;
  } catch (err: unknown) {
    if (requestId !== activeRequestId) return;
    loadError.value = extractErrorMessage(err, 'Failed to load products for this step.');
    items.value = [];
    count.value = 0;
    pages.value = 1;
  } finally {
    if (requestId === activeRequestId) isLoading.value = false;
  }
};

onMounted(loadProducts);

watch([debouncedSearch, ordering], () => {
  page.value = 1;
  loadProducts();
});

watch(page, loadProducts);

const minQuantity = computed(() => Math.max(1, props.step.minimum_quantity || 1));
const maxQuantity = computed(() => Math.max(minQuantity.value, props.step.maximum_quantity || 1));

const isSelected = (product: Product) => props.modelValue?.product.id === product.id;

const selectProduct = (product: Product) => {
  if (isSelected(product) || getProductAvailability(product).buyDisabled) return;
  emit('update:modelValue', { product, quantity: minQuantity.value });
};

const clearSelection = () => {
  emit('update:modelValue', null);
};

const setQuantity = (quantity: number) => {
  if (!props.modelValue) return;
  const clamped = Math.min(maxQuantity.value, Math.max(minQuantity.value, quantity));
  emit('update:modelValue', { ...props.modelValue, quantity: clamped });
};
</script>

<template>
  <div class="flex flex-col gap-4">
    <!-- Current selection -->
    <div
      v-if="modelValue"
      class="flex items-center justify-between gap-3 bg-primary/5 border border-primary/20 rounded-xl p-3"
    >
      <div class="flex items-center gap-3 min-w-0">
        <img
          v-if="modelValue.product.images?.[0]"
          :src="modelValue.product.images[0]"
          :alt="decodeHtmlEntities(modelValue.product.name)"
          class="w-12 h-12 rounded-lg object-cover bg-muted/40 shrink-0"
        />
        <div class="min-w-0">
          <p class="text-sm font-semibold text-foreground truncate">{{ decodeHtmlEntities(modelValue.product.name) }}</p>
          <p class="text-xs text-muted-foreground">
            {{ getProductAvailability(modelValue.product).priceVisible ? formatCurrency(getEffectivePrice(modelValue.product)) : UPCOMING_PRICE_LABEL }} each
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <div v-if="maxQuantity > 1" class="flex items-center border border-input rounded-lg h-8">
          <button
            type="button"
            class="w-8 h-full flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-40"
            :disabled="modelValue.quantity <= minQuantity"
            aria-label="Decrease quantity"
            @click="setQuantity(modelValue.quantity - 1)"
          >
            <Minus class="w-3.5 h-3.5" />
          </button>
          <span class="w-8 text-center text-sm font-semibold tabular-nums">{{ modelValue.quantity }}</span>
          <button
            type="button"
            class="w-8 h-full flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-40"
            :disabled="modelValue.quantity >= maxQuantity"
            aria-label="Increase quantity"
            @click="setQuantity(modelValue.quantity + 1)"
          >
            <Plus class="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          v-if="!step.is_required"
          type="button"
          class="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
          title="Remove selection"
          aria-label="Remove selection for this step"
          @click="clearSelection"
        >
          <X class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Search & sort -->
    <div class="flex flex-col sm:flex-row gap-3">
      <UiSearchInput
        v-model="searchQuery"
        :placeholder="`Search ${step.name}...`"
        class="h-10 sm:flex-1"
      />
      <select
        v-model="ordering"
        class="h-10 px-3 rounded-md border border-input bg-background text-sm font-medium outline-none focus:ring-2 focus:ring-ring/20"
        :aria-label="`Sort ${step.name} products`"
      >
        <option v-for="opt in ORDERING_OPTIONS" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
      </select>
    </div>

    <!-- Products grid -->
    <UiLoader v-if="isLoading" centered class="py-10" />
    <p v-else-if="loadError" class="text-sm text-destructive py-6 text-center">{{ loadError }}</p>
    <p v-else-if="items.length === 0" class="text-sm text-muted-foreground py-10 text-center">
      No eligible products found for this step yet.
    </p>
    <div v-else class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      <SystemBuilderStepProductCard
        v-for="product in items"
        :key="product.id"
        :product="product"
        :selected="isSelected(product)"
        @select="selectProduct"
      />
    </div>

    <UiPagination
      v-if="!isLoading && pages > 1"
      :current-page="page"
      :total-pages="pages"
      :total-count="count"
      :items-per-page="PAGE_SIZE"
      item-label="products"
      @update:current-page="page = $event"
    />
  </div>
</template>
