<!-- File: /components/admin/CategoryDrillDown.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Menu as MenuIcon,
  RefreshCw,
  AlertCircle,
  Layers,
  ChevronRight,
  Package,
  FolderPlus,
  GripVertical,
} from 'lucide-vue-next';
import type { Category, CategoryPathItem, CategoryCounts } from '@/types';
import { useCategoryService } from '@/composables/useCategoryService';
import { useCategoryPermissions } from '@/composables/useCategoryPermissions';
import { toastSuccess, handleApiError } from '@/composables/useToast';
import { decodeHtmlEntities } from '@/utils';
import CategoryRowActions from '@/features/admin/categories/components/CategoryRowActions.vue';
import CategoryNameCell from '@/features/admin/categories/components/CategoryNameCell.vue';
import CategoryMenuStatusCell from '@/features/admin/categories/components/CategoryMenuStatusCell.vue';
import CategoryBulkActionBar from '@/features/admin/categories/components/CategoryBulkActionBar.vue';

const NODE_QUERY_KEY = 'node';

const props = withDefaults(defineProps<{
  togglingMenuSlug?: string | null;
  processingFeaturedCategoryId?: string | number | null;
  searchQuery?: string;
  selectedCategoryIds?: string[];
  isBulkUpdatingMenu?: boolean;
  canBulkDelete?: boolean;
}>(), {
  togglingMenuSlug: null,
  processingFeaturedCategoryId: null,
  searchQuery: '',
  selectedCategoryIds: () => [],
  isBulkUpdatingMenu: false,
  canBulkDelete: false,
});

const emit = defineEmits<{
  (e: 'toggle-select', id: string | number): void;
  (e: 'bulk-menu-update', showInMenu: boolean): void;
  (e: 'bulk-delete'): void;
  (e: 'clear-selection'): void;
  (e: 'toggle-menu', cat: Category): void;
  (e: 'toggle-featured', cat: Category): void;
  (e: 'view', cat: Category): void;
  (e: 'edit', cat: Category): void;
  (e: 'add-subcategory', cat: Category): void;
  (e: 'delete', cat: Category): void;
  (e: 'featured-icon', cat: Category): void;
}>();

const route = useRoute();
const router = useRouter();
const categoryService = useCategoryService();
const {
  canViewCategory,
  canCreateCategory,
  canEditCategory,
  canDeleteCategory,
  canToggleCategoryMenu,
  canToggleCategoryFeatured,
} = useCategoryPermissions();

const browseMode = ref<'category' | 'menu'>('category');

const initialNode = route.query[NODE_QUERY_KEY];
const currentNodeId = ref<string | null>(initialNode ? String(initialNode) : null);
const currentCategory = ref<Category | null>(null);
const breadcrumbPath = ref<CategoryPathItem[]>([]);

// Root items are a local snapshot (getRootCategories() is not cached
// anywhere shared); children come from useCategoryService's own
// categoryChildrenCache, read reactively here exactly as the old Tree
// view did, so a mutation elsewhere (e.g. refreshChildrenForParent after
// toggling a row's menu status) is reflected without a manual re-fetch.
const rootCategories = ref<Category[]>([]);
const isLoadingLevel = ref(false);
const levelError = ref<string | null>(null);

const countsById = ref<Record<string, CategoryCounts>>({});
const isLoadingCounts = ref(false);

const currentLevelItems = computed<Category[]>(() => {
  if (!currentNodeId.value) return rootCategories.value;
  return categoryService.getChildrenForParent(currentNodeId.value);
});

const displayedCategories = computed<Category[]>(() => {
  let list = currentLevelItems.value;

  if (browseMode.value === 'menu') {
    list = list.filter(c => c.show_in_menu === true || c.is_menu === true);
  }

  // The page's search box is for locating a category to drill into; once
  // drilled in, leftover search text from finding the parent would hide
  // children that don't happen to match it, so it only applies at the root.
  if (!currentNodeId.value && props.searchQuery) {
    const q = props.searchQuery.toLowerCase();
    list = list.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q) ||
      (c.description && c.description.toLowerCase().includes(q))
    );
  }

  return list;
});

const loadCurrentLevel = async (force = false) => {
  isLoadingLevel.value = true;
  levelError.value = null;
  try {
    if (!currentNodeId.value) {
      rootCategories.value = await categoryService.getRootCategories({ page_size: 100 });
    } else {
      await categoryService.getCategoryChildrenBatch([currentNodeId.value], { force });
    }
  } catch (err: any) {
    levelError.value = err?.message || 'Failed to load categories.';
  } finally {
    isLoadingLevel.value = false;
  }
};

// Every row here shares the same parent (whatever level we are currently
// browsing), so — unlike the old recursive Tree view — there is no
// cross-parent check to make before a drop is allowed. Root and child
// levels still need separate handling below: root items are a local
// array, child items live in the shared, reactive categoryChildrenCache.
const draggedCatId = ref<string | null>(null);
const dragOverCatId = ref<string | null>(null);

const onCatDragStart = (e: DragEvent, cat: Category) => {
  draggedCatId.value = String(cat.id);
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(cat.id));
  }
};

const onCatDragOver = (e: DragEvent, cat: Category) => {
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  if (draggedCatId.value && draggedCatId.value !== String(cat.id)) {
    dragOverCatId.value = String(cat.id);
  }
};

const onCatDragLeave = (_e: DragEvent, cat: Category) => {
  if (dragOverCatId.value === String(cat.id)) dragOverCatId.value = null;
};

const onCatDragEnd = () => {
  draggedCatId.value = null;
  dragOverCatId.value = null;
};

const handleReorder = async (source: Category, target: Category) => {
  if (!currentNodeId.value) {
    const list = [...rootCategories.value];
    const draggedIdx = list.findIndex(c => String(c.id) === String(source.id));
    const targetIdx = list.findIndex(c => String(c.id) === String(target.id));
    if (draggedIdx === -1 || targetIdx === -1) return;

    const [moved] = list.splice(draggedIdx, 1);
    if (!moved) return;
    list.splice(targetIdx, 0, moved);
    rootCategories.value = list;

    try {
      await categoryService.reorderCategory(source.slug, targetIdx + 1);
      toastSuccess(`Category [${source.name}] reordered successfully.`);
    } catch (err: any) {
      handleApiError(err, 'Failed to reorder category.');
      await loadCurrentLevel(true);
    }
    return;
  }

  const parentKey = currentNodeId.value;
  const cached = categoryService.categoryChildrenCache.value[parentKey];
  if (!cached || !Array.isArray(cached)) return;

  const list = [...cached];
  const draggedIdx = list.findIndex(c => String(c.id) === String(source.id));
  const targetIdx = list.findIndex(c => String(c.id) === String(target.id));
  if (draggedIdx === -1 || targetIdx === -1) return;

  const [moved] = list.splice(draggedIdx, 1);
  if (!moved) return;
  list.splice(targetIdx, 0, moved);
  categoryService.categoryChildrenCache.value = {
    ...categoryService.categoryChildrenCache.value,
    [parentKey]: list,
  };

  try {
    await categoryService.reorderCategory(source.slug, targetIdx + 1);
    toastSuccess(`Category [${source.name}] reordered successfully.`);
  } catch (err: any) {
    handleApiError(err, 'Failed to reorder category.');
    await categoryService.refreshChildrenForParent(parentKey);
  }
};

const onCatDrop = async (e: DragEvent, targetCat: Category) => {
  const sourceId = draggedCatId.value;
  draggedCatId.value = null;
  dragOverCatId.value = null;
  if (!sourceId || sourceId === String(targetCat.id)) return;

  const source = currentLevelItems.value.find(c => String(c.id) === sourceId);
  if (!source) return;

  await handleReorder(source, targetCat);
};

// Each call supersedes the previous one: a slower path response for a node
// the admin has already left must not overwrite the current category, or
// "Add subcategory" would attach the new category to the wrong parent.
let breadcrumbRequest = 0;

const loadBreadcrumb = async (id: string | null) => {
  const request = ++breadcrumbRequest;
  if (!id) {
    breadcrumbPath.value = [];
    currentCategory.value = null;
    return;
  }
  const path = await categoryService.getCategoryPath({ id });
  if (request !== breadcrumbRequest || id !== currentNodeId.value) return;
  breadcrumbPath.value = path;
  const last = path[path.length - 1];
  currentCategory.value = last
    ? { id: String(last.id), name: last.name, slug: last.slug } as Category
    : null;
};

const loadCounts = async () => {
  const ids = displayedCategories.value.map(c => c.id);
  if (currentNodeId.value) ids.push(currentNodeId.value);
  const uniqueIds = [...new Set(ids)];
  if (uniqueIds.length === 0) {
    countsById.value = {};
    return;
  }
  isLoadingCounts.value = true;
  try {
    const result = await categoryService.getCategoryCounts(uniqueIds);
    // Merge rather than replace: a slower in-flight call for a smaller
    // id set (e.g. the brief moment before this level's children have
    // loaded) must not wipe out counts a later call already resolved.
    countsById.value = { ...countsById.value, ...result };
  } finally {
    isLoadingCounts.value = false;
  }
};

watch(() => displayedCategories.value.map(c => c.id).join(','), () => {
  loadCounts();
}, { immediate: true });

// This category's full ancestor chain is already resolved for the
// breadcrumb, so a child row's storefront URL is built from it directly
// rather than re-deriving the chain per row.
const getRowStorefrontUrl = (cat: Category): string => {
  const ancestorSlugs = breadcrumbPath.value.map(p => p.slug);
  return `/product-category/${[...ancestorSlugs, cat.slug].join('/')}/`;
};

const goToRoot = () => {
  currentNodeId.value = null;
};

const goToNode = (id: string) => {
  currentNodeId.value = id;
};

watch(currentNodeId, async (newId) => {
  const currentRouteNode = route.query[NODE_QUERY_KEY];
  const currentRouteNodeStr = currentRouteNode ? String(currentRouteNode) : null;
  if (currentRouteNodeStr !== newId) {
    const query: Record<string, any> = { ...route.query };
    if (newId) query[NODE_QUERY_KEY] = newId;
    else delete query[NODE_QUERY_KEY];
    router.replace({ query });
  }
  emit('clear-selection');
  await Promise.all([loadCurrentLevel(), loadBreadcrumb(newId)]);
});

watch(() => route.query[NODE_QUERY_KEY], (newVal) => {
  const newId = newVal ? String(newVal) : null;
  if (newId !== currentNodeId.value) {
    currentNodeId.value = newId;
  }
});

const refresh = async () => {
  await loadCurrentLevel(true);
  await loadCounts();
};

onMounted(async () => {
  await Promise.all([loadCurrentLevel(), loadBreadcrumb(currentNodeId.value)]);
});

defineExpose({
  refresh,
  refreshRoots: refresh,
  fetchRoots: refresh,
  rootCategories,
});
</script>

<template>
  <div class="bg-card text-card-foreground border border-border rounded-2xl p-6 shadow-sm space-y-4">
    <!-- Header: breadcrumb, mode tabs, reload -->
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-border/80 pb-4">
      <nav class="flex items-center gap-1.5 text-xs font-bold overflow-x-auto whitespace-nowrap" aria-label="Category breadcrumb">
        <button
          type="button"
          @click="goToRoot"
          :disabled="!currentNodeId"
          :class="!currentNodeId ? 'text-foreground cursor-default' : 'text-muted-foreground hover:text-primary transition-colors cursor-pointer'"
        >
          All Categories
        </button>
        <template v-for="(crumb, idx) in breadcrumbPath" :key="crumb.id">
          <ChevronRight class="w-3 h-3 text-muted-foreground/50 shrink-0" />
          <button
            type="button"
            @click="goToNode(String(crumb.id))"
            :disabled="idx === breadcrumbPath.length - 1"
            :class="idx === breadcrumbPath.length - 1 ? 'text-foreground cursor-default truncate max-w-[180px]' : 'text-muted-foreground hover:text-primary transition-colors cursor-pointer truncate max-w-[140px]'"
          >
            {{ decodeHtmlEntities(crumb.name) }}
          </button>
        </template>
      </nav>

      <div class="flex items-center gap-2 self-start sm:self-auto shrink-0">
        <div class="flex items-center bg-muted/60 p-1 rounded-xl border border-border/80">
          <button
            type="button"
            @click="browseMode = 'category'"
            :class="['px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer select-none', browseMode === 'category' ? 'bg-background text-primary shadow-xs' : 'text-muted-foreground hover:text-foreground']"
            title="Show all categories"
          >
            <Layers class="w-3.5 h-3.5" />
            <span>Category</span>
          </button>
          <button
            type="button"
            @click="browseMode = 'menu'"
            :class="['px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer select-none', browseMode === 'menu' ? 'bg-background text-emerald-600 dark:text-emerald-400 shadow-xs' : 'text-muted-foreground hover:text-foreground']"
            title="Show only categories in the menu"
          >
            <MenuIcon class="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>
        </div>

        <button
          type="button"
          @click="refresh"
          :disabled="isLoadingLevel"
          class="p-2 rounded-xl border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer disabled:opacity-50"
          title="Reload this level"
          aria-label="Reload this level"
        >
          <RefreshCw :class="['w-4 h-4', isLoadingLevel && 'animate-spin']" />
        </button>
      </div>
    </div>

    <!-- Current category summary: counts + quick add-subcategory -->
    <div
      v-if="currentNodeId && currentCategory"
      :class="['flex flex-wrap items-center justify-between gap-3 bg-muted/40 border border-border/60 rounded-xl px-3.5 py-2.5 transition-opacity', isLoadingCounts && 'opacity-60']"
    >
      <div class="flex flex-wrap items-center gap-3 text-xs min-w-0">
        <span class="font-extrabold text-foreground truncate max-w-[220px]">{{ decodeHtmlEntities(currentCategory.name) }}</span>
        <NuxtLink
          :to="`/admin/products/?category=${currentNodeId}`"
          class="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-primary transition-colors"
        >
          <Package class="w-3.5 h-3.5" />
          <span>{{ countsById[currentNodeId]?.product_count ?? '…' }} product{{ countsById[currentNodeId]?.product_count === 1 ? '' : 's' }}</span>
        </NuxtLink>
        <span class="text-muted-foreground font-semibold">
          {{ countsById[currentNodeId]?.subcategory_count ?? '…' }} subcategor{{ countsById[currentNodeId]?.subcategory_count === 1 ? 'y' : 'ies' }}
        </span>
      </div>
      <button
        v-if="canCreateCategory"
        type="button"
        @click="currentCategory && emit('add-subcategory', currentCategory)"
        class="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-bold rounded-lg border border-primary/30 text-primary hover:bg-primary/10 transition-colors cursor-pointer shrink-0"
      >
        <FolderPlus class="w-3.5 h-3.5" />
        <span>Add subcategory</span>
      </button>
    </div>

    <!-- Bulk Action Bar -->
    <CategoryBulkActionBar
      v-if="selectedCategoryIds.length > 0"
      :selected-count="selectedCategoryIds.length"
      :is-updating="isBulkUpdatingMenu"
      :can-delete="canBulkDelete"
      @bulk-menu-update="(v) => emit('bulk-menu-update', v)"
      @bulk-delete="emit('bulk-delete')"
      @clear="emit('clear-selection')"
    />

    <!-- Body states -->
    <div v-if="isLoadingLevel && currentLevelItems.length === 0" class="py-12 flex flex-col items-center justify-center gap-3">
      <span class="animate-spin border-3 border-primary/20 border-t-primary rounded-full w-8 h-8"></span>
      <p class="text-xs font-semibold text-muted-foreground animate-pulse">Loading categories...</p>
    </div>

    <div v-else-if="levelError" class="py-10 flex flex-col items-center justify-center gap-3 text-center bg-muted/30 rounded-xl border border-border p-6">
      <div class="w-10 h-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
        <AlertCircle class="w-5 h-5" />
      </div>
      <p class="text-xs font-semibold text-foreground">{{ levelError }}</p>
      <button type="button" @click="loadCurrentLevel(true)" class="text-xs px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground font-bold hover:opacity-90 transition-opacity">
        Retry Fetching
      </button>
    </div>

    <div v-else-if="displayedCategories.length === 0" class="py-12 text-center bg-muted/30 rounded-xl border border-border/60 p-6 space-y-2">
      <p class="text-sm font-bold text-foreground">
        {{ currentNodeId ? 'No subcategories here yet' : (browseMode === 'menu' ? 'No Menu Categories Found' : 'No Root Categories Found') }}
      </p>
      <p class="text-xs text-muted-foreground max-w-sm mx-auto">
        {{ currentNodeId
          ? 'Use "Add subcategory" above, or view this category\'s products.'
          : (browseMode === 'menu' ? 'No categories are currently marked for display in the main navigation menu.' : 'No top-level root categories matched the current filter criteria.')
        }}
      </p>
    </div>

    <div v-else class="space-y-1">
      <div
        v-for="cat in displayedCategories"
        :key="cat.id"
        draggable="true"
        @dragstart="onCatDragStart($event, cat)"
        @dragover.prevent="onCatDragOver($event, cat)"
        @dragleave="onCatDragLeave($event, cat)"
        @drop="onCatDrop($event, cat)"
        @dragend="onCatDragEnd"
        :class="[
          'group flex items-center gap-2 sm:gap-3 py-2.5 px-3 rounded-xl border hover:bg-muted/60 cursor-grab active:cursor-grabbing transition-colors',
          draggedCatId === String(cat.id) ? 'opacity-40 bg-muted/40' : '',
          dragOverCatId === String(cat.id) ? 'border-primary/60 border-dashed bg-primary/5' : 'border-transparent hover:border-border/60'
        ]"
      >
        <GripVertical class="w-3.5 h-3.5 text-muted-foreground/30 group-hover:text-muted-foreground/80 shrink-0" />

        <input
          type="checkbox"
          :checked="selectedCategoryIds.includes(String(cat.id))"
          @click.stop
          @change="emit('toggle-select', cat.id)"
          class="w-4 h-4 rounded border-border text-primary focus:ring-primary/20 cursor-pointer accent-primary shrink-0"
          :aria-label="`Select ${decodeHtmlEntities(cat.name)}`"
        />

        <button
          type="button"
          @click="goToNode(String(cat.id))"
          class="flex-1 min-w-0 text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          :aria-label="`Browse subcategories of ${decodeHtmlEntities(cat.name)}`"
        >
          <CategoryNameCell :category="cat" /></button>

        <CategoryMenuStatusCell :category="cat" class="hidden sm:flex shrink-0" />

        <NuxtLink
          :to="`/admin/products/?category=${cat.id}`"
          @click.stop
          class="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-border/60 bg-background text-[10px] font-bold text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors shrink-0"
          :title="`View this category's products`"
        >
          <Package class="w-3 h-3" />
          <span>{{ countsById[cat.id]?.product_count ?? '…' }}</span>
        </NuxtLink>

        <span class="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-bold text-muted-foreground/70 shrink-0 w-10 justify-end">
          <template v-if="countsById[cat.id]?.subcategory_count">{{ countsById[cat.id]?.subcategory_count }}</template>
          <ChevronRight class="w-3.5 h-3.5" />
        </span>

        <div @click.stop>
          <CategoryRowActions
            variant="row"
            :category="cat"
            :storefront-url="getRowStorefrontUrl(cat)"
            :toggling-menu-slug="togglingMenuSlug"
            :processing-featured-category-id="processingFeaturedCategoryId"
            :can-toggle-menu="canToggleCategoryMenu(cat)"
            :can-toggle-featured="canToggleCategoryFeatured(cat)"
            :can-view="canViewCategory"
            :can-edit="canEditCategory"
            :can-create="canCreateCategory"
            :can-delete="canDeleteCategory"
            @toggle-menu="emit('toggle-menu', $event)"
            @toggle-featured="emit('toggle-featured', $event)"
            @view="emit('view', $event)"
            @featured-icon="emit('featured-icon', $event)"
            @edit="emit('edit', $event)"
            @add-subcategory="emit('add-subcategory', $event)"
            @delete="emit('delete', $event)"
          />
        </div>
      </div>
    </div>
  </div>
</template>
