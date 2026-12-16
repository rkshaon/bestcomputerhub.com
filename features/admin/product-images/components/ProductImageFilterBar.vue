<script setup lang="ts">
import { LayoutGrid, List } from 'lucide-vue-next';
import AdminFilterSelect from '@/components/admin/ui/AdminFilterSelect.vue';
import AdminFilterToggle from '@/components/admin/ui/AdminFilterToggle.vue';
import ProductImageProductFilter from '@/features/admin/product-images/components/ProductImageProductFilter.vue';
import type { Product } from '@/types';

defineProps<{
  isAllPageSelected: boolean;
  isSomePageSelected: boolean;
  getProductName: (id: string) => string;
}>();

const viewMode = defineModel<'grid' | 'list'>('viewMode', { required: true });
const selectedProductIds = defineModel<string[]>('selectedProductIds', { required: true });
const isHighResolutionFilter = defineModel<boolean>('isHighResolutionFilter', { required: true });
const isRatioMismatchFilter = defineModel<boolean>('isRatioMismatchFilter', { required: true });
const itemsPerPage = defineModel<number>('itemsPerPage', { required: true });

const emit = defineEmits<{
  (e: 'toggle-select-all'): void;
  (e: 'products-loaded', products: Product[]): void;
}>();
</script>

<template>
  <div class="p-3 border-b border-border bg-muted/20 flex flex-wrap items-center justify-between gap-3">
    <div class="flex flex-wrap items-center gap-2">
      <!-- Select All Control -->
      <div class="flex items-center gap-2 pl-1 pr-3 py-1 bg-background border border-input rounded-lg shadow-2xs">
        <input
          type="checkbox"
          :checked="isAllPageSelected"
          :indeterminate="isSomePageSelected"
          @change="emit('toggle-select-all')"
          class="w-4 h-4 rounded border-border text-primary focus:ring-ring cursor-pointer bg-background shadow-xs"
          title="Select all images on this page"
          aria-label="Select all images on this page"
        />
        <span class="text-xs font-semibold text-foreground select-none">Select All</span>
      </div>

      <!-- View Toggle Buttons -->
      <div class="flex items-center bg-muted/60 p-1 rounded-lg border border-border/80">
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

      <ProductImageProductFilter
        v-model="selectedProductIds"
        :get-product-name="getProductName"
        @products-loaded="(products) => emit('products-loaded', products)"
      />

      <!-- Boolean Status Toggle Filters -->
      <div class="flex items-center gap-1.5">
        <AdminFilterToggle
          :pressed="isHighResolutionFilter"
          label="High Resolution"
          title="Filter to high resolution images only"
          @click="isHighResolutionFilter = !isHighResolutionFilter"
        />

        <AdminFilterToggle
          :pressed="isRatioMismatchFilter"
          label="Non-Square Ratio"
          title="Filter to non-square ratio images only"
          @click="isRatioMismatchFilter = !isRatioMismatchFilter"
        />
      </div>
    </div>
    
    <div class="flex items-center gap-2 ml-auto">
      <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</span>
      <AdminFilterSelect
        v-model="itemsPerPage">
        <option :value="5">5 / page</option>
        <option :value="10">10 / page</option>
        <option :value="25">25 / page</option>
        <option :value="50">50 / page</option>
        <option :value="100">100 / page</option>
      </AdminFilterSelect>
    </div>
  </div>
</template>
