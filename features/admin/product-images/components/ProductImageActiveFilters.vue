<script setup lang="ts">
import { X } from 'lucide-vue-next';

defineProps<{
  selectedProductIds: string[];
  isHighResolutionFilter: boolean;
  isRatioMismatchFilter: boolean;
  getProductName: (id: string) => string;
}>();

const emit = defineEmits<{
  (e: 'remove-product', id: string): void;
  (e: 'clear-high-resolution'): void;
  (e: 'clear-ratio-mismatch'): void;
  (e: 'clear-all'): void;
}>();
</script>

<template>
  <!-- Active Filter Badges Bar -->
  <div class="flex flex-wrap items-center gap-1.5 px-3.5 py-2 bg-muted/10 border-b border-border text-xs">
    <span class="text-[11px] font-semibold text-muted-foreground">Filtered by:</span>
    
    <!-- Product Badges -->
    <div 
      v-for="id in selectedProductIds" 
      :key="id"
      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 text-[11px] font-medium"
    >
      <span class="truncate max-w-[180px]">{{ getProductName(id) }}</span>
      <button 
        type="button" 
        @click="emit('remove-product', id)"
        class="hover:bg-primary/20 rounded-full p-0.5 transition-colors cursor-pointer"
        title="Remove product filter"
      >
        <X class="w-3 h-3" />
      </button>
    </div>

    <!-- High Resolution Badge -->
    <div 
      v-if="isHighResolutionFilter"
      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20 text-[11px] font-medium"
    >
      <span>High Resolution (>500px)</span>
      <button 
        type="button" 
        @click="emit('clear-high-resolution')"
        class="hover:bg-blue-500/20 rounded-full p-0.5 transition-colors cursor-pointer"
        title="Remove high resolution filter"
      >
        <X class="w-3 h-3" />
      </button>
    </div>

    <!-- Non-Square Ratio Badge -->
    <div 
      v-if="isRatioMismatchFilter"
      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-[11px] font-medium"
    >
      <span>Non-Square Ratio</span>
      <button 
        type="button" 
        @click="emit('clear-ratio-mismatch')"
        class="hover:bg-amber-500/20 rounded-full p-0.5 transition-colors cursor-pointer"
        title="Remove non-square ratio filter"
      >
        <X class="w-3 h-3" />
      </button>
    </div>

    <button 
      type="button" 
      @click="emit('clear-all')"
      class="text-[11px] font-bold text-destructive hover:underline ml-1 cursor-pointer"
    >
      Clear All
    </button>
  </div>
</template>
