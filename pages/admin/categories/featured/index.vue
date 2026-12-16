<!-- File: /pages/admin/categories/featured/index.vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { Sparkles, ArrowLeft, Save, RotateCcw, GripVertical, ArrowUp, ArrowDown, AlertCircle } from 'lucide-vue-next';
import { useCategoryService } from '@/composables/useCategoryService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';
import UiButton from '@/components/ui/Button.vue';
import { decodeHtmlEntities } from '@/utils';
import { refDebounced } from '@vueuse/core';
import type { FeaturedCategory } from '@/types';
import { toastSuccess, toastError, extractErrorMessage } from '@/composables/useToast';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';
import CategoryUnfeatureModal from '@/features/admin/categories/components/CategoryUnfeatureModal.vue';
import FeaturedUnsavedOrderBanner from '@/features/admin/categories/featured/components/FeaturedUnsavedOrderBanner.vue';
import FeaturedInfoCard from '@/features/admin/categories/featured/components/FeaturedInfoCard.vue';
import FeaturedFilterBar from '@/features/admin/categories/featured/components/FeaturedFilterBar.vue';
import FeaturedRowActions from '@/features/admin/categories/featured/components/FeaturedRowActions.vue';
import FeaturedGridCard from '@/features/admin/categories/featured/components/FeaturedGridCard.vue';
import FeaturedGridSkeleton from '@/features/admin/categories/featured/components/FeaturedGridSkeleton.vue';
import FeaturedGridEmptyState from '@/features/admin/categories/featured/components/FeaturedGridEmptyState.vue';
import FeaturedViewModal from '@/features/admin/categories/featured/components/FeaturedViewModal.vue';
import FeaturedEditModal from '@/features/admin/categories/featured/components/FeaturedEditModal.vue';
import { useFeaturedCategoryReorder } from '@/features/admin/categories/featured/composables/useFeaturedCategoryReorder';
import { useFeaturedCategoryEdit } from '@/features/admin/categories/featured/composables/useFeaturedCategoryEdit';

definePageMeta({
  layout: false
});

const categoryService = useCategoryService();
const { canEditInModule, hasPermission } = useAdminPermissions();

// State vectors
const featuredCategories = ref<FeaturedCategory[]>([]);
const initialCategoryIds = ref<Array<string | number>>([]);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);
const searchQuery = ref('');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const viewMode = ref<'list' | 'grid'>('list');
const processingUnfeatureId = ref<string | number | null>(null);

// Permissions
const canUnfeature = computed(() => {
  return hasPermission('category_api.remove_category_from_featured') || canEditInModule('/admin/categories');
});

const canEditCategory = computed(() => {
  return canEditInModule('/admin/categories');
});

// Table columns definition
const columns: UiTableColumn<FeaturedCategory>[] = [
  { key: 'reorder', label: 'Order', width: '100px', align: 'center' },
  { key: 'featured_icon', label: 'Icon', width: '80px', align: 'center' },
  { key: 'name', label: 'Category Name & Slug', sortable: true },
  { key: 'featured_display_order', label: 'Position', width: '100px', align: 'center' },
  { key: 'status', label: 'Status', width: '120px', align: 'center' },
  { key: 'actions', label: 'Actions', width: '140px', align: 'right' }
];

// Fetch featured categories from GET /api/v1/categories/featured/
const fetchFeaturedCategories = async () => {
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const list = await categoryService.getFeaturedCategories();
    const categoriesList = Array.isArray(list) ? list : [];
    featuredCategories.value = categoriesList;
    initialCategoryIds.value = categoriesList.map(c => c.id);
  } catch (err: any) {
    errorMsg.value = extractErrorMessage(err, 'Failed to retrieve featured categories.');
    toastError(errorMsg.value);
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  fetchFeaturedCategories();
});

// Client-side search filtering
const filteredFeaturedCategories = computed(() => {
  if (!debouncedSearchQuery.value.trim()) {
    return featuredCategories.value;
  }
  const q = debouncedSearchQuery.value.toLowerCase().trim();
  return featuredCategories.value.filter(cat => {
    return (
      (cat.name || '').toLowerCase().includes(q) ||
      (cat.slug || '').toLowerCase().includes(q) ||
      (cat.description || '').toLowerCase().includes(q)
    );
  });
});

// Drag, arrow-button reorder, discard and save of the featured order
const {
  isSavingOrder,
  hasUnsavedOrderChanges,
  handleDragStart,
  handleDragOver,
  handleDragLeave,
  handleDrop,
  handleDragEnd,
  moveCategoryUp,
  moveCategoryDown,
  handleResetOrder,
  handleSaveOrder,
  getRowAttrs,
  getRowClass,
  isDragged,
  isDragOver
} = useFeaturedCategoryReorder(
  featuredCategories,
  initialCategoryIds,
  (ids) => categoryService.reorderFeaturedCategories(ids),
  fetchFeaturedCategories
);

// Modals State
const isViewModalOpen = ref(false);
const viewCategoryData = ref<FeaturedCategory | null>(null);

const triggerViewModal = (cat: FeaturedCategory) => {
  viewCategoryData.value = cat;
  isViewModalOpen.value = true;
};

// Edit Modal State
const {
  isEditModalOpen,
  editCategoryData,
  editForm,
  editFormError,
  isEditSubmitting,
  iconPreviewUrl,
  triggerEditModal,
  closeEditModal,
  handleIconFileSelect,
  handleSaveEditCategory
} = useFeaturedCategoryEdit(categoryService, fetchFeaturedCategories);

// Unfeature Modal State
const isUnfeatureModalOpen = ref(false);
const categoryToUnfeature = ref<FeaturedCategory | null>(null);

const triggerUnfeatureModal = (cat: FeaturedCategory) => {
  categoryToUnfeature.value = cat;
  isUnfeatureModalOpen.value = true;
};

const executeUnfeatureCategory = async () => {
  if (!categoryToUnfeature.value) return;
  const cat = categoryToUnfeature.value;
  processingUnfeatureId.value = cat.id;

  try {
    await categoryService.unfeatureCategory(cat.id);
    toastSuccess(`Category "${cat.name}" has been removed from featured categories.`);
    isUnfeatureModalOpen.value = false;
    categoryToUnfeature.value = null;
    await fetchFeaturedCategories();
  } catch (err: any) {
    toastError(extractErrorMessage(err, 'Failed to remove category from featured.'));
  } finally {
    processingUnfeatureId.value = null;
  }
};
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <NuxtLink to="/admin/categories/" class="text-muted-foreground hover:text-foreground transition-colors">
          Categories
        </NuxtLink>
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-xl font-display font-extrabold tracking-tight text-foreground flex items-center gap-2">
          <span>Featured Categories</span>
          <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            {{ featuredCategories.length }}
          </span>
        </h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminHeaderButton v-if="hasUnsavedOrderChanges" variant="warning-outline" :icon="RotateCcw" :disabled="isSavingOrder" @click="handleResetOrder">Discard</AdminHeaderButton>
        <AdminHeaderButton :icon="ArrowLeft" to="/admin/categories/">All Categories</AdminHeaderButton>
        <AdminRefreshButton :loading="isLoading" :disabled="isLoading || isSavingOrder" @click="fetchFeaturedCategories" />
        <AdminHeaderButton variant="warning" :icon="Save" :loading="isSavingOrder" :disabled="!hasUnsavedOrderChanges || isSavingOrder" @click="handleSaveOrder">Save Order</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500 relative">

      <!-- Unsaved Order Changes Alert Banner -->
      <FeaturedUnsavedOrderBanner
        v-if="hasUnsavedOrderChanges"
        :is-saving="isSavingOrder"
        @discard="handleResetOrder"
        @save="handleSaveOrder"
      />

      <!-- Stats / Information Banner -->
      <FeaturedInfoCard />

      <!-- Search & View Toggle Bar -->
      <FeaturedFilterBar v-model:search="searchQuery" v-model:view-mode="viewMode" />

      <!-- Error State Banner -->
      <div v-if="errorMsg && !isLoading" class="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>{{ errorMsg }}</span>
        </div>
        <UiButton size="sm" variant="outline" class="h-8 px-3 text-xs font-bold border-destructive/30 hover:bg-destructive/10" @click="fetchFeaturedCategories">
          Retry
        </UiButton>
      </div>

      <!-- Table List View -->
      <div v-if="viewMode === 'list'" class="bg-card border border-border rounded-xl shadow-xs overflow-hidden">
        <UiTable
          :columns="columns"
          :data="filteredFeaturedCategories"
          :loading="isLoading"
          :row-attrs="getRowAttrs"
          :row-class="getRowClass"
          key-field="id"
          empty-text="No Featured Categories Found"
          empty-description="There are currently no featured categories. You can feature categories from the main Categories list."
        >
          <!-- Drag & Keyboard Reorder Cell -->
          <template #cell-reorder="{ item, index }">
            <div class="flex items-center justify-center gap-1.5" @click.stop>
              <div 
                class="p-1 text-muted-foreground/60 hover:text-amber-500 cursor-grab active:cursor-grabbing rounded transition-colors"
                title="Drag row to reorder"
                aria-label="Drag row to reorder"
              >
                <GripVertical class="w-4 h-4" />
              </div>
              <div class="flex flex-col gap-0.5">
                <button 
                  type="button"
                  @click.stop="moveCategoryUp(index)"
                  :disabled="index === 0"
                  class="p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed"
                  title="Move Up"
                  aria-label="Move Up"
                >
                  <ArrowUp class="w-3 h-3" />
                </button>
                <button 
                  type="button"
                  @click.stop="moveCategoryDown(index)"
                  :disabled="index === filteredFeaturedCategories.length - 1"
                  class="p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed"
                  title="Move Down"
                  aria-label="Move Down"
                >
                  <ArrowDown class="w-3 h-3" />
                </button>
              </div>
            </div>
          </template>

          <!-- Featured Icon Cell -->
          <template #cell-featured_icon="{ item }">
            <div class="flex items-center justify-center">
              <div class="w-10 h-10 rounded-xl bg-muted/60 border border-border flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                <img 
                  v-if="item.featured_icon" 
                  :src="item.featured_icon" 
                  :alt="item.name" 
                  class="w-full h-full object-cover" 
                />
                <span v-else-if="item.icon" class="text-base">{{ item.icon }}</span>
                <Sparkles v-else class="w-4 h-4 text-amber-500/60" />
              </div>
            </div>
          </template>

          <!-- Name & Slug Cell -->
          <template #cell-name="{ item }">
            <div class="min-w-0 py-0.5">
              <div class="flex items-center gap-2">
                <span class="font-bold text-foreground text-xs leading-tight hover:text-primary transition-colors cursor-pointer" @click="triggerViewModal(item)">
                  {{ decodeHtmlEntities(item.name) }}
                </span>
              </div>
              <p class="text-[10px] text-muted-foreground font-mono tracking-wider mt-0.5 truncate">
                /product-category/{{ item.slug }}/
              </p>
            </div>
          </template>

          <!-- Featured Order Cell -->
          <template #cell-featured_display_order="{ item }">
            <div class="text-center font-mono font-bold text-xs text-foreground bg-muted/40 py-1 px-2.5 rounded-lg border border-border/50 inline-block">
              #{{ item.featured_display_order ?? item.display_order ?? '—' }}
            </div>
          </template>

          <!-- Status Cell -->
          <template #cell-status="{ item }">
            <div class="flex justify-center">
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <Sparkles class="w-3 h-3 fill-amber-500 text-amber-500" />
                <span>Featured</span>
              </span>
            </div>
          </template>
          <!-- Actions Cell -->
          <template #cell-actions="{ item }">
            <div class="flex items-center justify-end gap-1">
              <FeaturedRowActions
                :can-edit="canEditCategory"
                :can-unfeature="canUnfeature"
                :is-unfeaturing="processingUnfeatureId === item.id"
                @view="triggerViewModal(item)"
                @edit="triggerEditModal(item)"
                @unfeature="triggerUnfeatureModal(item)"
              />
            </div>
          </template>

          <!-- Custom Empty State with CTA -->
          <template #empty>
            <div class="flex flex-col items-center justify-center text-center py-12 px-4">
              <div class="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3 border border-amber-500/20">
                <Sparkles class="w-6 h-6 stroke-[1.5]" />
              </div>
              <h3 class="text-sm font-bold text-foreground">No Featured Categories Found</h3>
              <p class="text-xs text-muted-foreground mt-1 max-w-sm leading-relaxed">
                There are currently no featured categories. You can feature categories from the main Categories list.
              </p>
              <div class="mt-4">
                <NuxtLink to="/admin/categories/">
                  <UiButton class="rounded-xl h-9 px-4 text-xs font-bold gap-2">
                    <Plus class="w-3.5 h-3.5" />
                    <span>Go to Categories</span>
                  </UiButton>
                </NuxtLink>
              </div>
            </div>
          </template>
        </UiTable>
      </div>

      <!-- Grid View Mode -->
      <div v-else-if="viewMode === 'grid'" class="space-y-6">
        <FeaturedGridSkeleton v-if="isLoading" />

        <FeaturedGridEmptyState v-else-if="filteredFeaturedCategories.length === 0" />

        <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <FeaturedGridCard
            v-for="(cat, index) in filteredFeaturedCategories"
            :key="cat.id"
            :category="cat"
            :index="index"
            :total="filteredFeaturedCategories.length"
            :is-dragged="isDragged(cat.id)"
            :is-drag-over="isDragOver(cat.id)"
            :can-edit="canEditCategory"
            :can-unfeature="canUnfeature"
            :is-unfeaturing="processingUnfeatureId === cat.id"
            @dragstart="handleDragStart($event, cat)"
            @dragover="handleDragOver($event, cat)"
            @dragleave="handleDragLeave($event, cat)"
            @drop="handleDrop($event, cat)"
            @dragend="handleDragEnd"
            @move-up="moveCategoryUp(index)"
            @move-down="moveCategoryDown(index)"
            @view="triggerViewModal(cat)"
            @edit="triggerEditModal(cat)"
            @unfeature="triggerUnfeatureModal(cat)"
          />
        </div>
      </div>

    </div>

    <!-- View Category Modal -->
    <FeaturedViewModal
      :is-open="isViewModalOpen"
      :category="viewCategoryData"
      @close="isViewModalOpen = false; viewCategoryData = null;"
    />

    <!-- Edit Category Modal -->
    <FeaturedEditModal
      v-model:form="editForm"
      :is-open="isEditModalOpen"
      :category="editCategoryData"
      :error="editFormError"
      :is-submitting="isEditSubmitting"
      :icon-preview-url="iconPreviewUrl"
      @close="closeEditModal"
      @submit="handleSaveEditCategory"
      @icon-select="handleIconFileSelect"
    />

    <!-- Unfeature Confirmation Modal -->
    <CategoryUnfeatureModal
      :is-open="isUnfeatureModalOpen && !!categoryToUnfeature"
      :category="categoryToUnfeature"
      :is-processing="processingUnfeatureId === categoryToUnfeature?.id"
      @close="isUnfeatureModalOpen = false; categoryToUnfeature = null;"
      @confirm="executeUnfeatureCategory"
    />

  </NuxtLayout>
</template>
