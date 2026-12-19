<!-- File: /features/admin/categories/components/CategoryFilterBar.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { ChevronDown, LayoutGrid, List, FolderTree, RotateCcw, X } from 'lucide-vue-next';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import AdminFilterSelect from '@/components/admin/ui/AdminFilterSelect.vue';
import AdminFilterToggle from '@/components/admin/ui/AdminFilterToggle.vue';
import { useCategoryService } from '@/composables/useCategoryService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { decodeHtmlEntities } from '@/utils';
import type { Category } from '@/types';

interface Props {
  categories: Category[];
  hasActiveFilters: boolean;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: 'refresh'): void;
  (e: 'clear'): void;
}>();

const searchQuery = defineModel<string>('search', { required: true });
const viewMode = defineModel<'grid' | 'list' | 'tree'>('viewMode', { required: true });
const onlyParentsFilter = defineModel<boolean>('onlyParents', { required: true });
const onlyMenusFilter = defineModel<boolean>('onlyMenus', { required: true });
const parentFilter = defineModel<string>('parent', { required: true });
const menuFilter = defineModel<string>('menu', { required: true });
const ordering = defineModel<string>('ordering', { required: true });
const itemsPerPage = defineModel<number>('itemsPerPage', { required: true });
const noSubcategoryFilter = defineModel<boolean>('noSubcategory', { required: true });
const noProductFilter = defineModel<boolean>('noProduct', { required: true });
const noBlogPostFilter = defineModel<boolean>('noBlogPost', { required: true });
const noSupplierFilter = defineModel<boolean>('noSupplier', { required: true });

const categoryService = useCategoryService();

// Infinite scroll options for Root / Parent categories filter (GET /api/v1/categories/?is_parent=true)
const parentPagination = useInfinitePagination<Category>({
  fetcher: async (params) => {
    return await categoryService.getCategoriesList({
      page: params.page,
      page_size: 10,
      is_parent: true
    });
  },
  pageSize: 10,
  dedupeKey: (c) => String(c.id),
  autoFetch: true
});

// Infinite scroll options for Menu categories filter (GET /api/v1/categories/?is_menu=true)
const menuPagination = useInfinitePagination<Category>({
  fetcher: async (params) => {
    return await categoryService.getCategoriesList({
      page: params.page,
      page_size: 10,
      is_menu: true
    });
  },
  pageSize: 10,
  dedupeKey: (c) => String(c.id),
  autoFetch: true
});

// Filter dropdown visibility & popover refs
const isParentDropdownOpen = ref(false);
const isMenuDropdownOpen = ref(false);
const parentDropdownRef = ref<HTMLElement | null>(null);
const menuDropdownRef = ref<HTMLElement | null>(null);
const parentDropdownTriggerRef = ref<HTMLButtonElement | null>(null);
const menuDropdownTriggerRef = ref<HTMLButtonElement | null>(null);

const toggleParentDropdown = () => {
  isParentDropdownOpen.value = !isParentDropdownOpen.value;
  if (isParentDropdownOpen.value) {
    isMenuDropdownOpen.value = false;
  } else {
    parentDropdownTriggerRef.value?.focus();
  }
};

const closeParentDropdown = (restoreFocus = false) => {
  if (isParentDropdownOpen.value) {
    isParentDropdownOpen.value = false;
    if (restoreFocus) {
      nextTick(() => {
        parentDropdownTriggerRef.value?.focus();
      });
    }
  }
};

const toggleMenuDropdown = () => {
  isMenuDropdownOpen.value = !isMenuDropdownOpen.value;
  if (isMenuDropdownOpen.value) {
    isParentDropdownOpen.value = false;
  } else {
    menuDropdownTriggerRef.value?.focus();
  }
};

const closeMenuDropdown = (restoreFocus = false) => {
  if (isMenuDropdownOpen.value) {
    isMenuDropdownOpen.value = false;
    if (restoreFocus) {
      nextTick(() => {
        menuDropdownTriggerRef.value?.focus();
      });
    }
  }
};

const selectParent = (val: string) => {
  parentFilter.value = val;
  closeParentDropdown(true);
};

const selectMenu = (val: string) => {
  menuFilter.value = val;
  closeMenuDropdown(true);
};

const activeParentLabel = computed(() => {
  if (parentFilter.value === 'all') return 'All Levels';
  if (parentFilter.value === 'none') return 'Main Categories Only';
  const found = parentPagination.items.value.find(c => String(c.id) === parentFilter.value) 
    || props.categories.find(c => String(c.id) === parentFilter.value);
  return found ? `Sub of ${found.name}` : `Parent: ${parentFilter.value}`;
});

const activeMenuLabel = computed(() => {
  if (menuFilter.value === 'all') return 'All Categories';
  if (menuFilter.value === 'menu_only') return 'In Menu Only';
  const found = menuPagination.items.value.find(c => String(c.id) === menuFilter.value);
  return found ? `Menu: ${found.name}` : `Menu: ${menuFilter.value}`;
});

const handleGlobalClick = (e: MouseEvent) => {
  const target = e.target as Node;
  if (parentDropdownRef.value && !parentDropdownRef.value.contains(target)) {
    closeParentDropdown();
  }
  if (menuDropdownRef.value && !menuDropdownRef.value.contains(target)) {
    closeMenuDropdown();
  }
};

const handleGlobalKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    if (isParentDropdownOpen.value) {
      closeParentDropdown(true);
      e.stopPropagation();
    } else if (isMenuDropdownOpen.value) {
      closeMenuDropdown(true);
      e.stopPropagation();
    }
  }
};

onMounted(() => {
  window.addEventListener('click', handleGlobalClick);
  window.addEventListener('keydown', handleGlobalKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('click', handleGlobalClick);
  window.removeEventListener('keydown', handleGlobalKeydown);
});

// The page resolves a parent id to its name from the options loaded here.
defineExpose({ parentItems: computed(() => parentPagination.items.value) });
</script>

<template>
  <div class="bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs space-y-2.5">
    <div class="flex flex-col sm:flex-row items-center justify-between gap-3">
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
        <UiSearchInput 
          v-model="searchQuery" 
          placeholder="Search categories by name, web address or description..." 
          class="w-full sm:w-72"
        />

        <!-- View Toggle Buttons -->
        <div class="flex items-center self-start sm:self-auto bg-muted/60 p-1 rounded-lg border border-border/80">
          <button
            type="button"
            @click="viewMode = 'grid'"
            :class="[
              'h-7 w-7 rounded-md transition-all flex items-center justify-center cursor-pointer',
              viewMode === 'grid'
                ? 'bg-background text-primary shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            ]"
            title="Grid View"
            aria-label="Grid view"
          >
            <LayoutGrid class="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            @click="viewMode = 'list'"
            :class="[
              'h-7 w-7 rounded-md transition-all flex items-center justify-center cursor-pointer',
              viewMode === 'list'
                ? 'bg-background text-primary shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            ]"
            title="List View"
            aria-label="List view"
          >
            <List class="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            @click="viewMode = 'tree'"
            :class="[
              'h-7 w-7 rounded-md transition-all flex items-center justify-center cursor-pointer',
              viewMode === 'tree'
                ? 'bg-background text-primary shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            ]"
            title="Browse (drill-down into subcategories)"
            aria-label="Browse view"
          >
            <FolderTree class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      
      <div class="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
        <!-- Boolean Filters: Only Parents & Only Menus -->
        <div class="flex items-center gap-2">
          <AdminFilterToggle
          :pressed="onlyParentsFilter"
          label="Only Parents"
          title="Filter to root/parent categories only"
          @click="onlyParentsFilter = !onlyParentsFilter"
        />

          <AdminFilterToggle
          :pressed="onlyMenusFilter"
          label="Only Menus"
          title="Filter to menu categories only"
          @click="onlyMenusFilter = !onlyMenusFilter"
        />
        </div>

        <!-- Parent grouping filter dropdown (Structural Level) -->
        <div ref="parentDropdownRef" class="relative">
          <div class="flex items-center gap-2 border-l border-border pl-3">
            <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground whitespace-nowrap">Level:</span>
            <button 
              ref="parentDropdownTriggerRef"
              type="button"
              @click.stop="toggleParentDropdown"
              :aria-expanded="isParentDropdownOpen"
              class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 transition-all flex items-center justify-between gap-1.5 min-w-[135px]"
            >
              <span class="truncate">{{ activeParentLabel }}</span>
              <ChevronDown :class="['w-3.5 h-3.5 shrink-0 transition-transform duration-200', isParentDropdownOpen && 'rotate-180']" />
            </button>
          </div>

          <!-- Parent Options Popover Menu -->
          <div 
            v-if="isParentDropdownOpen"
            @click.stop
            @keydown.esc.stop="closeParentDropdown(true)"
            class="absolute right-0 sm:left-4 z-30 mt-2 w-60 bg-card border border-border rounded-xl shadow-lg p-1.5 text-xs font-medium animate-in fade-in zoom-in-95 duration-150"
          >
            <div class="max-h-52 overflow-y-auto space-y-1 p-0.5 scrollbar-thin">
              <button
                type="button"
                @click="selectParent('all')"
                :class="[
                  'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-between',
                  parentFilter === 'all' ? 'bg-primary/10 text-primary font-extrabold' : 'hover:bg-muted text-foreground'
                ]"
              >
                <span>All Levels</span>
                <span v-if="parentFilter === 'all'" class="w-1.5 h-1.5 rounded-full bg-primary"></span>
              </button>

              <button
                type="button"
                @click="selectParent('none')"
                :class="[
                  'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-between',
                  parentFilter === 'none' ? 'bg-primary/10 text-primary font-extrabold' : 'hover:bg-muted text-foreground'
                ]"
              >
                <span>Main Categories Only</span>
                <span v-if="parentFilter === 'none'" class="w-1.5 h-1.5 rounded-full bg-primary"></span>
              </button>

              <div class="my-1 border-t border-border/60"></div>

              <!-- Root category options from GET /api/v1/categories/?is_parent=true -->
              <button
                v-for="parentCat in parentPagination.items.value"
                :key="parentCat.id"
                type="button"
                @click="selectParent(String(parentCat.id))"
                :class="[
                  'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between',
                  parentFilter === String(parentCat.id) ? 'bg-primary/10 text-primary font-extrabold' : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                ]"
              >
                <span class="truncate">Sub of {{ decodeHtmlEntities(parentCat.name) }}</span>
                <span v-if="parentFilter === String(parentCat.id)" class="w-1.5 h-1.5 rounded-full bg-primary shrink-0"></span>
              </button>

              <!-- Infinite Scroll Sentinel for Root Filter -->
              <UiInfiniteScroll
                :has-more="parentPagination.hasMore.value"
                :is-loading="parentPagination.isFetchingNextPage.value"
                :error="parentPagination.error.value"
                @load-more="parentPagination.loadNextPage"
                @retry="parentPagination.loadNextPage"
              />
            </div>
          </div>
        </div>

        <!-- Menu Filter Dropdown (Menu Categories) -->
        <div ref="menuDropdownRef" class="relative">
          <div class="flex items-center gap-2 border-l border-border pl-3">
            <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground whitespace-nowrap">Menu:</span>
            <button 
              ref="menuDropdownTriggerRef"
              type="button"
              @click.stop="toggleMenuDropdown"
              :aria-expanded="isMenuDropdownOpen"
              class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 transition-all flex items-center justify-between gap-1.5 min-w-[135px]"
            >
              <span class="truncate">{{ activeMenuLabel }}</span>
              <ChevronDown :class="['w-3.5 h-3.5 shrink-0 transition-transform duration-200', isMenuDropdownOpen && 'rotate-180']" />
            </button>
          </div>

          <!-- Menu Options Popover Menu -->
          <div 
            v-if="isMenuDropdownOpen"
            @click.stop
            @keydown.esc.stop="closeMenuDropdown(true)"
            class="absolute right-0 sm:left-4 z-30 mt-2 w-60 bg-card border border-border rounded-xl shadow-lg p-1.5 text-xs font-medium animate-in fade-in zoom-in-95 duration-150"
          >
            <div class="max-h-52 overflow-y-auto space-y-1 p-0.5 scrollbar-thin">
              <button
                type="button"
                @click="selectMenu('all')"
                :class="[
                  'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-between',
                  menuFilter === 'all' ? 'bg-primary/10 text-primary font-extrabold' : 'hover:bg-muted text-foreground'
                ]"
              >
                <span>All Categories</span>
                <span v-if="menuFilter === 'all'" class="w-1.5 h-1.5 rounded-full bg-primary"></span>
              </button>

              <button
                type="button"
                @click="selectMenu('menu_only')"
                :class="[
                  'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-between',
                  menuFilter === 'menu_only' ? 'bg-primary/10 text-primary font-extrabold' : 'hover:bg-muted text-foreground'
                ]"
              >
                <span>In Menu Only</span>
                <span v-if="menuFilter === 'menu_only'" class="w-1.5 h-1.5 rounded-full bg-primary"></span>
              </button>

              <div class="my-1 border-t border-border/60"></div>

              <!-- Menu category options from GET /api/v1/categories/?is_menu=true -->
              <button
                v-for="menuCat in menuPagination.items.value"
                :key="menuCat.id"
                type="button"
                @click="selectMenu(String(menuCat.id))"
                :class="[
                  'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between',
                  menuFilter === String(menuCat.id) ? 'bg-primary/10 text-primary font-extrabold' : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                ]"
              >
                <div class="flex flex-col min-w-0 pr-2">
                  <span class="truncate font-semibold">{{ decodeHtmlEntities(menuCat.name) }}</span>
                  <span class="text-[10px] text-muted-foreground font-mono truncate">/{{ menuCat.slug }}</span>
                </div>
                <span v-if="menuFilter === String(menuCat.id)" class="w-1.5 h-1.5 rounded-full bg-primary shrink-0"></span>
              </button>

              <!-- Infinite Scroll Sentinel for Menu Filter -->
              <UiInfiniteScroll
                :has-more="menuPagination.hasMore.value"
                :is-loading="menuPagination.isFetchingNextPage.value"
                :error="menuPagination.error.value"
                @load-more="menuPagination.loadNextPage"
                @retry="menuPagination.loadNextPage"
              />
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2 border-l border-border pl-3">
          <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Order:</span>
          <AdminFilterSelect 
            v-model="ordering">
            <option value="order">Display order (first to last)</option>
            <option value="-order">Display order (last to first)</option>
            <option value="name">Name (A-Z)</option>
            <option value="-name">Name (Z-A)</option>
            <option value="slug">Web address (A-Z)</option>
            <option value="-slug">Web address (Z-A)</option>
          </AdminFilterSelect>
        </div>

        <!-- Items per page selector (List view only) -->
        <div v-if="viewMode === 'list'" class="flex items-center gap-1.5 border-l border-border pl-2.5">
          <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</span>
          <AdminFilterSelect 
            v-model="itemsPerPage">
            <option :value="5">5 / page</option>
            <option :value="10">10 / page</option>
            <option :value="25">25 / page</option>
            <option :value="50">50 / page</option>
            <option :value="100">100 / page</option>
            <option :value="1000">1000 / page</option>
          </AdminFilterSelect>
        </div>
        
        <button 
          @click="emit('refresh')" 
          class="h-9 w-9 flex items-center justify-center bg-background hover:bg-muted border border-input rounded-lg text-muted-foreground hover:text-primary transition-colors cursor-pointer shrink-0"
          title="Refresh the list"
          aria-label="Refresh categories"
        >
          <RotateCcw class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>

    <!-- Boolean Relationship Toggle Filters -->
    <div class="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border/60">
      <div class="flex flex-wrap items-center gap-1.5">
        <AdminFilterToggle
          :pressed="noSubcategoryFilter"
          label="No Subcategories"
          title="Filter to categories with no active subcategories"
          @click="noSubcategoryFilter = !noSubcategoryFilter"
        />

        <AdminFilterToggle
          :pressed="noProductFilter"
          label="No Products"
          title="Filter to categories with no active products"
          @click="noProductFilter = !noProductFilter"
        />

        <AdminFilterToggle
          :pressed="noBlogPostFilter"
          label="No Blog Posts"
          title="Filter to categories with no active blog posts"
          @click="noBlogPostFilter = !noBlogPostFilter"
        />

        <AdminFilterToggle
          :pressed="noSupplierFilter"
          label="No Suppliers"
          title="Filter to categories with no active suppliers"
          @click="noSupplierFilter = !noSupplierFilter"
        />
      </div>

      <button
        v-if="hasActiveFilters"
        type="button"
        @click="emit('clear')"
        class="h-9 px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors flex items-center gap-1 cursor-pointer ml-auto"
        title="Clear all filters"
      >
        <X class="w-3.5 h-3.5" />
        <span>Clear Filters</span>
      </button>
    </div>
  </div>
</template>
