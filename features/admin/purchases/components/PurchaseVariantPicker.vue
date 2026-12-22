<!-- File: /features/admin/purchases/components/PurchaseVariantPicker.vue -->
<script setup lang="ts">
import { ref, computed, nextTick } from 'vue';
import { onClickOutside } from '@vueuse/core';
import { ChevronDown, Check, Loader2, Search, X } from 'lucide-vue-next';
import { useProductVariantService } from '@/composables/useProductVariantService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import type { ProductVariant } from '@/types/productVariant';

interface Props {
  modelValue: string | number;
  label?: ProductVariant | null;
}

const props = withDefaults(defineProps<Props>(), { label: null });

const emit = defineEmits<{ (e: 'update:modelValue', value: string): void; (e: 'select', variant: ProductVariant): void }>();

const variantService = useProductVariantService();

const isOpen = ref(false);
const searchQuery = ref('');
const rootRef = ref<HTMLElement | null>(null);
const searchInputRef = ref<HTMLInputElement | null>(null);

const pagination = useInfinitePagination<ProductVariant>({
  fetcher: (params) => variantService.getVariantsPage({ page: params.page, page_size: 10, search: params.search }),
  search: searchQuery,
  pageSize: 10,
  dedupeKey: (v) => String(v.id),
  autoFetch: false
});

const options = computed(() => pagination.items.value);

const selectedId = computed(() => (props.modelValue === '' || props.modelValue === null ? '' : String(props.modelValue)));

const variantLabel = (variant: ProductVariant) => `${variant.sku} - ${variant.product}${variant.name ? ` (${variant.name})` : ''}`;

const selectedLabel = computed(() => {
  if (!selectedId.value) return '';
  const known = pagination.items.value.find((v) => String(v.id) === selectedId.value);
  if (known) return variantLabel(known);
  if (props.label) return variantLabel(props.label);
  return '';
});

const open = async () => {
  isOpen.value = true;
  if (pagination.items.value.length === 0) pagination.refresh();
  await nextTick();
  searchInputRef.value?.focus();
};

const close = () => {
  isOpen.value = false;
};

const toggle = () => (isOpen.value ? close() : open());

const choose = (variant: ProductVariant) => {
  emit('update:modelValue', String(variant.id));
  emit('select', variant);
  close();
};

const onEscape = (event: KeyboardEvent) => {
  if (!isOpen.value) return;
  event.stopPropagation();
  event.preventDefault();
  close();
};

onClickOutside(rootRef, close);
</script>

<template>
  <div ref="rootRef" class="relative" @keydown.esc="onEscape">
    <button
      type="button"
      class="w-full h-10 px-3 bg-background border border-input rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/30 transition-all text-xs font-medium text-foreground flex items-center justify-between gap-2 text-left cursor-pointer"
      :aria-expanded="isOpen"
      aria-haspopup="listbox"
      @click="toggle"
    >
      <span class="truncate">
        <template v-if="selectedLabel">{{ selectedLabel }}</template>
        <span v-else class="text-muted-foreground">Select item...</span>
      </span>
      <ChevronDown :class="['w-3.5 h-3.5 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-180']" aria-hidden="true" />
    </button>

    <div
      v-if="isOpen"
      class="absolute z-30 mt-2 w-full bg-card text-card-foreground border border-border rounded-xl shadow-xl p-2 space-y-2"
    >
      <div class="relative">
        <Search class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          ref="searchInputRef"
          v-model="searchQuery"
          type="text"
          placeholder="Search SKU, product, color, size..."
          aria-label="Search product variants"
          class="w-full h-9 pl-8 pr-8 bg-background border border-input rounded-lg text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
          aria-label="Clear search"
          @click="searchQuery = ''"
        >
          <X class="w-3 h-3" />
        </button>
      </div>

      <div class="max-h-60 overflow-y-auto space-y-0.5" role="listbox" aria-label="Product variant">
        <button
          v-for="variant in options"
          :key="variant.id"
          type="button"
          role="option"
          :aria-selected="String(variant.id) === selectedId"
          :class="['w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer', String(variant.id) === selectedId ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted font-medium']"
          @click="choose(variant)"
        >
          <span class="flex items-center gap-2 min-w-0">
            <span class="font-mono text-[10px] text-muted-foreground shrink-0">{{ variant.sku }}</span>
            <span class="truncate">{{ variant.product }}{{ variant.name ? ` (${variant.name})` : '' }}</span>
          </span>
          <span class="flex items-center gap-2 shrink-0">
            <span class="text-[10px] text-muted-foreground">Stock: {{ variant.current_stock }}</span>
            <Check v-if="String(variant.id) === selectedId" class="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </button>

        <div v-if="pagination.isLoading.value && options.length === 0" class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2" role="status">
          <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" aria-hidden="true" /> Loading variants...
        </div>
        <p v-else-if="!pagination.isLoading.value && options.length === 0" class="py-4 text-center text-xs text-muted-foreground">
          No matching product variants found.
        </p>

        <UiInfiniteScroll
          :has-more="pagination.hasMore.value"
          :is-loading="pagination.isFetchingNextPage.value"
          :error="pagination.error.value"
          :show-end-text="false"
          @load-more="pagination.loadNextPage"
          @retry="pagination.loadNextPage"
        />
      </div>
    </div>
  </div>
</template>
