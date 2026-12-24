<!-- File: /features/admin/products/components/ProductBrandMenu.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue';
import { onClickOutside, onKeyStroke } from '@vueuse/core';
import { Check, ChevronDown, Loader2, Search } from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import { useBrandService } from '@/composables/useBrandService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import type { Product, Brand } from '@/types';

/**
 * Searchable, paginated brand picker for the storefront product details
 * page's "Brand" chip — same trigger+popover shell as
 * ProductAvailabilityMenu.vue, but the option list is a large, searchable
 * set (mirroring ProductFormModal.vue's brand picker) rather than a fixed
 * handful of statuses.
 *
 * Permission-gated by the page: render this component only for users who
 * may edit products (`product_api.change_product`); the page's handler
 * refuses without it and the backend PATCH is the enforcement boundary.
 */
const props = defineProps<{
  product: Product;
  /** Busy state while the brand PATCH is in flight. */
  toggling?: boolean;
}>();

const emit = defineEmits<{
  // Emits the full brand (or null for "No brand") rather than just its id:
  // the PATCH response's `brand` field comes back as a bare numeric id, not
  // a nested object, so the caller needs the name/slug it already has here
  // to update its optimistic local state correctly.
  (e: 'change', brand: Brand | null): void;
}>();

const brandService = useBrandService();

const open = ref(false);
const root = ref<HTMLElement | null>(null);
const searchInputRef = ref<HTMLInputElement | null>(null);
const searchQuery = ref('');

onClickOutside(root, () => { open.value = false; });
onKeyStroke('Escape', () => { open.value = false; });

const pagination = useInfinitePagination<Brand>({
  fetcher: async (params) => {
    return await brandService.getBrandsPaginatedList({
      page: params.page,
      page_size: 10,
      search: params.search
    });
  },
  search: searchQuery,
  pageSize: 10,
  dedupeKey: (b) => String(b.id),
  autoFetch: false
});

const currentBrandId = computed<number | null>(() => {
  const id = props.product.brandObj?.id;
  return id !== undefined && id !== null ? Number(id) : null;
});

const currentBrandName = computed<string>(() => {
  return props.product.brandObj?.name
    ? decodeHtmlEntities(props.product.brandObj.name)
    : 'N/A';
});

const toggle = () => {
  open.value = !open.value;
  if (open.value && pagination.items.value.length === 0) {
    pagination.refresh();
  }
};

const choose = (brand: Brand | null) => {
  open.value = false;
  const brandId = brand ? Number(brand.id) : null;
  if (brandId === currentBrandId.value) return;
  emit('change', brand);
};
</script>

<template>
  <div ref="root" class="relative inline-flex">
    <button
      type="button"
      class="inline-flex items-center gap-1.5 px-2 py-0.5 bg-card rounded-md border border-border text-xs cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
      :disabled="toggling"
      aria-haspopup="menu"
      :aria-expanded="open"
      title="Change brand"
      aria-label="Change product brand"
      @click="toggle"
    >
      <span class="text-muted-foreground font-medium">Brand:</span>
      <Loader2 v-if="toggling" class="w-3 h-3 animate-spin" />
      <span v-else class="font-semibold text-foreground">{{ currentBrandName }}</span>
      <ChevronDown class="w-3 h-3 text-muted-foreground" />
    </button>

    <div
      v-if="open"
      @click.stop
      @keydown.esc.stop="open = false"
      class="absolute left-0 top-full z-30 mt-1.5 w-64 bg-card border border-border rounded-xl shadow-lg p-2.5 text-xs font-medium"
      role="menu"
      aria-label="Brand"
    >
      <div class="relative mb-2">
        <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          ref="searchInputRef"
          v-model="searchQuery"
          type="text"
          placeholder="Search brands..."
          class="w-full h-8 pl-8 pr-2.5 text-xs bg-muted/50 border border-input rounded-lg text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring/20"
        />
      </div>

      <div class="max-h-52 overflow-y-auto space-y-0.5 p-0.5 scrollbar-thin">
        <button
          type="button"
          role="menuitemradio"
          :aria-checked="currentBrandId === null"
          :disabled="toggling"
          class="w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          :class="currentBrandId === null ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted text-foreground'"
          @click="choose(null)"
        >
          <span class="truncate italic text-muted-foreground">No brand</span>
          <Check v-if="currentBrandId === null" class="w-3.5 h-3.5 shrink-0 text-primary" />
        </button>

        <button
          v-for="b in pagination.items.value"
          :key="b.id"
          type="button"
          role="menuitemradio"
          :aria-checked="currentBrandId === Number(b.id)"
          :disabled="toggling"
          class="w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          :class="currentBrandId === Number(b.id) ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted text-foreground'"
          @click="choose(b)"
        >
          <span class="truncate">{{ decodeHtmlEntities(b.name) }}</span>
          <Check v-if="currentBrandId === Number(b.id)" class="w-3.5 h-3.5 shrink-0 text-primary" />
        </button>

        <div v-if="pagination.isLoading.value && pagination.items.value.length === 0" class="py-4 text-center text-muted-foreground flex items-center justify-center gap-2 text-xs">
          <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
          <span>Loading brands...</span>
        </div>
        <div v-if="!pagination.isLoading.value && pagination.items.value.length === 0" class="py-4 text-center text-muted-foreground text-xs">
          No matching brands found.
        </div>

        <UiInfiniteScroll
          :has-more="pagination.hasMore.value"
          :is-loading="pagination.isFetchingNextPage.value"
          :error="pagination.error.value"
          @load-more="pagination.loadNextPage"
          @retry="pagination.loadNextPage"
        />
      </div>
    </div>
  </div>
</template>
