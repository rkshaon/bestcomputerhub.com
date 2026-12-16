<!-- File: /features/admin/blog/posts/components/BlogPostFilterBar.vue -->
<script setup lang="ts">
import { ref, nextTick } from 'vue';
import { Search, X, Loader2, Filter, ChevronDown, Check } from 'lucide-vue-next';
import { decodeHtmlEntities } from '@/utils';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import type { Category } from '@/types';

/**
 * Filter row of the admin blog posts list: search, category multi-select
 * popover, status, published date range, author / tag ids, clear and page
 * size. The page owns the filter values (v-models), the category options and
 * the URL sync; the popover's open state lives here and is exposed so the
 * page's document click / Escape handlers can dismiss it.
 */
const props = defineProps<{
  categories: Category[];
  isCategoriesLoading: boolean;
  hasMoreCategories: boolean;
  isFetchingNextCategories: boolean;
  categoriesError: string | null;
  activeCategoriesButtonLabel: string;
  hasActiveFilters: boolean;
}>();

const emit = defineEmits<{
  (e: 'load-more'): void;
  (e: 'refresh-categories'): void;
  (e: 'clear-filters'): void;
}>();

const searchQuery = defineModel<string>('search', { required: true });
const categorySearchQuery = defineModel<string>('categorySearch', { required: true });
const selectedCategoryIds = defineModel<string[]>('categoryIds', { required: true });
const status = defineModel<string | undefined>('status');
const publishedAfter = defineModel<string | undefined>('publishedAfter');
const publishedBefore = defineModel<string | undefined>('publishedBefore');
const authorId = defineModel<number | undefined>('authorId');
const tagId = defineModel<number | undefined>('tagId');
const itemsPerPage = defineModel<number>('itemsPerPage', { required: true });

const isCategoryDropdownOpen = ref(false);
const categoryDropdownRef = ref<HTMLElement | null>(null);
const categoryDropdownTriggerRef = ref<HTMLButtonElement | null>(null);
const categorySearchInputRef = ref<HTMLInputElement | null>(null);

const toggleCategoryDropdown = async () => {
  isCategoryDropdownOpen.value = !isCategoryDropdownOpen.value;
  if (isCategoryDropdownOpen.value) {
    if (props.categories.length === 0) {
      emit('refresh-categories');
    }
    await nextTick();
    categorySearchInputRef.value?.focus();
  } else {
    categoryDropdownTriggerRef.value?.focus();
  }
};

const closeCategoryDropdown = (restoreFocus = false) => {
  if (isCategoryDropdownOpen.value) {
    isCategoryDropdownOpen.value = false;
    if (restoreFocus) {
      nextTick(() => {
        categoryDropdownTriggerRef.value?.focus();
      });
    }
  }
};

const toggleCategorySelection = (categoryId: string | number) => {
  const idStr = String(categoryId);
  const index = selectedCategoryIds.value.indexOf(idStr);
  if (index > -1) {
    selectedCategoryIds.value.splice(index, 1);
  } else {
    selectedCategoryIds.value.push(idStr);
  }
};

const isCategorySelected = (categoryId: string | number) => {
  return selectedCategoryIds.value.includes(String(categoryId));
};

const clearCategorySelection = () => {
  selectedCategoryIds.value = [];
};

defineExpose({ isCategoryDropdownOpen, categoryDropdownRef, closeCategoryDropdown });
</script>

<template>
  <div class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
    <div class="flex flex-wrap items-center gap-3 w-full lg:w-auto">
      <UiSearchInput v-model="searchQuery" placeholder="Search posts..." class="w-full sm:w-64" />
      
      <!-- Category Multi-Select Popover -->
      <div ref="categoryDropdownRef" class="relative">
        <button
          ref="categoryDropdownTriggerRef"
          type="button"
          @click.stop="toggleCategoryDropdown"
          :aria-expanded="isCategoryDropdownOpen"
          class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-xs font-medium cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 transition-all flex items-center justify-between gap-2 min-w-[170px]"
          :class="selectedCategoryIds.length > 0 ? 'border-primary/50 text-foreground font-semibold' : 'text-muted-foreground'"
        >
          <div class="flex items-center gap-1.5 truncate">
            <Filter class="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span class="truncate">{{ activeCategoriesButtonLabel }}</span>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <span 
              v-if="selectedCategoryIds.length > 0" 
              class="px-1.5 py-0.5 text-[10px] font-bold bg-primary text-primary-foreground rounded-full leading-none"
            >
              {{ selectedCategoryIds.length }}
            </span>
            <ChevronDown :class="['w-3.5 h-3.5 transition-transform duration-200', isCategoryDropdownOpen && 'rotate-180']" />
          </div>
        </button>

        <!-- Category Options Popover Menu -->
        <div 
          v-if="isCategoryDropdownOpen"
          @click.stop
          @keydown.esc.stop="closeCategoryDropdown(true)"
          class="absolute left-0 z-30 mt-1.5 w-72 sm:w-80 max-w-[calc(100vw-2rem)] bg-card border border-border rounded-xl shadow-lg p-2 text-xs font-medium animate-in fade-in zoom-in-95 duration-150"
        >
          <!-- Category Search Input inside Popover -->
          <div class="relative mb-2">
            <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              ref="categorySearchInputRef"
              v-model="categorySearchQuery"
              type="text"
              placeholder="Search categories..."
              class="w-full h-8 pl-8 pr-2.5 text-xs bg-muted/50 border border-input rounded-lg text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring/20"
            />
          </div>

          <!-- Clear / Select All action -->
          <div class="flex items-center justify-between px-1 py-1 mb-1 border-b border-border/60 text-[11px]">
            <span class="text-muted-foreground font-semibold">Filter by Category</span>
            <button
              v-if="selectedCategoryIds.length > 0"
              type="button"
              @click="clearCategorySelection"
              class="text-primary hover:underline font-bold cursor-pointer"
            >
              Clear all ({{ selectedCategoryIds.length }})
            </button>
          </div>

          <!-- Categories Infinite List -->
          <div class="max-h-60 overflow-y-auto space-y-0.5 p-0.5 scrollbar-thin">
            <button
              type="button"
              @click="clearCategorySelection"
              :class="[
                'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer gap-2',
                selectedCategoryIds.length === 0 ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted text-foreground'
              ]"
            >
              <div class="flex items-center gap-2 truncate min-w-0">
                <div 
                  class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors"
                  :class="selectedCategoryIds.length === 0 ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background'"
                >
                  <Check v-if="selectedCategoryIds.length === 0" class="w-3 h-3 stroke-[3]" />
                </div>
                <span class="truncate">All Categories</span>
              </div>
            </button>

            <button
              v-for="cat in categories"
              :key="cat.id"
              type="button"
              @click="toggleCategorySelection(cat.id)"
              :class="[
                'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer gap-2',
                isCategorySelected(cat.id) ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted text-foreground'
              ]"
            >
              <div class="flex items-center gap-2 truncate min-w-0">
                <div 
                  class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors"
                  :class="isCategorySelected(cat.id) ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background'"
                >
                  <Check v-if="isCategorySelected(cat.id)" class="w-3 h-3 stroke-[3]" />
                </div>
                <span class="truncate">{{ decodeHtmlEntities(cat.name) }}</span>
              </div>
              <span v-if="cat.slug" class="text-[10px] text-muted-foreground font-mono shrink-0 ml-1">
                /{{ cat.slug }}
              </span>
            </button>

            <!-- Empty Search / List State -->
            <div 
              v-if="categories.length === 0 && !isCategoriesLoading" 
              class="py-3 text-center text-muted-foreground text-xs"
            >
              No categories found.
            </div>

            <!-- Loading spinner when initial loading -->
            <div v-if="isCategoriesLoading && categories.length === 0" class="py-4 text-center text-muted-foreground flex items-center justify-center gap-2 text-xs">
              <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
              <span>Loading categories...</span>
            </div>

            <!-- Infinite Scroll Sentinel for Next Category Pages -->
            <UiInfiniteScroll
              :has-more="hasMoreCategories"
              :is-loading="isFetchingNextCategories"
              :error="categoriesError"
              @load-more="emit('load-more')"
              @retry="emit('load-more')"
            />
          </div>
        </div>
      </div>

      <select v-model="status" class="h-9 px-3 text-xs font-semibold border border-input rounded-lg bg-background text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer">
        <option :value="undefined">All Statuses</option>
        <option value="DRAFT">Draft</option>
        <option value="PUBLISHED">Published</option>
      </select>

      <div class="flex items-center gap-1.5">
        <label class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">From:</label>
        <input v-model="publishedAfter" type="datetime-local" class="h-9 px-2 text-xs border border-input rounded-lg bg-background text-foreground outline-none focus:ring-2 focus:ring-ring/20" />
      </div>
      
      <div class="flex items-center gap-1.5">
        <label class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">To:</label>
        <input v-model="publishedBefore" type="datetime-local" class="h-9 px-2 text-xs border border-input rounded-lg bg-background text-foreground outline-none focus:ring-2 focus:ring-ring/20" />
      </div>

      <input v-model.number="authorId" type="number" placeholder="Author ID" class="h-9 px-2.5 text-xs border border-input rounded-lg w-24 bg-background text-foreground outline-none focus:ring-2 focus:ring-ring/20" />
      <input v-model.number="tagId" type="number" placeholder="Tag ID" class="h-9 px-2.5 text-xs border border-input rounded-lg w-20 bg-background text-foreground outline-none focus:ring-2 focus:ring-ring/20" />
    </div>

    <div class="flex items-center gap-2 self-end lg:self-center shrink-0">
      <!-- Reset / Clear Filters button -->
      <button
        v-if="hasActiveFilters"
        type="button"
        @click="emit('clear-filters')"
        class="h-9 px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer border border-transparent hover:border-border"
        title="Clear all filters"
        aria-label="Clear all filters"
      >
        <X class="w-3.5 h-3.5" />
        <span>Clear Filters</span>
      </button>

      <!-- Items per page selector -->
      <div class="flex items-center gap-1.5 border-l border-border pl-2.5">
        <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</span>
        <select 
          v-model="itemsPerPage"
          class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
        >
          <option :value="5">5 / page</option>
          <option :value="10">10 / page</option>
          <option :value="25">25 / page</option>
          <option :value="50">50 / page</option>
          <option :value="100">100 / page</option>
          <option :value="1000">1000 / page</option>
        </select>
      </div>
    </div>
  </div>
</template>
