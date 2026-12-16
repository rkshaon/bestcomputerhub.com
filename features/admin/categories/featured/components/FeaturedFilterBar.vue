<!-- File: /features/admin/categories/featured/components/FeaturedFilterBar.vue -->
<script setup lang="ts">
import { List, LayoutGrid } from 'lucide-vue-next';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';

const searchQuery = defineModel<string>('search', { required: true });
const viewMode = defineModel<'list' | 'grid'>('viewMode', { required: true });
</script>

<template>
  <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
    <UiSearchInput
      v-model="searchQuery"
      placeholder="Search featured categories by name, slug or description..."
      class="w-full sm:w-80"
    />

    <div class="flex items-center gap-2 self-end sm:self-auto">
      <!-- View Mode Switcher -->
      <div class="flex items-center bg-muted/60 p-1 rounded-lg border border-border/80">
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
      </div>
    </div>
  </div>
</template>
