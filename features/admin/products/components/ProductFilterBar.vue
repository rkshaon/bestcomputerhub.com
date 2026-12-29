<!-- File: /features/admin/products/components/ProductFilterBar.vue -->
<script setup lang="ts">
import { X, LayoutGrid, List } from 'lucide-vue-next';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import AdminFilterSelect from '@/components/admin/ui/AdminFilterSelect.vue';
import AdminFilterToggle from '@/components/admin/ui/AdminFilterToggle.vue';

defineProps<{
  hasActiveFilters: boolean;
  /** Focus the search box on mount (off when a modal is opened from the URL). */
  autofocusSearch?: boolean;
}>();

defineEmits<{
  (e: 'clear'): void;
}>();

const searchQuery = defineModel<string>('search', { required: true });
const viewMode = defineModel<'grid' | 'list'>('viewMode', { required: true });
const isZeroFilter = defineModel<boolean>('isZero', { required: true });
const isOutOfStockFilter = defineModel<boolean>('isOutOfStock', { required: true });
const isInStockFilter = defineModel<boolean>('isInStock', { required: true });
const isUpcomingFilter = defineModel<boolean>('isUpcoming', { required: true });
const noImageFilter = defineModel<boolean>('noImage', { required: true });
const noCategoryFilter = defineModel<boolean>('noCategory', { required: true });
const noWarrantyFilter = defineModel<boolean>('noWarranty', { required: true });
const onSaleFilter = defineModel<boolean>('onSale', { required: true });
const itemsPerPage = defineModel<number>('itemsPerPage', { required: true });
</script>

<template>
  <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
    <div class="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
      <UiSearchInput
        v-model="searchQuery"
        placeholder="Search products by name, SKU..."
        :autofocus="autofocusSearch"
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
      </div>

      <!-- Category Multi-Select Popover -->
      <slot name="category-filter" />

      <!-- Brand Multi-Select Popover -->
      <slot name="brand-filter" />

      <!-- Boolean Status Toggle Filters -->
      <div class="flex items-center gap-1.5">
        <AdminFilterToggle
          id="products-is-zero-filter"
          :pressed="isZeroFilter"
          label="ZERO price"
          title="Filter to zero-price products only"
          @click="isZeroFilter = !isZeroFilter"
        />
        <AdminFilterToggle
          id="products-is-out-of-stock-filter"
          :pressed="isOutOfStockFilter"
          label="Out of Stock"
          title="Filter to out-of-stock products only"
          @click="isOutOfStockFilter = !isOutOfStockFilter"
        />
        <AdminFilterToggle
          id="products-is-in-stock-filter"
          :pressed="isInStockFilter"
          label="In Stock"
          title="Filter to in-stock products only"
          @click="isInStockFilter = !isInStockFilter"
        />
        <AdminFilterToggle
          id="products-is-upcoming-filter"
          :pressed="isUpcomingFilter"
          label="Upcoming"
          title="Filter to upcoming products (price hidden) only"
          @click="isUpcomingFilter = !isUpcomingFilter"
        />
        <AdminFilterToggle
          id="products-no-image-filter"
          :pressed="noImageFilter"
          label="No Image"
          title="Filter to products with no active image"
          @click="noImageFilter = !noImageFilter"
        />
        <AdminFilterToggle
          id="products-no-category-filter"
          :pressed="noCategoryFilter"
          label="No Category"
          title="Filter to products with no category"
          @click="noCategoryFilter = !noCategoryFilter"
        />
        <AdminFilterToggle
          id="products-no-warranty-filter"
          :pressed="noWarrantyFilter"
          label="No Warranty"
          title="Filter to products with no warranty"
          @click="noWarrantyFilter = !noWarrantyFilter"
        />
        <AdminFilterToggle
          id="products-on-sale-filter"
          :pressed="onSaleFilter"
          label="On Sale"
          title="Filter to products with a discount applying now"
          @click="onSaleFilter = !onSaleFilter"
        />
      </div>
    </div>

    <div class="flex items-center gap-2 self-end lg:self-center shrink-0">
      <!-- Clear Filters button when any filter active -->
      <button
        v-if="hasActiveFilters"
        type="button"
        @click="$emit('clear')"
        class="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
        title="Clear all filters"
      >
        <X class="w-3.5 h-3.5" />
        <span>Clear</span>
      </button>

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
    </div>
  </div>
</template>
