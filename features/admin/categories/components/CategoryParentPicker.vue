<!-- File: /features/admin/categories/components/CategoryParentPicker.vue -->
<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { onClickOutside } from '@vueuse/core';
import { ChevronDown, Check, Loader2, Search, X } from 'lucide-vue-next';
import { useCategoryService } from '@/composables/useCategoryService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import type { Category } from '@/types';

/**
 * Parent category picker for the category form: searches every category
 * (GET /api/v1/categories/?search=), 10 per page, loading more on scroll.
 * '' means no parent (top-level). The backend rejects a parent that would
 * create a loop.
 */
interface Props {
  modelValue: string | number;
  /** The category being edited: it cannot be its own parent. */
  excludeId?: string | number | null;
  /** The current parent is still being looked up. */
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), { excludeId: null, loading: false });

const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>();

const categoryService = useCategoryService();

const isOpen = ref(false);
const searchQuery = ref('');
const rootRef = ref<HTMLElement | null>(null);
const searchInputRef = ref<HTMLInputElement | null>(null);
const selectedName = ref('');
const selectedSlug = ref('');

const pagination = useInfinitePagination<Category>({
  fetcher: (params) =>
    categoryService.getCategoriesList({ page: params.page, page_size: 10, search: params.search }),
  search: searchQuery,
  pageSize: 10,
  dedupeKey: (c) => String(c.id),
  autoFetch: false
});

const options = computed(() =>
  pagination.items.value.filter((c) => props.excludeId === null || String(c.id) !== String(props.excludeId))
);

const selectedId = computed(() => (props.modelValue === '' || props.modelValue === null ? '' : String(props.modelValue)));

// Show the current parent's name when the form opens with one (edit mode).
watch(
  selectedId,
  async (id) => {
    if (!id) {
      selectedName.value = '';
      selectedSlug.value = '';
      return;
    }
    const known = pagination.items.value.find((c) => String(c.id) === id);
    if (known) {
      selectedName.value = known.name;
      selectedSlug.value = known.slug;
      return;
    }
    selectedName.value = '';
    const details = await categoryService.getCategoryDetails(id);
    if (details && selectedId.value === id) {
      selectedName.value = details.name;
      selectedSlug.value = details.slug;
    }
  },
  { immediate: true }
);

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

const choose = (category: Category | null) => {
  selectedName.value = category?.name ?? '';
  selectedSlug.value = category?.slug ?? '';
  emit('update:modelValue', category ? String(category.id) : '');
  close();
};

// Esc closes the open list only; when it is closed, Esc reaches the modal.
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
      class="w-full h-14 px-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-primary/25 transition-all text-sm font-semibold text-slate-950 dark:text-slate-50 flex items-center justify-between gap-3 text-left cursor-pointer"
      :aria-expanded="isOpen"
      aria-haspopup="listbox"
      :disabled="loading"
      :aria-busy="loading"
      @click="toggle"
    >
      <span class="truncate">
        <span v-if="loading" class="inline-flex items-center gap-2 text-muted-foreground"><Loader2 class="w-3.5 h-3.5 animate-spin" /> Loading...</span>
        <template v-else-if="!selectedId">None (top-level category)</template>
        <template v-else-if="selectedName">
          {{ selectedName }} <span class="font-mono text-[11px] text-muted-foreground">/{{ selectedSlug }}</span>
        </template>
        <span v-else class="inline-flex items-center gap-2 text-muted-foreground"><Loader2 class="w-3.5 h-3.5 animate-spin" /> Category #{{ selectedId }}</span>
      </span>
      <ChevronDown :class="['w-4 h-4 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-180']" aria-hidden="true" />
    </button>

    <div
      v-if="isOpen"
      class="absolute z-30 mt-2 w-full bg-card text-card-foreground border border-border rounded-2xl shadow-xl p-2 space-y-2"
    >
      <div class="relative">
        <Search class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          ref="searchInputRef"
          v-model="searchQuery"
          type="text"
          placeholder="Search categories..."
          aria-label="Search parent categories"
          class="w-full h-9 pl-8 pr-8 bg-background border border-input rounded-xl text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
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

      <div class="max-h-60 overflow-y-auto space-y-0.5" role="listbox" aria-label="Parent category">
        <button
          type="button"
          role="option"
          :aria-selected="!selectedId"
          :class="['w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center justify-between cursor-pointer', !selectedId ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted font-medium']"
          @click="choose(null)"
        >
          None (top-level category)
          <Check v-if="!selectedId" class="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <button
          v-for="category in options"
          :key="category.id"
          type="button"
          role="option"
          :aria-selected="String(category.id) === selectedId"
          :class="['w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer', String(category.id) === selectedId ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted font-medium']"
          @click="choose(category)"
        >
          <span class="flex items-center gap-2 min-w-0">
            <span class="truncate">{{ category.name }}</span>
            <span class="font-mono text-[10px] text-muted-foreground truncate">/{{ category.slug }}</span>
          </span>
          <Check v-if="String(category.id) === selectedId" class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>

        <div v-if="pagination.isLoading.value && options.length === 0" class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2" role="status">
          <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" aria-hidden="true" /> Loading categories...
        </div>
        <p v-else-if="!pagination.isLoading.value && options.length === 0" class="py-4 text-center text-xs text-muted-foreground">
          No matching categories found.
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
