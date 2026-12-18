<!-- File: /features/admin/categories/components/CategoryFormModal.vue -->
<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { X, AlertCircle, Loader2, ChevronDown, CheckCircle2 } from 'lucide-vue-next';
import UiRichTextEditor from '@/components/ui/UiRichTextEditor.vue';
import CategoryParentPicker from './CategoryParentPicker.vue';
import { useCategoryService } from '@/composables/useCategoryService';
import { toastSuccess, toastError, extractErrorMessage } from '@/composables/useToast';
import { previewCategorySlug } from '@/utils/categorySlug';
import type { Category } from '@/types';

interface Props {
  isOpen: boolean;
  mode: 'create' | 'edit';
  category?: Category | null;
  categories?: Category[];
  isResolving?: boolean;
  canSetMenu?: boolean;
  /** Parent to pre-select when adding ("Add subcategory"). */
  initialParentId?: string;
}

const props = withDefaults(defineProps<Props>(), {
  category: null,
  categories: () => [],
  isResolving: false,
  canSetMenu: false,
  initialParentId: ''
});

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
  (e: 'show-in-list', name: string): void;
}>();

const categoryService = useCategoryService();

const isSubmitPending = ref(false);
const formError = ref<string | null>(null);
const categoryNameInput = ref<HTMLInputElement | null>(null);
const showMoreOptions = ref(false);
// Set after a successful add: the form is replaced by a confirmation.
const createdCategory = ref<{ name: string; slug: string } | null>(null);

const formPayload = ref({
  id: '' as string | number,
  name: '',
  slug: '',
  short_description_title: '',
  short_description: '',
  description: '',
  parentCategoryId: '' as string | number,
  show_in_menu: false
});

const originalCategoryDetails = ref<{
  name: string;
  slug: string;
  short_description_title: string;
  short_description: string;
  description: string;
  parentCategoryId: string | number;
  show_in_menu: boolean;
} | null>(null);

const populateForm = () => {
  formError.value = null;
  createdCategory.value = null;
  if (props.mode === 'create') {
    formPayload.value = {
      id: '',
      name: '',
      slug: '',
      short_description_title: '',
      short_description: '',
      description: '',
      parentCategoryId: props.initialParentId || '',
      show_in_menu: false
    };
    originalCategoryDetails.value = null;
    showMoreOptions.value = false;
  } else if (props.mode === 'edit' && props.category) {
    const cat = props.category;
    formPayload.value = {
      id: cat.id,
      name: cat.name || '',
      slug: cat.slug || '',
      short_description_title: cat.short_description_title || '',
      short_description: cat.short_description || '',
      description: cat.description || '',
      parentCategoryId: cat.parentCategoryId || '',
      show_in_menu: cat.show_in_menu ?? true
    };
    originalCategoryDetails.value = {
      name: cat.name || '',
      slug: cat.slug || '',
      short_description_title: cat.short_description_title || '',
      short_description: cat.short_description || '',
      description: cat.description || '',
      parentCategoryId: cat.parentCategoryId || '',
      show_in_menu: cat.show_in_menu ?? true
    };
    showMoreOptions.value = true;
    if (!cat.parentCategoryId) loadCurrentParent(String(cat.id));
  }
};

// The category detail response carries no parent, so edit mode reads it from
// the category's path (root -> ... -> parent -> category).
const isParentLoading = ref(false);
let parentRequest = 0;

const loadCurrentParent = async (categoryId: string) => {
  const request = ++parentRequest;
  isParentLoading.value = true;
  try {
    const path = await categoryService.getCategoryPath(categoryId);
    if (request !== parentRequest || String(formPayload.value.id) !== categoryId) return;
    const parent = path.length > 1 ? path[path.length - 2] : null;
    if (!parent || formPayload.value.parentCategoryId) return;
    formPayload.value.parentCategoryId = String(parent.id);
    if (originalCategoryDetails.value) {
      originalCategoryDetails.value.parentCategoryId = String(parent.id);
    }
  } catch {
    // Leave the picker on "None"; an untouched picker sends no parent change.
  } finally {
    if (request === parentRequest) isParentLoading.value = false;
  }
};

watch(
  [() => props.isOpen, () => props.category, () => props.mode],
  ([isOpen]) => {
    if (isOpen) {
      populateForm();
      nextTick(() => {
        categoryNameInput.value?.focus();
      });
    }
  },
  { immediate: true }
);

// Create mode: the slug is a read-only preview. It is not sent; the backend
// generates it from the name and adds a number if it is already taken.
const generateCustomSlug = () => {
  if (props.mode === 'create') {
    formPayload.value.slug = previewCategorySlug(formPayload.value.name);
  }
};

const submitCreateCategory = async () => {
  formError.value = null;
  if (!formPayload.value.name.trim()) {
    formError.value = 'Please enter a category name.';
    return;
  }

  isSubmitPending.value = true;
  try {
    const created = await categoryService.createCategory({
      name: formPayload.value.name.trim(),
      short_description_title: formPayload.value.short_description_title?.trim() || '',
      short_description: formPayload.value.short_description?.trim() || '',
      description: formPayload.value.description,
      parentCategoryId: formPayload.value.parentCategoryId ? String(formPayload.value.parentCategoryId) : undefined,
      show_in_menu: props.canSetMenu ? Boolean(formPayload.value.show_in_menu) : undefined
    });

    createdCategory.value = {
      name: created?.name || formPayload.value.name.trim(),
      slug: created?.slug || ''
    };
    emit('saved');
  } catch (err: any) {
    const msg = extractErrorMessage(err, 'Could not add the category. Please try again.');
    formError.value = msg;
    toastError(msg);
  } finally {
    isSubmitPending.value = false;
  }
};

const submitUpdateCategory = async () => {
  formError.value = null;
  if (!formPayload.value.name.trim()) {
    formError.value = 'Please enter a category name.';
    return;
  }
  if (!formPayload.value.slug.trim()) {
    formError.value = 'Please enter the web address name (slug).';
    return;
  }

  isSubmitPending.value = true;

  const payload: any = {};
  if (originalCategoryDetails.value) {
    const orig = originalCategoryDetails.value;

    const currentName = formPayload.value.name.trim();
    if (currentName !== orig.name.trim()) {
      payload.name = currentName;
    }

    const currentSlug = formPayload.value.slug.trim().toLowerCase();
    if (currentSlug !== orig.slug.trim().toLowerCase()) {
      payload.slug = currentSlug;
    }

    const currentShortDescTitle = (formPayload.value.short_description_title || '').trim();
    const origShortDescTitle = (orig.short_description_title || '').trim();
    if (currentShortDescTitle !== origShortDescTitle) {
      payload.short_description_title = currentShortDescTitle;
    }

    const currentShortDesc = (formPayload.value.short_description || '').trim();
    const origShortDesc = (orig.short_description || '').trim();
    if (currentShortDesc !== origShortDesc) {
      payload.short_description = currentShortDesc;
    }

    const currentDesc = formPayload.value.description;
    if (currentDesc !== orig.description) {
      payload.description = currentDesc;
    }

    const currentParent = formPayload.value.parentCategoryId ? String(formPayload.value.parentCategoryId) : '';
    const origParent = orig.parentCategoryId ? String(orig.parentCategoryId) : '';
    if (currentParent !== origParent) {
      payload.parentCategoryId = currentParent || '';
    }

    const currentShow = formPayload.value.show_in_menu !== undefined ? Boolean(formPayload.value.show_in_menu) : true;
    const origShow = orig.show_in_menu !== undefined ? Boolean(orig.show_in_menu) : true;
    if (currentShow !== origShow) {
      payload.show_in_menu = currentShow;
    }
  } else {
    payload.name = formPayload.value.name.trim();
    payload.slug = formPayload.value.slug.trim();
    payload.short_description_title = (formPayload.value.short_description_title || '').trim();
    payload.short_description = (formPayload.value.short_description || '').trim();
    payload.description = formPayload.value.description;
    payload.parentCategoryId = formPayload.value.parentCategoryId ? String(formPayload.value.parentCategoryId) : undefined;
    payload.show_in_menu = formPayload.value.show_in_menu;
  }

  if (Object.keys(payload).length === 0) {
    toastSuccess(`Category [${formPayload.value.name}] updated successfully.`);
    emit('saved');
    emit('close');
    isSubmitPending.value = false;
    return;
  }

  try {
    await categoryService.updateCategory(String(formPayload.value.id), payload);

    toastSuccess(`Category [${formPayload.value.name}] updated successfully.`);
    emit('saved');
    emit('close');
  } catch (err: any) {
    const msg = extractErrorMessage(err, 'Could not save the category. Please try again.');
    formError.value = msg;
    toastError(msg);
  } finally {
    isSubmitPending.value = false;
  }
};

// Keep the parent and menu choice so several categories can be added in a row.
const addAnother = () => {
  const parentCategoryId = formPayload.value.parentCategoryId;
  const showInMenu = formPayload.value.show_in_menu;
  populateForm();
  formPayload.value.parentCategoryId = parentCategoryId;
  formPayload.value.show_in_menu = showInMenu;
  nextTick(() => {
    categoryNameInput.value?.focus();
  });
};

const handleFormSubmit = () => {
  if (props.mode === 'create') {
    submitCreateCategory();
  } else {
    submitUpdateCategory();
  }
};
</script>

<template>
  <div v-if="isOpen" @click.self="emit('close')" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 cursor-pointer">
    <form @submit.prevent="handleFormSubmit" class="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] w-full max-w-xl shadow-2xl relative overflow-hidden flex flex-col animate-in scale-in duration-300 cursor-default">
      
      <!-- Loading overlay inside edit modal -->
      <div v-if="mode === 'edit' && isResolving" class="absolute inset-0 bg-white/80 dark:bg-slate-950/80 backdrop-blur-sm z-40 flex items-center justify-center">
        <div class="flex flex-col items-center justify-center gap-3">
          <Loader2 class="w-8 h-8 animate-spin text-primary" />
          <p class="text-xs font-bold text-muted-foreground uppercase tracking-widest animate-pulse">Loading category details...</p>
        </div>
      </div>

      <div class="p-8 border-b border-slate-100 dark:border-slate-900 flex items-center justify-between">
        <div>
          <span v-if="mode === 'create'" class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">New category</span>
          <span v-else class="text-[10px] uppercase font-bold tracking-[0.2em] text-amber-500">Edit category</span>
          <h3 class="text-2xl font-display font-black tracking-tight mt-0.5">
            {{ mode === 'create' ? 'Add category' : 'Edit category' }}
          </h3>
        </div>
        <button type="button" @click="emit('close')" aria-label="Close modal" class="w-10 h-10 border border-slate-100 dark:border-slate-800 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 transition-colors">
          <X class="w-5 h-5" />
        </button>
      </div>

      <div v-if="!createdCategory" class="p-8 space-y-6 overflow-y-auto max-h-[60vh]">
        <div v-if="formError" class="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 flex items-start gap-3 rounded-2xl text-rose-600 dark:text-rose-400">
          <AlertCircle class="w-5 h-5 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ formError }}</p>
        </div>

        <div class="space-y-4">
          <div class="space-y-2">
            <label for="category-name-input" class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Category name</label>
            <input
              id="category-name-input"
              ref="categoryNameInput"
              v-model="formPayload.name"
              @input="generateCustomSlug"
              type="text"
              placeholder="e.g. Gaming Laptops"
              class="w-full h-14 px-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-primary/25 transition-all text-sm font-bold text-slate-950 dark:text-slate-50"
            />
          </div>

          <div class="space-y-2">
            <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Parent category</label>
            <CategoryParentPicker
              v-model="formPayload.parentCategoryId"
              :exclude-id="mode === 'edit' ? formPayload.id : null"
              :loading="mode === 'edit' && isParentLoading"
            />
            <p class="text-[10px] text-slate-400 ml-1">Leave as "None" to make a main category. Pick a parent to make this a subcategory.</p>
          </div>

          <label v-if="mode === 'create' && canSetMenu" class="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 cursor-pointer">
            <input
              v-model="formPayload.show_in_menu"
              type="checkbox"
              class="mt-0.5 w-4 h-4 rounded border-border accent-primary cursor-pointer"
            />
            <span>
              <span class="block text-sm font-bold text-slate-950 dark:text-slate-50">Show in the website menu</span>
              <span class="block text-[11px] text-slate-400 mt-0.5">Customers will see this category in the main menu. You can change this later from the category list.</span>
            </span>
          </label>

          <button
            type="button"
            class="w-full flex items-center justify-between gap-2 px-1 py-1 text-xs font-bold text-slate-500 hover:text-slate-950 dark:hover:text-slate-100 transition-colors cursor-pointer"
            :aria-expanded="showMoreOptions"
            aria-controls="category-more-options"
            @click="showMoreOptions = !showMoreOptions"
          >
            <span>More options (optional)</span>
            <ChevronDown :class="['w-4 h-4 transition-transform', showMoreOptions && 'rotate-180']" aria-hidden="true" />
          </button>

          <div v-show="showMoreOptions" id="category-more-options" class="space-y-4">
            <div class="space-y-2">
              <label for="category-slug-input" class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Web address name (slug)</label>
              <input
                v-if="mode === 'create'"
                id="category-slug-input"
                :value="formPayload.slug"
                type="text"
                readonly
                tabindex="-1"
                aria-describedby="category-slug-help"
                placeholder="Made from the name"
                class="w-full h-14 px-5 bg-slate-100 dark:bg-slate-900/60 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl outline-none text-sm font-semibold text-slate-500 dark:text-slate-400 font-mono cursor-not-allowed select-all"
              />
              <input
                v-else
                id="category-slug-input"
                v-model="formPayload.slug"
                type="text"
                placeholder="e.g. gaming-laptops"
                class="w-full h-14 px-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-primary/25 transition-all text-sm font-semibold text-slate-950 dark:text-slate-50 font-mono"
              />
              <p v-if="mode === 'create'" id="category-slug-help" class="text-[10px] text-slate-400 ml-1">Made from the name and used in the page address. If it is already taken, a number is added when you save (for example hp-1).</p>
              <p v-else class="text-[10px] text-slate-400 ml-1 font-medium">Careful: changing this changes the category's page address, so old links to it will stop working.</p>
            </div>

            <div class="space-y-2">
              <label for="category-short-title-input" class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Short description title</label>
              <input
                id="category-short-title-input"
                v-model="formPayload.short_description_title"
                type="text"
                placeholder="e.g. Powerful laptops for play"
                class="w-full h-14 px-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-primary/25 transition-all text-sm font-bold text-slate-950 dark:text-slate-50"
                :disabled="isSubmitPending"
              />
              <p class="text-[10px] text-slate-400 ml-1">Optional. Shown above the short description at the top of the category page.</p>
            </div>

            <div class="space-y-2">
              <label for="category-short-description-input" class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Short description</label>
              <textarea
                id="category-short-description-input"
                v-model="formPayload.short_description"
                rows="3"
                placeholder="A short summary of this category..."
                class="w-full p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-primary/25 transition-all text-sm font-medium text-slate-950 dark:text-slate-50 placeholder:text-slate-400 resize-y"
                :disabled="isSubmitPending"
              ></textarea>
              <p class="text-[10px] text-slate-400 ml-1">Optional. A short summary shown at the top of the category page and in category lists.</p>
            </div>

            <div class="space-y-2">
              <UiRichTextEditor
                v-model="formPayload.description"
                label="Full description"
                placeholder="Tell customers what is in this category..."
                min-height="min-h-[140px]"
                :disabled="isSubmitPending"
                helper-text="Optional. Longer text for the category page. You can use headings and bullet points."
              />
            </div>
          </div>
        </div>
      </div>

      <div v-if="createdCategory" class="p-8 space-y-6" role="status">
        <div class="flex items-start gap-4">
          <div class="w-12 h-12 shrink-0 rounded-2xl bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 class="w-6 h-6" aria-hidden="true" />
          </div>
          <div class="min-w-0">
            <h4 class="text-lg font-bold text-slate-950 dark:text-slate-50">Category added</h4>
            <p class="text-sm text-slate-600 dark:text-slate-300 mt-1 break-words">
              <span class="font-bold">{{ createdCategory.name }}</span> is now in your categories.
            </p>
            <p v-if="createdCategory.slug" class="text-[11px] text-slate-400 mt-1 font-mono break-all">Web address name: {{ createdCategory.slug }}</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            @click="emit('close')"
            class="px-5 py-3 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Done
          </button>
          <button
            type="button"
            @click="emit('show-in-list', createdCategory.name)"
            class="px-5 py-3 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Show in list
          </button>
          <button
            type="button"
            @click="addAnother"
            class="bg-primary text-primary-foreground hover:bg-primary/95 px-6 py-3 rounded-xl text-xs font-bold shadow-lg shadow-primary/20 transition-all cursor-pointer"
          >
            Add another
          </button>
        </div>
      </div>

      <div v-if="!createdCategory" class="p-8 border-t border-slate-100 dark:border-slate-900 flex items-center justify-end gap-3 bg-slate-50/50 dark:bg-slate-900/50">
        <button 
          type="button"
          @click="emit('close')" 
          class="px-5 py-3 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold transition-all cursor-pointer"
        >
          Cancel
        </button>
        <button 
          type="submit" 
          :disabled="isSubmitPending"
          class="bg-primary text-primary-foreground hover:bg-primary/95 px-6 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-primary/20 disabled:opacity-50 transition-all cursor-pointer"
        >
          <span v-if="isSubmitPending" class="animate-spin border-2 border-white/35 border-t-white rounded-full w-4 h-4 mr-1"></span>
          <template v-if="mode === 'create'">
            {{ isSubmitPending ? 'Saving...' : 'Add category' }}
          </template>
          <template v-else>
            {{ isSubmitPending ? 'Saving...' : 'Save changes' }}
          </template>
        </button>
      </div>
    </form>
  </div>
</template>
