<!-- File: /features/admin/purchases/components/PurchaseSupplierPicker.vue -->
<script setup lang="ts">
import { ref, computed, nextTick } from 'vue';
import { onClickOutside } from '@vueuse/core';
import { ChevronDown, Check, Loader2, Search, X } from 'lucide-vue-next';
import { useSupplierService } from '@/composables/useSupplierService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import type { Supplier } from '@/types/supplier';

interface Props {
  modelValue: string | number;
  label?: { id: number; name: string } | null;
  placeholder?: string;
}

const props = withDefaults(defineProps<Props>(), { label: null, placeholder: 'Select supplier...' });

const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>();

const supplierService = useSupplierService();

const isOpen = ref(false);
const searchQuery = ref('');
const rootRef = ref<HTMLElement | null>(null);
const searchInputRef = ref<HTMLInputElement | null>(null);

const pagination = useInfinitePagination<Supplier>({
  fetcher: (params) => supplierService.getSuppliersPage({ page: params.page, page_size: 10, search: params.search }),
  search: searchQuery,
  pageSize: 10,
  dedupeKey: (s) => String(s.id),
  autoFetch: false
});

const options = computed(() => pagination.items.value);

const selectedId = computed(() => (props.modelValue === '' || props.modelValue === null ? '' : String(props.modelValue)));

const selectedLabel = computed(() => {
  if (!selectedId.value) return '';
  const known = pagination.items.value.find((s) => String(s.id) === selectedId.value);
  if (known) return known.name;
  if (props.label) return props.label.name;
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

const choose = (supplier: Supplier) => {
  emit('update:modelValue', String(supplier.id));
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
        <span v-else class="text-muted-foreground">{{ placeholder }}</span>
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
          placeholder="Search suppliers..."
          aria-label="Search suppliers"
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

      <div class="max-h-60 overflow-y-auto space-y-0.5" role="listbox" aria-label="Supplier">
        <button
          v-for="supplier in options"
          :key="supplier.id"
          type="button"
          role="option"
          :aria-selected="String(supplier.id) === selectedId"
          :class="['w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer', String(supplier.id) === selectedId ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted font-medium']"
          @click="choose(supplier)"
        >
          <span class="truncate">{{ supplier.name }}</span>
          <Check v-if="String(supplier.id) === selectedId" class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>

        <div v-if="pagination.isLoading.value && options.length === 0" class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2" role="status">
          <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" aria-hidden="true" /> Loading suppliers...
        </div>
        <p v-else-if="!pagination.isLoading.value && options.length === 0" class="py-4 text-center text-xs text-muted-foreground">
          No matching suppliers found.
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
