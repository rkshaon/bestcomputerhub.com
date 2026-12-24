<!-- File: /features/admin/products/components/ProductBulkBrandModal.vue -->
<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { Check, Loader2, Search, ArrowLeft } from 'lucide-vue-next';
import { decodeHtmlEntities } from '@/utils';
import { useBrandService } from '@/composables/useBrandService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { describeBulkBrandPreview } from '@/utils/productBulkBrand';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import type { Brand, ProductBulkBrandResult } from '@/types';

/**
 * "Change brand" dialog of /admin/products. Step 1: pick a brand (or "No
 * brand"); the page then asks the server for a dry-run preview. Step 2:
 * the preview is shown and nothing is written until the admin confirms.
 * Display only: the page calls the API and owns the selection.
 */
const props = defineProps<{
  isOpen: boolean;
  selectedCount: number;
  /** Dry-run result for the chosen brand; null while choosing. */
  preview: ProductBulkBrandResult | null;
  isPreviewing: boolean;
  isApplying: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'choose', brand: Brand | null): void;
  (e: 'back'): void;
  (e: 'apply'): void;
}>();

const brandService = useBrandService();
const searchQuery = ref('');

const pagination = useInfinitePagination<Brand>({
  fetcher: async (params) => brandService.getBrandsPaginatedList({
    page: params.page,
    page_size: 10,
    search: params.search
  }),
  search: searchQuery,
  pageSize: 10,
  dedupeKey: (b) => String(b.id),
  autoFetch: false
});

const searchInputRef = ref<HTMLInputElement | null>(null);
const applyButtonRef = ref<HTMLButtonElement | null>(null);
const backButtonRef = ref<HTMLButtonElement | null>(null);
// The control that opened the dialog, so focus can go back to it on close.
let opener: HTMLElement | null = null;

const showPreview = computed(() => props.preview !== null);
const nothingToChange = computed(() => !!props.preview && props.preview.to_change.length === 0);

watch(() => props.isOpen, async (open) => {
  if (open) {
    opener = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    searchQuery.value = '';
    pagination.refresh();
    await nextTick();
    searchInputRef.value?.focus();
  } else {
    const target = opener;
    opener = null;
    await nextTick();
    if (target && target.isConnected) target.focus();
  }
});

// Step 1 (choosing) focuses the search box; step 2 (preview) focuses Apply,
// or Back when there is nothing to apply.
watch(showPreview, async () => {
  if (!props.isOpen) return;
  await nextTick();
  if (showPreview.value) {
    (nothingToChange.value ? backButtonRef.value : applyButtonRef.value)?.focus();
  } else {
    searchInputRef.value?.focus();
  }
});

const previewText = computed(() => (props.preview ? describeBulkBrandPreview(props.preview) : ''));
const sampleNames = computed(() => (props.preview?.to_change ?? []).slice(0, 8));
const moreCount = computed(() => Math.max(0, (props.preview?.to_change.length ?? 0) - sampleNames.value.length));
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    title="Change brand"
    :subtitle="`${selectedCount} selected ${selectedCount === 1 ? 'product' : 'products'}`"
    max-width="max-w-md"
    @close="emit('close')"
  >
    <div class="p-5 space-y-4">
      <p v-if="error" class="text-xs font-medium text-destructive" role="alert">{{ error }}</p>

      <template v-if="!showPreview">
        <div class="relative">
          <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            ref="searchInputRef"
            v-model="searchQuery"
            type="text"
            placeholder="Search brands..."
            class="w-full h-9 pl-8 pr-2.5 text-xs bg-muted/50 border border-input rounded-lg text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        <div class="max-h-64 overflow-y-auto space-y-0.5 p-0.5 text-xs font-medium" :aria-busy="isPreviewing">
          <button
            type="button"
            :disabled="isPreviewing"
            class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-muted flex items-center justify-between cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            @click="emit('choose', null)"
          >
            <span class="italic text-muted-foreground">No brand (clear the brand)</span>
            <Loader2 v-if="isPreviewing" class="w-3.5 h-3.5 animate-spin" />
          </button>
          <button
            v-for="b in pagination.items.value"
            :key="b.id"
            type="button"
            :disabled="isPreviewing"
            class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-muted truncate cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            @click="emit('choose', b)"
          >
            {{ decodeHtmlEntities(b.name) }}
          </button>

          <div v-if="pagination.isLoading.value && pagination.items.value.length === 0" class="py-4 text-center text-muted-foreground flex items-center justify-center gap-2">
            <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" /> Loading brands...
          </div>
          <div v-if="!pagination.isLoading.value && pagination.items.value.length === 0" class="py-4 text-center text-muted-foreground">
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
      </template>

      <template v-else>
        <p class="text-sm font-medium text-foreground">{{ previewText }}</p>
        <ul v-if="sampleNames.length" class="text-xs text-muted-foreground space-y-1 max-h-40 overflow-y-auto">
          <li v-for="item in sampleNames" :key="item.id" class="truncate">
            {{ decodeHtmlEntities(item.name) }}
            <span class="text-muted-foreground/70">
              ({{ item.current_brand ? decodeHtmlEntities(item.current_brand.name) : 'no brand' }} →
              {{ preview?.brand ? decodeHtmlEntities(preview.brand.name) : 'no brand' }})
            </span>
          </li>
          <li v-if="moreCount > 0" class="italic">and {{ moreCount }} more</li>
        </ul>

        <div class="flex items-center justify-between gap-3 pt-1">
          <button
            ref="backButtonRef"
            type="button"
            class="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:bg-muted cursor-pointer"
            :disabled="isApplying"
            @click="emit('back')"
          >
            <ArrowLeft class="w-3.5 h-3.5" /> Back
          </button>
          <button
            ref="applyButtonRef"
            type="button"
            class="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            :disabled="isApplying || nothingToChange"
            @click="emit('apply')"
          >
            <Loader2 v-if="isApplying" class="w-3.5 h-3.5 animate-spin" />
            <Check v-else class="w-3.5 h-3.5" />
            Apply
          </button>
        </div>
      </template>
    </div>
  </UiAdminModal>
</template>
