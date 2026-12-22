<!-- File: /features/admin/categories/components/CategoryViewModal.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue';
import { Loader2, X, ChevronRight, AlertCircle } from 'lucide-vue-next';
import { useCategoryService } from '@/composables/useCategoryService';
import type { Category } from '@/types';

interface Props {
  isOpen: boolean;
  category: Category | null;
  isResolving?: boolean;
  categories?: Category[];
}

const props = withDefaults(defineProps<Props>(), {
  category: null,
  isResolving: false,
  categories: () => []
});

const emit = defineEmits<{
  (e: 'close'): void;
  /** Open another category's details (a subcategory). */
  (e: 'view-category', category: Category): void;
}>();

const categoryService = useCategoryService();

// Direct subcategories, loaded each time the modal opens so a category added
// a moment ago is included.
const subcategories = ref<Category[]>([]);
const isLoadingSubcategories = ref(false);
const subcategoriesError = ref(false);
let subcategoriesRequest = 0;

const loadSubcategories = async () => {
  const request = ++subcategoriesRequest;
  const id = props.category?.id;
  subcategories.value = [];
  subcategoriesError.value = false;
  if (!props.isOpen || id === undefined || id === null || id === '') {
    isLoadingSubcategories.value = false;
    return;
  }
  isLoadingSubcategories.value = true;
  try {
    const children = await categoryService.getCategoryChildrenBatch([id], { force: true, throwOnError: true });
    if (request !== subcategoriesRequest) return;
    subcategories.value = children.filter(c => String(c.parentCategoryId) === String(id));
  } catch {
    if (request !== subcategoriesRequest) return;
    subcategoriesError.value = true;
  } finally {
    if (request === subcategoriesRequest) isLoadingSubcategories.value = false;
  }
};

watch(
  () => [props.isOpen, props.category?.id] as const,
  loadSubcategories,
  { immediate: true }
);

const getParentName = (parentId?: string): string => {
  if (!parentId) return 'None (main category)';
  const matched = props.categories?.find(c => String(c.id) === String(parentId));
  return matched ? matched.name : parentId;
};
</script>

<template>
  <div 
    v-if="isOpen && category" 
    @click.self="emit('close')" 
    class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 cursor-pointer"
  >
    <div class="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] w-full max-w-lg shadow-2xl relative overflow-hidden flex flex-col animate-in scale-in duration-300 cursor-default">
      
      <!-- Loading overlay inside modal -->
      <div v-if="isResolving" class="absolute inset-0 bg-white/80 dark:bg-slate-950/80 backdrop-blur-sm z-40 flex items-center justify-center">
        <div class="flex flex-col items-center justify-center gap-3">
          <Loader2 class="w-8 h-8 animate-spin text-primary" />
          <p class="text-xs font-bold text-muted-foreground uppercase tracking-widest animate-pulse">Loading category details...</p>
        </div>
      </div>

      <div class="p-8 border-b border-slate-100 dark:border-slate-900 flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-slate-400">Category details</span>
          <h3 class="text-2xl font-display font-black tracking-tight mt-0.5">Category</h3>
        </div>
        <button 
          type="button"
          @click="emit('close')" 
          aria-label="Close modal" 
          class="w-10 h-10 border border-slate-100 dark:border-slate-800 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 transition-colors cursor-pointer"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <div class="p-8 space-y-6 overflow-y-auto max-h-[60vh]">
        <div class="flex items-center gap-5 p-6 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800/85">
          <div class="w-16 h-16 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl flex items-center justify-center shadow-md overflow-hidden shrink-0 text-3xl">
            <span>{{ category.icon || '📁' }}</span>
          </div>
          <div>
            <h4 class="text-lg font-black font-display tracking-tight text-slate-900 dark:text-slate-100 leading-tight">{{ category.name }}</h4>
            <p class="text-xs font-mono text-primary font-bold mt-1 uppercase tracking-wider">{{ category.slug }}</p>
            <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
              Parent: {{ getParentName(category.parentCategoryId) }}
            </p>
          </div>
        </div>

        <div class="space-y-4">
          <div class="space-y-2">
            <p class="text-[10px] uppercase font-bold tracking-widest text-slate-400">Short Description Title</p>
            <div class="bg-slate-50/50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-900 text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
              <p v-if="category.short_description_title" class="whitespace-pre-line">{{ category.short_description_title }}</p>
              <p v-else class="italic text-xs text-slate-400">No short description title provided.</p>
            </div>
          </div>

          <div class="space-y-2">
            <p class="text-[10px] uppercase font-bold tracking-widest text-slate-400">Short Description</p>
            <div class="bg-slate-50/50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-900 text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
              <p v-if="category.short_description" class="whitespace-pre-line">{{ category.short_description }}</p>
              <p v-else class="italic text-xs text-slate-400">No short description provided.</p>
            </div>
          </div>

          <div class="space-y-2">
            <p class="text-[10px] uppercase font-bold tracking-widest text-slate-400">Full description</p>
            <div 
              class="prose prose-sm prose-slate dark:prose-invert max-w-none text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium bg-slate-50/50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-900 overflow-x-auto"
            >
              <div v-if="category.description" v-html="category.description" class="space-y-2"></div>
              <p v-else class="italic font-medium text-xs text-slate-400">"No description yet."</p>
            </div>
          </div>

          <div class="space-y-2" aria-live="polite">
            <p class="text-[10px] uppercase font-bold tracking-widest text-slate-400">
              Subcategories<span v-if="!isLoadingSubcategories && !subcategoriesError"> ({{ subcategories.length }})</span>
            </p>
            <div v-if="isLoadingSubcategories" class="flex items-center gap-2 p-4 text-xs text-slate-400" role="status">
              <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" aria-hidden="true" /> Loading subcategories...
            </div>
            <div v-else-if="subcategoriesError" class="flex items-center justify-between gap-3 p-4 rounded-2xl border border-rose-100 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/20 text-xs text-rose-600 dark:text-rose-400">
              <span class="flex items-center gap-2"><AlertCircle class="w-4 h-4 shrink-0" aria-hidden="true" /> Subcategories could not be loaded.</span>
              <button type="button" class="font-bold underline cursor-pointer" @click="loadSubcategories">Try again</button>
            </div>
            <p v-else-if="subcategories.length === 0" class="p-4 rounded-2xl border border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900/50 text-xs italic text-slate-400">
              This category has no subcategories yet.
            </p>
            <ul v-else class="max-h-56 overflow-y-auto rounded-2xl border border-slate-100 dark:border-slate-900 divide-y divide-slate-100 dark:divide-slate-900">
              <li v-for="child in subcategories" :key="child.id">
                <button
                  type="button"
                  class="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                  :aria-label="`View details of ${child.name}`"
                  @click="emit('view-category', child)"
                >
                  <span class="min-w-0">
                    <span class="block text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{{ child.name }}</span>
                    <span class="block text-[10px] font-mono text-slate-400 truncate">{{ child.slug }}</span>
                  </span>
                  <span class="flex items-center gap-2 shrink-0 text-[10px] font-bold text-slate-400">
                    <span v-if="child.has_children">Has subcategories</span>
                    <ChevronRight class="w-4 h-4" aria-hidden="true" />
                  </span>
                </button>
              </li>
            </ul>
          </div>

          <div class="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-900">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-bold uppercase tracking-widest text-slate-400">Category ID</span>
              <span class="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">{{ category.id }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-bold uppercase tracking-widest text-slate-400">Display order</span>
              <span class="text-xs font-mono font-extrabold text-slate-900 dark:text-white">{{ category.order !== undefined ? category.order : 0 }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="p-8 border-t border-slate-100 dark:border-slate-900 flex items-center justify-end bg-slate-50/50 dark:bg-slate-900/50">
        <button 
          type="button"
          @click="emit('close')" 
          class="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 px-6 py-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  </div>
</template>
