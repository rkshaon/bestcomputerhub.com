<!-- File: /features/admin/brands/components/BrandFilterBar.vue -->
<script setup lang="ts">
import { LayoutGrid, List } from 'lucide-vue-next';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import { BRAND_SORT_OPTIONS, type BrandSortOrder } from '@/features/admin/brands/utils/brandDisplay';

const searchQuery = defineModel<string>('searchQuery', { required: true });
const viewMode = defineModel<'grid' | 'list'>('viewMode', { required: true });
const statusFilter = defineModel<'all' | 'active' | 'inactive'>('statusFilter', { required: true });
const noProductFilter = defineModel<boolean>('noProductFilter', { required: true });
const sortOrder = defineModel<BrandSortOrder>('sortOrder', { required: true });
const itemsPerPage = defineModel<number>('itemsPerPage', { required: true });
</script>

<template>
  <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
      <UiSearchInput 
        v-model="searchQuery" 
        placeholder="Search brands..." 
        class="w-full sm:w-80"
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
    </div>

    <div class="flex items-center gap-3 self-end sm:self-center">
      <div class="flex items-center gap-2 border-l border-border pl-3">
        <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Status:</span>
        <select 
          v-model="statusFilter"
          class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 transition-all"
        >
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <!-- Sort order (drag-and-drop re-ordering applies to Display order only) -->
      <div class="flex items-center gap-2">
        <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Sort:</span>
        <select
          v-model="sortOrder"
          aria-label="Sort brands"
          class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 transition-all"
        >
          <option v-for="option in BRAND_SORT_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>

      <!-- Brands with no products -->
      <button
        type="button"
        @click="noProductFilter = !noProductFilter"
        :aria-pressed="noProductFilter"
        :class="[
          'h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all focus:ring-2 focus:ring-ring/20 outline-none',
          noProductFilter
            ? 'bg-primary text-primary-foreground border-primary'
            : 'bg-background text-foreground border-input hover:bg-muted'
        ]"
      >
        No products
      </button>

      <!-- Items per page selector (List view only) -->
      <div v-if="viewMode === 'list'" class="flex items-center gap-1.5 border-l border-border pl-2.5">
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
