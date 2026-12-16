<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { Check, Search, Filter, ChevronDown } from 'lucide-vue-next';
import { useProductService } from '@/composables/useProductService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { decodeHtmlEntities } from '@/utils';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import type { Product } from '@/types';

const props = defineProps<{
  modelValue: string[];
  getProductName: (id: string) => string;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void;
  (e: 'products-loaded', products: Product[]): void;
}>();

const productService = useProductService();

const productSearchQuery = ref('');
const isProductDropdownOpen = ref(false);
const productDropdownRef = ref<HTMLElement | null>(null);
const productDropdownTriggerRef = ref<HTMLButtonElement | null>(null);
const productSearchInputRef = ref<HTMLInputElement | null>(null);

const productPagination = useInfinitePagination<Product>({
  fetcher: async (params) => {
    return await productService.getProductsList({
      page: params.page,
      page_size: 10,
      search: params.search
    });
  },
  search: productSearchQuery,
  pageSize: 10,
  dedupeKey: (p) => String(p.id),
  autoFetch: false
});

watch(
  () => productPagination.items.value,
  (newItems) => {
    emit('products-loaded', newItems);
  },
  { immediate: true, deep: true }
);

const toggleProductDropdown = async () => {
  isProductDropdownOpen.value = !isProductDropdownOpen.value;
  if (isProductDropdownOpen.value) {
    if (productPagination.items.value.length === 0) {
      productPagination.refresh();
    }
    await nextTick();
    productSearchInputRef.value?.focus();
  } else {
    productDropdownTriggerRef.value?.focus();
  }
};

const closeProductDropdown = (restoreFocus = false) => {
  if (isProductDropdownOpen.value) {
    isProductDropdownOpen.value = false;
    if (restoreFocus) {
      nextTick(() => {
        productDropdownTriggerRef.value?.focus();
      });
    }
  }
};

const toggleProductSelection = (product: Product) => {
  const idStr = String(product.id);
  const index = props.modelValue.indexOf(idStr);
  if (index > -1) {
    emit('update:modelValue', props.modelValue.filter((_, i) => i !== index));
  } else {
    emit('products-loaded', [product]);
    emit('update:modelValue', [...props.modelValue, idStr]);
  }
};

const isProductSelected = (product: Product) => {
  const idStr = String(product.id);
  const slugStr = product.slug ? String(product.slug) : '';
  return props.modelValue.includes(idStr) || (slugStr !== '' && props.modelValue.includes(slugStr));
};

const clearProductSelection = () => {
  emit('update:modelValue', []);
};

const activeProductsButtonLabel = computed(() => {
  if (props.modelValue.length === 0) {
    return 'All Products';
  }
  const firstId = props.modelValue[0];
  if (props.modelValue.length === 1 && firstId) {
    return props.getProductName(firstId);
  }
  return `${props.modelValue.length} Products selected`;
});

const onDocumentClick = (e: MouseEvent) => {
  if (productDropdownRef.value && !productDropdownRef.value.contains(e.target as Node)) {
    closeProductDropdown();
  }
};

const onDocumentKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    if (isProductDropdownOpen.value) {
      closeProductDropdown(true);
      e.stopPropagation();
    }
  }
};

onMounted(() => {
  if (typeof window !== 'undefined') {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);
  }
  productPagination.refresh();
});

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    document.removeEventListener('click', onDocumentClick);
    document.removeEventListener('keydown', onDocumentKeydown);
  }
});
</script>

<template>
  <!-- Product Multi-Select Filter Popover -->
  <div ref="productDropdownRef" class="relative">
    <button
      ref="productDropdownTriggerRef"
      type="button"
      @click.stop="toggleProductDropdown"
      :aria-expanded="isProductDropdownOpen"
      class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-xs font-medium cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 transition-all flex items-center justify-between gap-2 min-w-[180px]"
      :class="modelValue.length > 0 ? 'border-primary/50 text-foreground font-semibold' : 'text-muted-foreground'"
    >
      <div class="flex items-center gap-1.5 truncate">
        <Filter class="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <span class="truncate">{{ activeProductsButtonLabel }}</span>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <span 
          v-if="modelValue.length > 0" 
          class="px-1.5 py-0.5 text-[10px] font-bold bg-primary text-primary-foreground rounded-full leading-none"
        >
          {{ modelValue.length }}
        </span>
        <ChevronDown :class="['w-3.5 h-3.5 transition-transform duration-200', isProductDropdownOpen && 'rotate-180']" />
      </div>
    </button>

    <!-- Product Options Popover Menu -->
    <div 
      v-if="isProductDropdownOpen"
      @click.stop
      @keydown.esc.stop="closeProductDropdown(true)"
      class="absolute left-0 z-30 mt-1.5 w-80 max-w-[calc(100vw-2rem)] bg-card border border-border rounded-xl shadow-lg p-2 text-xs font-medium animate-in fade-in zoom-in-95 duration-150"
    >
      <div class="relative mb-2">
        <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          ref="productSearchInputRef"
          v-model="productSearchQuery"
          type="text"
          placeholder="Search products by name, SKU..."
          class="w-full h-8 pl-8 pr-2.5 text-xs bg-muted/50 border border-input rounded-lg text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring/20"
        />
      </div>

      <div class="flex items-center justify-between px-1 py-1 mb-1 border-b border-border/60 text-[11px]">
        <span class="text-muted-foreground font-semibold">Filter by Product</span>
        <button
          v-if="modelValue.length > 0"
          type="button"
          @click="clearProductSelection"
          class="text-primary hover:underline font-bold cursor-pointer"
        >
          Clear all ({{ modelValue.length }})
        </button>
      </div>

      <div class="max-h-60 overflow-y-auto space-y-0.5 p-0.5 scrollbar-thin">
        <button
          type="button"
          @click="clearProductSelection"
          :class="[
            'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between',
            modelValue.length === 0 ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted text-foreground'
          ]"
        >
          <span>All Products</span>
          <Check v-if="modelValue.length === 0" class="w-3.5 h-3.5 text-primary" />
        </button>

        <button
          v-for="prod in productPagination.items.value"
          :key="prod.id"
          type="button"
          @click="toggleProductSelection(prod)"
          :class="[
            'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between gap-2',
            isProductSelected(prod) ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted text-foreground'
          ]"
        >
          <div class="min-w-0 flex-1">
            <div class="truncate text-xs font-medium">{{ decodeHtmlEntities(prod.name) }}</div>
            <div v-if="prod.sku || prod.slug" class="text-[10px] text-muted-foreground truncate">
              <span v-if="prod.sku">SKU: {{ prod.sku }}</span>
              <span v-else-if="prod.slug">Slug: {{ prod.slug }}</span>
            </div>
          </div>
          <div 
            class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors"
            :class="isProductSelected(prod) ? 'bg-primary border-primary text-primary-foreground' : 'border-input bg-background'"
          >
            <Check v-if="isProductSelected(prod)" class="w-3 h-3 stroke-[3]" />
          </div>
        </button>

        <UiInfiniteScroll
          :has-more="productPagination.hasMore.value"
          :is-fetching="productPagination.isFetchingNextPage.value"
          @load-more="productPagination.loadNextPage"
        />
      </div>
    </div>
  </div>
</template>
