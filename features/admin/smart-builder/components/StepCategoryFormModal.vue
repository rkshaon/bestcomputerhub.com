<!-- File: /features/admin/smart-builder/components/StepCategoryFormModal.vue -->
<script setup lang="ts">
import { ref } from 'vue';
import { X, AlertCircle, Loader2, ShieldAlert, ChevronDown, Check, Search } from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import type { BuilderStep, BuilderStepCategory, Category } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import UiButton from '@/components/ui/Button.vue';
import type { StepCategoryFieldErrors } from '@/features/admin/smart-builder/stepCategoryHelpers';

interface Props {
  isOpen: boolean;
  isCreate: boolean;
  isEdit: boolean;
  isResolving: boolean;
  entity: BuilderStepCategory | null;
  canViewSteps: boolean;
  canViewCategories: boolean;
  permViewCategory: string;
  fieldErrors: StepCategoryFieldErrors;
  formError: string | null;
  isSubmitting: boolean;
  formCategoryIds: string[];
  steps: BuilderStep[];
  stepsLoading: boolean;
  stepsLoadedCount: number;
  hasMoreSteps: boolean;
  isFetchingMoreSteps: boolean;
  stepsError: string | null;
  categories: Category[];
  categoriesLoading: boolean;
  hasMoreCategories: boolean;
  isFetchingMoreCategories: boolean;
  categoriesError: string | null;
  getStepDisplayLabel: (stepId: number | null | undefined) => string;
  getCategoryDisplayLabel: (categoryId: number | null | undefined) => string;
  isCategoryAlreadyMapped: (categoryId: number) => boolean;
  isCategorySelectedForCreate: (categoryId: number) => boolean;
}

defineProps<Props>();

defineEmits<{
  (e: 'close'): void;
  (e: 'submit'): void;
  (e: 'clear-error', field: keyof StepCategoryFieldErrors): void;
  (e: 'toggle-step'): void;
  (e: 'toggle-category'): void;
  (e: 'select-step', stepId: number): void;
  (e: 'select-category', category: Category): void;
  (e: 'toggle-category-selection', category: Category): void;
  (e: 'remove-category-selection', categoryId: number): void;
  (e: 'load-more-steps'): void;
  (e: 'load-more-categories'): void;
}>();

const formBuilderStepId = defineModel<string>('builderStepId', { required: true });
const formCategoryId = defineModel<string>('categoryId', { required: true });
const formIncludeDescendants = defineModel<boolean>('includeDescendants', { required: true });
const formDisplayOrder = defineModel<string>('displayOrder', { required: true });
const isModalStepOpen = defineModel<boolean>('stepOpen', { required: true });
const isModalCategoryOpen = defineModel<boolean>('categoryOpen', { required: true });
const modalStepFilterText = defineModel<string>('stepFilterText', { required: true });
const categorySearchQuery = defineModel<string>('categorySearch', { required: true });

const modalStepContainerRef = ref<HTMLElement | null>(null);
const modalCategoryContainerRef = ref<HTMLElement | null>(null);
const modalStepSearchRef = ref<HTMLInputElement | null>(null);
const modalCategorySearchRef = ref<HTMLInputElement | null>(null);
const stepIdInputRef = ref<HTMLInputElement | null>(null);
const editCategoryButtonRef = ref<HTMLButtonElement | null>(null);
const displayOrderInputRef = ref<HTMLInputElement | null>(null);

const focusStepSearch = () => modalStepSearchRef.value?.focus();
const focusCategorySearch = () => modalCategorySearchRef.value?.focus();
const focusStepIdInput = () => stepIdInputRef.value?.focus();
const focusEditCategoryButton = () => editCategoryButtonRef.value?.focus();
const focusDisplayOrderInput = () => displayOrderInputRef.value?.focus();

defineExpose({
  stepContainer: modalStepContainerRef,
  categoryContainer: modalCategoryContainerRef,
  focusStepSearch,
  focusCategorySearch,
  focusStepIdInput,
  focusEditCategoryButton,
  focusDisplayOrderInput
});
</script>

<template>
<UiAdminModal
  :is-open="isOpen"
  max-width="max-w-lg"
  :show-close-button="false"
  @close="$emit('close')"
>
  <div
    v-if="isEdit && isResolving && !entity"
    class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
  >
    <Loader2 class="w-6 h-6 animate-spin text-primary" />
    <p class="text-xs font-semibold">Loading step category details...</p>
  </div>

  <!-- Create Blocked Notice when user lacks category_api.category_view -->
  <div
    v-else-if="isCreate && !canViewCategories"
    class="p-6 space-y-5"
  >
    <div class="flex items-center justify-between">
      <div>
        <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Step Categories</span>
        <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
          Category Selection Unavailable
        </h2>
      </div>
      <button
        type="button"
        class="w-9 h-9 border border-border rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
        title="Close"
        aria-label="Close"
        @click="$emit('close')"
      >
        <X class="w-4 h-4" />
      </button>
    </div>

    <div class="p-4 bg-muted/40 border border-border rounded-xl flex items-start gap-3">
      <ShieldAlert class="w-5 h-5 text-destructive shrink-0 mt-0.5" />
      <p class="text-xs text-muted-foreground leading-relaxed">
        Creating a step category mapping requires <code class="font-mono text-foreground">{{ permViewCategory }}</code>
        permission so you can search and select a valid Product Category.
      </p>
    </div>

    <div class="flex justify-end">
      <UiButton
        type="button"
        variant="outline"
        class="rounded-xl h-9 px-4 font-bold text-xs"
        @click="$emit('close')"
      >
        Close
      </UiButton>
    </div>
  </div>

  <form
    v-else
    class="w-full relative overflow-hidden flex flex-col cursor-default"
    @submit.prevent="$emit('submit')"
  >
    <div class="p-6 border-b border-border flex items-center justify-between">
      <div>
        <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Step Categories</span>
        <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
          {{ isEdit ? 'Edit Step Category' : 'Add Step Category' }}
        </h2>
      </div>
      <button
        type="button"
        class="w-9 h-9 border border-border rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
        title="Close"
        aria-label="Close"
        @click="$emit('close')"
      >
        <X class="w-4 h-4" />
      </button>
    </div>

    <div class="p-6 space-y-4 overflow-y-auto">
      <div
        v-if="formError"
        role="alert"
        class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive"
      >
        <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
        <p class="text-xs font-semibold leading-relaxed">{{ formError }}</p>
      </div>

      <!-- Builder Step Field: Required on Create, Immutable on Edit -->
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
          Builder Step <span v-if="isCreate" class="text-destructive">*</span>
        </label>

        <!-- Immutable display in Edit mode -->
        <div
          v-if="isEdit && entity"
          class="h-10 px-3.5 bg-muted/40 border border-border rounded-xl text-sm font-medium text-muted-foreground flex items-center justify-between"
        >
          <span class="truncate">{{ getStepDisplayLabel(entity.builder_step) }}</span>
          <span class="text-[11px] text-muted-foreground shrink-0 ml-2">Immutable</span>
        </div>

        <!-- Paginated Step Picker in Create mode (when user has view_builderstep permission) -->
        <div v-else-if="canViewSteps" ref="modalStepContainerRef" class="relative">
          <button
            type="button"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-left flex items-center justify-between gap-2 transition-colors cursor-pointer',
              fieldErrors.builder_step ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            @click="$emit('toggle-step')"
          >
            <span :class="formBuilderStepId ? 'text-foreground truncate' : 'text-muted-foreground'">
              {{ formBuilderStepId ? getStepDisplayLabel(Number(formBuilderStepId)) : 'Select a Builder Step...' }}
            </span>
            <ChevronDown :class="['w-4 h-4 text-muted-foreground shrink-0 transition-transform', isModalStepOpen && 'rotate-180']" />
          </button>

          <div
            v-if="isModalStepOpen"
            class="absolute left-0 right-0 top-full mt-1.5 z-50 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
          >
            <div class="p-2 border-b border-border bg-muted/20">
              <div class="relative">
                <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref="modalStepSearchRef"
                  v-model="modalStepFilterText"
                  type="text"
                  placeholder="Filter loaded steps..."
                  class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                />
              </div>
            </div>

            <div class="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
              <button
                v-for="s in steps"
                :key="s.id"
                type="button"
                :class="cn(
                  'w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer',
                  formBuilderStepId === String(s.id) ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
                )"
                @click="$emit('select-step', s.id)"
              >
                <div class="min-w-0">
                  <p class="font-semibold truncate">{{ decodeHtmlEntities(s.name) }}</p>
                  <p class="text-[10px] font-mono text-muted-foreground truncate">
                    #{{ s.id }} · {{ s.slug }} · Builder #{{ s.builder }}
                  </p>
                </div>
                <Check v-if="formBuilderStepId === String(s.id)" class="w-3.5 h-3.5 shrink-0" />
              </button>

              <div
                v-if="stepsLoading && stepsLoadedCount === 0"
                class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2"
              >
                <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
                <span>Loading steps...</span>
              </div>

              <div
                v-else-if="steps.length === 0 && !stepsLoading"
                class="py-3 text-center text-xs text-muted-foreground"
              >
                No loaded steps match your filter.
              </div>

              <UiInfiniteScroll
                :has-more="hasMoreSteps"
                :is-loading="isFetchingMoreSteps"
                :error="stepsError"
                end-text="All steps loaded"
                @load-more="$emit('load-more-steps')"
                @retry="$emit('load-more-steps')"
              />
            </div>
          </div>
        </div>

        <!-- Numeric Step ID input when user lacks view_builderstep permission -->
        <input
          v-else
          id="mapping-step-id"
          ref="stepIdInputRef"
          v-model="formBuilderStepId"
          type="number"
          min="1"
          step="1"
          required
          :class="cn(
            'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
            fieldErrors.builder_step ? 'border-destructive' : 'border-input'
          )"
          :disabled="isSubmitting"
          @input="$emit('clear-error', 'builder_step')"
        />

        <p v-if="fieldErrors.builder_step" class="text-[11px] font-medium text-destructive mt-1">
          {{ fieldErrors.builder_step }}
        </p>
      </div>

      <!-- Product Category Field -->
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
          Product Categor{{ isCreate ? 'ies' : 'y' }}
          <span v-if="isCreate || canViewCategories" class="text-destructive">*</span>
        </label>

        <!-- Create mode: multi-select category picker (one or more at once) -->
        <div v-if="isCreate && canViewCategories" ref="modalCategoryContainerRef" class="relative space-y-2">
          <button
            type="button"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-left flex items-center justify-between gap-2 transition-colors cursor-pointer',
              fieldErrors.categories ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            @click="$emit('toggle-category')"
          >
            <span :class="formCategoryIds.length ? 'text-foreground truncate' : 'text-muted-foreground'">
              {{
                formCategoryIds.length
                  ? `${formCategoryIds.length} ${formCategoryIds.length === 1 ? 'category' : 'categories'} selected`
                  : 'Select one or more Product Categories...'
              }}
            </span>
            <ChevronDown :class="['w-4 h-4 text-muted-foreground shrink-0 transition-transform', isModalCategoryOpen && 'rotate-180']" />
          </button>

          <!-- Selected categories as removable chips -->
          <div v-if="formCategoryIds.length" class="flex flex-wrap gap-1.5">
            <span
              v-for="id in formCategoryIds"
              :key="id"
              class="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-lg bg-primary/10 text-primary text-[11px] font-bold"
            >
              <span class="truncate max-w-[180px]">{{ getCategoryDisplayLabel(Number(id)) }}</span>
              <button
                type="button"
                class="p-0.5 rounded hover:bg-primary/20 transition-colors cursor-pointer disabled:opacity-50"
                :disabled="isSubmitting"
                :title="`Remove ${getCategoryDisplayLabel(Number(id))}`"
                :aria-label="`Remove ${getCategoryDisplayLabel(Number(id))}`"
                @click="$emit('remove-category-selection', Number(id))"
              >
                <X class="w-3 h-3" />
              </button>
            </span>
          </div>

          <div
            v-if="isModalCategoryOpen"
            class="absolute left-0 right-0 top-full mt-1.5 z-50 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
          >
            <div class="p-2 border-b border-border bg-muted/20">
              <div class="relative">
                <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref="modalCategorySearchRef"
                  v-model="categorySearchQuery"
                  type="text"
                  placeholder="Search product categories..."
                  class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                />
              </div>
            </div>

            <div class="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
              <button
                v-for="cat in categories"
                :key="cat.id"
                type="button"
                :disabled="isCategoryAlreadyMapped(Number(cat.id))"
                :title="isCategoryAlreadyMapped(Number(cat.id)) ? 'Already mapped to this builder step' : undefined"
                :class="cn(
                  'w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors',
                  isCategoryAlreadyMapped(Number(cat.id))
                    ? 'opacity-50 cursor-not-allowed text-muted-foreground'
                    : isCategorySelectedForCreate(Number(cat.id))
                      ? 'bg-primary/10 text-primary font-bold cursor-pointer'
                      : 'text-foreground hover:bg-muted cursor-pointer'
                )"
                @click="$emit('toggle-category-selection', cat)"
              >
                <div class="min-w-0 flex items-center gap-2">
                  <div
                    class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors"
                    :class="isCategorySelectedForCreate(Number(cat.id)) ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background'"
                  >
                    <Check v-if="isCategorySelectedForCreate(Number(cat.id))" class="w-3 h-3 stroke-[3]" />
                  </div>
                  <div class="min-w-0">
                    <p class="font-semibold truncate">{{ decodeHtmlEntities(cat.name) }}</p>
                    <p class="text-[10px] font-mono text-muted-foreground truncate">
                      #{{ cat.id }} · {{ cat.slug }}
                      <span v-if="isCategoryAlreadyMapped(Number(cat.id))">· Already mapped</span>
                    </p>
                  </div>
                </div>
              </button>

              <div
                v-if="categoriesLoading && categories.length === 0"
                class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2"
              >
                <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
                <span>Loading categories...</span>
              </div>

              <div
                v-else-if="categories.length === 0 && !categoriesLoading"
                class="py-3 text-center text-xs text-muted-foreground"
              >
                No product categories found.
              </div>

              <UiInfiniteScroll
                :has-more="hasMoreCategories"
                :is-loading="isFetchingMoreCategories"
                :error="categoriesError"
                end-text="All categories loaded"
                @load-more="$emit('load-more-categories')"
                @retry="$emit('load-more-categories')"
              />
            </div>
          </div>
        </div>

        <!-- Edit mode: single-select category picker (reassigns the one mapped category) -->
        <div v-else-if="isEdit && canViewCategories" ref="modalCategoryContainerRef" class="relative">
          <button
            ref="editCategoryButtonRef"
            type="button"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-left flex items-center justify-between gap-2 transition-colors cursor-pointer',
              fieldErrors.category ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            @click="$emit('toggle-category')"
          >
            <span :class="formCategoryId ? 'text-foreground truncate' : 'text-muted-foreground'">
              {{ formCategoryId ? getCategoryDisplayLabel(Number(formCategoryId)) : 'Select a Product Category...' }}
            </span>
            <ChevronDown :class="['w-4 h-4 text-muted-foreground shrink-0 transition-transform', isModalCategoryOpen && 'rotate-180']" />
          </button>

          <div
            v-if="isModalCategoryOpen"
            class="absolute left-0 right-0 top-full mt-1.5 z-50 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
          >
            <div class="p-2 border-b border-border bg-muted/20">
              <div class="relative">
                <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref="modalCategorySearchRef"
                  v-model="categorySearchQuery"
                  type="text"
                  placeholder="Search product categories..."
                  class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                />
              </div>
            </div>

            <div class="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
              <button
                v-for="cat in categories"
                :key="cat.id"
                type="button"
                :class="cn(
                  'w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer',
                  formCategoryId === String(cat.id) ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
                )"
                @click="$emit('select-category', cat)"
              >
                <div class="min-w-0">
                  <p class="font-semibold truncate">{{ decodeHtmlEntities(cat.name) }}</p>
                  <p class="text-[10px] font-mono text-muted-foreground truncate">
                    #{{ cat.id }} · {{ cat.slug }}
                  </p>
                </div>
                <Check v-if="formCategoryId === String(cat.id)" class="w-3.5 h-3.5 shrink-0" />
              </button>

              <div
                v-if="categoriesLoading && categories.length === 0"
                class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2"
              >
                <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
                <span>Loading categories...</span>
              </div>

              <div
                v-else-if="categories.length === 0 && !categoriesLoading"
                class="py-3 text-center text-xs text-muted-foreground"
              >
                No product categories found.
              </div>

              <UiInfiniteScroll
                :has-more="hasMoreCategories"
                :is-loading="isFetchingMoreCategories"
                :error="categoriesError"
                end-text="All categories loaded"
                @load-more="$emit('load-more-categories')"
                @retry="$emit('load-more-categories')"
              />
            </div>
          </div>
        </div>

        <!-- Read-only category summary in Edit mode when user lacks category_api.category_view -->
        <div v-else-if="isEdit && entity" class="space-y-1.5">
          <div class="px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl flex items-center justify-between gap-2">
            <div class="min-w-0">
              <p class="text-sm font-semibold text-foreground truncate">
                {{ decodeHtmlEntities(entity.category?.name || `Category #${entity.category?.id}`) }}
              </p>
              <p class="text-[11px] font-mono text-muted-foreground truncate">
                #{{ entity.category?.id }} · {{ entity.category?.slug }}
              </p>
            </div>
            <span class="text-[11px] text-muted-foreground shrink-0">Read-only</span>
          </div>
          <p class="text-[11px] text-muted-foreground">
            Reassigning the product category requires <code class="font-mono text-foreground">{{ permViewCategory }}</code> permission.
          </p>
        </div>

        <p v-if="fieldErrors.category" class="text-[11px] font-medium text-destructive mt-1">
          {{ fieldErrors.category }}
        </p>
        <p v-if="fieldErrors.categories" class="text-[11px] font-medium text-destructive mt-1">
          {{ fieldErrors.categories }}
        </p>
      </div>

      <!-- Display Order Field (Edit only - a bulk create is always appended and reordered afterwards) -->
      <div v-if="isEdit">
        <label for="mapping-display-order" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
          Display Order
        </label>
        <input
          id="mapping-display-order"
          ref="displayOrderInputRef"
          v-model="formDisplayOrder"
          type="number"
          min="0"
          step="1"
          placeholder="1"
          :class="cn(
            'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
            fieldErrors.display_order ? 'border-destructive' : 'border-input'
          )"
          :disabled="isSubmitting"
          @input="$emit('clear-error', 'display_order')"
        />
        <p v-if="fieldErrors.display_order" class="text-[11px] font-medium text-destructive mt-1">
          {{ fieldErrors.display_order }}
        </p>
      </div>

      <!-- Include Descendants Checkbox (default true) -->
      <div>
        <label class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
          <div>
            <span class="block text-xs font-bold text-foreground">Include Descendant Categories</span>
            <span class="block text-[11px] text-muted-foreground">
              When enabled, products belonging to nested subcategories under this category are also eligible in this step.
            </span>
          </div>
          <input
            id="mapping-include-descendants"
            v-model="formIncludeDescendants"
            type="checkbox"
            class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer shrink-0"
            :disabled="isSubmitting"
            @change="$emit('clear-error', 'include_descendants')"
          />
        </label>
        <p v-if="fieldErrors.include_descendants" class="text-[11px] font-medium text-destructive mt-1">
          {{ fieldErrors.include_descendants }}
        </p>
      </div>
    </div>

    <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
      <UiButton
        type="button"
        variant="outline"
        class="rounded-xl h-9 px-4 font-bold text-xs"
        :disabled="isSubmitting"
        @click="$emit('close')"
      >
        Cancel
      </UiButton>
      <UiButton
        type="submit"
        variant="primary"
        class="rounded-xl h-9 px-5 gap-2 font-bold text-xs"
        :disabled="
          isSubmitting ||
          (isCreate && (!formBuilderStepId || formCategoryIds.length === 0)) ||
          (isEdit && canViewCategories && !formCategoryId)
        "
      >
        <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
        <span>
          {{
            isSubmitting
              ? 'Saving...'
              : isEdit
                ? 'Save Changes'
                : formCategoryIds.length > 1
                  ? `Add ${formCategoryIds.length} Mappings`
                  : 'Add Mapping'
          }}
        </span>
      </UiButton>
    </div>
  </form>
</UiAdminModal>
</template>
