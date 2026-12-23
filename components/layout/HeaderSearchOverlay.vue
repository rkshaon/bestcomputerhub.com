<!-- File: /components/layout/HeaderSearchOverlay.vue -->
<script setup lang="ts">
import { navigateTo } from '#app';
import { ref, computed, watch, onUnmounted } from 'vue';
import { refDebounced } from '@vueuse/core';
import { Search, X, ArrowRight, AlertCircle, Loader2, Package } from 'lucide-vue-next';
import { useProductService } from '@/composables/useProductService';
import { formatCurrency, decodeHtmlEntities } from '@/utils';
import { getProductAvailability } from '@/utils/productAvailability';
import type { Category, Product } from '@/types';

interface Props {
  searchQuery?: string;
  isExpanded?: boolean;
  categories?: Category[];
  allCategories?: Category[];
}

const props = withDefaults(defineProps<Props>(), {
  searchQuery: '',
  isExpanded: false,
  categories: () => [],
  allCategories: () => []
});

const emit = defineEmits<{
  (e: 'update:searchQuery', value: string): void;
  (e: 'update:isExpanded', value: boolean): void;
  (e: 'close'): void;
  (e: 'submit'): void;
}>();

const productService = useProductService();

const containerRef = ref<HTMLElement | null>(null);
const searchInputRef = ref<HTMLInputElement | null>(null);

const searchQueryModel = computed({
  get: () => props.searchQuery,
  set: (val: string) => emit('update:searchQuery', val)
});

// Debounce search query input by 300ms
const debouncedSearchQuery = refDebounced(searchQueryModel, 300);

const searchResults = ref<Product[]>([]);
const totalResultCount = ref(0);
const isSearching = ref(false);
const searchError = ref<string | null>(null);
const isOpen = ref(false);

const resultCountText = computed(() => {
  const showing = searchResults.value.length;
  const total = totalResultCount.value;
  if (showing === 0 || total === 0) return '';
  const noun = total === 1 ? 'product' : 'products';
  return `Showing ${showing} out of ${total} ${noun}`;
});

let currentRequestId = 0;

// Watch immediate input changes
watch(searchQueryModel, (newQuery) => {
  const trimmed = newQuery.trim();
  if (trimmed.length < 1) {
    currentRequestId++;
    searchResults.value = [];
    totalResultCount.value = 0;
    isSearching.value = false;
    searchError.value = null;
    isOpen.value = false;
  } else {
    isSearching.value = true;
    searchError.value = null;
    isOpen.value = true;
  }
});

// Watch debounced query to perform the API request
watch(debouncedSearchQuery, async (newQuery) => {
  const trimmed = newQuery.trim();
  if (trimmed.length < 1) {
    searchResults.value = [];
    totalResultCount.value = 0;
    isSearching.value = false;
    searchError.value = null;
    return;
  }

  const requestId = ++currentRequestId;
  const HEADER_SEARCH_LIMIT = 10;
  isSearching.value = true;
  searchError.value = null;

  try {
    const res = await productService.getProductsList({
      search: trimmed,
      page_size: HEADER_SEARCH_LIMIT
    });

    // Discard stale in-flight responses if a newer search was triggered
    if (requestId !== currentRequestId) {
      return;
    }

    searchResults.value = (res?.results || []).slice(0, HEADER_SEARCH_LIMIT);
    totalResultCount.value = typeof res?.count === 'number' ? res.count : searchResults.value.length;
  } catch (err: any) {
    if (requestId !== currentRequestId) {
      return;
    }
    console.error('Header search error:', err);
    searchError.value = 'Failed to load matching products.';
    searchResults.value = [];
    totalResultCount.value = 0;
  } finally {
    if (requestId === currentRequestId) {
      isSearching.value = false;
    }
  }
});

const closeDropdown = () => {
  isOpen.value = false;
};

const handleInputFocus = () => {
  if (searchQueryModel.value.trim().length >= 1) {
    isOpen.value = true;
  }
};

const handleSearchSubmit = () => {
  if (searchQueryModel.value.trim()) {
    navigateTo({ path: '/shop-now/', query: { q: searchQueryModel.value.trim() } });
    closeDropdown();
    emit('submit');
  }
};

const handleClear = () => {
  searchQueryModel.value = '';
  totalResultCount.value = 0;
  closeDropdown();
  searchInputRef.value?.focus();
};

if (process.client) {
  const handleWindowClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    if (
      isOpen.value &&
      containerRef.value &&
      !containerRef.value.contains(target)
    ) {
      closeDropdown();
    }
  };

  const handleWindowKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && isOpen.value) {
      closeDropdown();
    }
  };

  window.addEventListener('click', handleWindowClick);
  window.addEventListener('keydown', handleWindowKeydown);

  onUnmounted(() => {
    window.removeEventListener('click', handleWindowClick);
    window.removeEventListener('keydown', handleWindowKeydown);
  });
}

defineExpose({
  focus: () => searchInputRef.value?.focus()
});
</script>

<template>
  <div ref="containerRef" class="flex-1 min-w-0 flex items-center gap-3 relative">
    <!-- Desktop Search Input Bar -->
    <div class="flex relative group flex-1 min-w-0 rounded-md md:rounded-xl focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300 ease-in-out md:translate-y-0.5">
      <input 
        ref="searchInputRef"
        v-model="searchQueryModel"
        type="text" 
        placeholder="Search products, brands or models..." 
        aria-label="Search items"
        class="flex-1 min-w-0 bg-background border border-r-0 border-input rounded-l-md md:rounded-l-xl rounded-r-none outline-none h-10 md:h-[30px] text-sm md:text-xs md:py-0 pl-4 pr-8 transition-all duration-200 text-slate-900 placeholder:text-muted-foreground focus:border-primary shadow-xs"
        @focus="handleInputFocus"
        @keyup.enter="handleSearchSubmit"
      />
      <button 
        v-if="searchQueryModel" 
        type="button" 
        @click="handleClear"
        class="absolute right-12 md:right-[47px] top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs p-1 md:p-0 md:w-6 md:h-6 md:flex md:items-center md:justify-center rounded hover:bg-muted/50 cursor-pointer z-10"
        aria-label="Clear search text"
      >
        <X class="w-4 h-4 md:w-3.5 md:h-3.5" />
      </button>
      <button 
        type="button"
        @click="handleSearchSubmit"
        class="shrink-0 w-11 md:w-[43px] h-10 md:h-[30px] appearance-none border-0 border-none border-transparent outline-none focus:outline-none focus-visible:outline-none ring-0 focus:ring-0 focus-visible:ring-0 shadow-none bg-brand text-primary-foreground rounded-r-md md:rounded-r-xl rounded-l-none flex items-center justify-center hover:bg-brand/90 transition-colors cursor-pointer"
        aria-label="Search"
        title="Search"
      >
        <Search class="w-4 h-4" />
      </button>
    </div>

    <!-- Search Results Dropdown Panel -->
    <transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-2 scale-[0.99]"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 -translate-y-2 scale-[0.99]"
    >
      <div 
        v-if="isOpen && searchQueryModel.trim().length >= 1" 
        class="absolute top-full left-0 right-0 z-50 mt-1.5 bg-header-card border border-header-border rounded-2xl p-4 sm:p-5 overflow-hidden space-y-3 max-h-[75vh] overflow-y-auto text-header-card-foreground"
      >
        <!-- Header with matching count label and View all results button -->
        <div class="flex items-center justify-between border-b border-header-border pb-2.5 gap-3">
          <div class="text-xs text-header-muted-foreground font-medium truncate">
            <span v-if="!isSearching && !searchError && resultCountText">
              {{ resultCountText }}
            </span>
          </div>

          <button
            type="button"
            @click="handleSearchSubmit"
            class="text-xs font-bold text-header-primary hover:underline flex items-center gap-1 cursor-pointer shrink-0 ml-auto"
          >
            <span>View all results</span>
            <ArrowRight class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Loading State -->
        <div v-if="isSearching" class="py-8 flex items-center justify-center gap-2 text-xs text-header-muted-foreground animate-pulse">
          <Loader2 class="w-4 h-4 text-header-primary animate-spin" />
          <span>Searching catalog database...</span>
        </div>

        <!-- Error State -->
        <div v-else-if="searchError" class="py-6 px-4 text-center space-y-1.5 text-header-muted-foreground">
          <AlertCircle class="w-5 h-5 text-destructive mx-auto" />
          <p class="text-xs font-medium text-destructive">{{ searchError }}</p>
          <p class="text-[11px] text-header-muted-foreground">Please try again or press Enter to view all results.</p>
        </div>

        <!-- Populated Results Grid -->
        <div v-else-if="searchResults.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <NuxtLink
            v-for="product in searchResults"
            :key="product.id"
            :to="`/product/${product.slug}/`"
            @click="closeDropdown"
            class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-header-accent border border-transparent hover:border-header-border transition-all group"
          >
            <div class="w-12 h-12 rounded-lg bg-header-muted flex items-center justify-center overflow-hidden shrink-0 border border-header-border">
              <img 
                v-if="product.images && product.images.length > 0" 
                :src="product.images[0]" 
                :alt="decodeHtmlEntities(product.name)" 
                class="w-full h-full object-contain p-1 group-hover:scale-105 transition-transform" 
              />
              <Package v-else class="w-6 h-6 text-header-muted-foreground/50" />
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-xs font-bold text-header-card-foreground truncate group-hover:text-header-primary transition-colors">
                {{ decodeHtmlEntities(product.name) }}
              </p>
              <div class="flex items-center gap-2 mt-0.5">
                <span v-if="getProductAvailability(product).priceVisible" class="text-xs font-extrabold text-header-primary">{{ formatCurrency(product.price) }}</span>
                <span v-else class="text-[10px] font-semibold text-header-muted-foreground">{{ getProductAvailability(product).priceLabel }}</span>
                <span v-if="product.brand" class="text-[10px] text-header-muted-foreground uppercase tracking-wider font-semibold truncate">
                  {{ decodeHtmlEntities(typeof product.brand === 'object' && product.brand !== null ? (product.brand.name || '') : String(product.brand || '')) }}
                </span>
              </div>
            </div>
          </NuxtLink>
        </div>

        <!-- Empty Results State -->
        <div v-else class="py-8 text-center space-y-1">
          <p class="text-xs font-medium text-header-muted-foreground">
            No matching products found for "<span class="font-bold text-header-card-foreground">{{ searchQueryModel }}</span>"
          </p>
          <p class="text-[11px] text-header-muted-foreground/80">
            Try searching for GPU models, processors, RAM modules, or brand names.
          </p>
        </div>
      </div>
    </transition>
  </div>
</template>
