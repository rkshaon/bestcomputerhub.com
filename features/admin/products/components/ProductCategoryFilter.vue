<!-- File: /features/admin/products/components/ProductCategoryFilter.vue -->
<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import { Search, Filter, ChevronDown, Check, Loader2 } from 'lucide-vue-next';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import { decodeHtmlEntities } from '@/utils';
import type { Category } from '@/types';

const props = defineProps<{
  selectedCategoryIds: string[];
  buttonLabel: string;
  categories: Category[];
  isLoading: boolean;
  hasMore: boolean;
  isFetchingNext: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  (e: 'open'): void;
  (e: 'toggle', categoryId: string | number): void;
  (e: 'clear'): void;
  (e: 'load-more'): void;
}>();

const categorySearchQuery = defineModel<string>('search', { required: true });

const isCategoryDropdownOpen = ref(false);
const categoryDropdownRef = ref<HTMLElement | null>(null);
const categoryDropdownTriggerRef = ref<HTMLButtonElement | null>(null);
const categorySearchInputRef = ref<HTMLInputElement | null>(null);

const toggleCategoryDropdown = async () => {
  isCategoryDropdownOpen.value = !isCategoryDropdownOpen.value;
  if (isCategoryDropdownOpen.value) {
    emit('open');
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

const isCategorySelected = (categoryId: string | number) => {
  return props.selectedCategoryIds.includes(String(categoryId));
};

// Document click / keyboard listeners for popover dismiss
const onDocumentClick = (e: MouseEvent) => {
  const target = e.target as HTMLElement | null;
  if (isCategoryDropdownOpen.value && categoryDropdownRef.value && !categoryDropdownRef.value.contains(target)) {
    closeCategoryDropdown();
  }
};

const onDocumentKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    if (isCategoryDropdownOpen.value) {
      closeCategoryDropdown(true);
      e.stopPropagation();
    }
  }
};

onMounted(() => {
  if (typeof window !== 'undefined') {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);
  }
});

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    document.removeEventListener('click', onDocumentClick);
    document.removeEventListener('keydown', onDocumentKeydown);
  }
});

defineExpose({ close: closeCategoryDropdown });
</script>

<template>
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
        <span class="truncate">{{ buttonLabel }}</span>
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
          @click="$emit('clear')"
          class="text-primary hover:underline font-bold cursor-pointer"
        >
          Clear all ({{ selectedCategoryIds.length }})
        </button>
      </div>

      <!-- Categories Infinite List -->
      <div class="max-h-60 overflow-y-auto space-y-0.5 p-0.5 scrollbar-thin">
        <button
          type="button"
          @click="$emit('clear')"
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
          @click="$emit('toggle', cat.id)"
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

        <!-- Loading spinner when initial loading -->
        <div v-if="isLoading && categories.length === 0" class="py-4 text-center text-muted-foreground flex items-center justify-center gap-2 text-xs">
          <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
          <span>Loading categories...</span>
        </div>

        <!-- Infinite Scroll Sentinel for Next Category Pages -->
        <UiInfiniteScroll
          :has-more="hasMore"
          :is-loading="isFetchingNext"
          :error="error"
          @load-more="$emit('load-more')"
          @retry="$emit('load-more')"
        />
      </div>
    </div>
  </div>
</template>
