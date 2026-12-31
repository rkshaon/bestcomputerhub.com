<script setup lang="ts">
import { Grid, List } from 'lucide-vue-next';
import { cn } from '@/utils';

// Product listing toolbar: an optional `search` slot on the left (takes the space the controls leave), and page size,
// optional grid/list toggle and sort on the right. No title.
const props = withDefaults(defineProps<{
  sortOptions: readonly { value: string; label: string }[];
  pageSizeOptions?: readonly number[];
  showViewToggle?: boolean;
}>(), {
  pageSizeOptions: () => [16, 24, 48, 96],
  showViewToggle: false
});

const pageSize = defineModel<number>('pageSize', { required: true });
const sort = defineModel<string>('sort', { required: true });
const viewMode = defineModel<'grid' | 'list'>('viewMode', { default: 'grid' });
</script>

<template>
  <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4 pb-6 border-b border-border/60">
    <div v-if="$slots.search" class="w-full sm:flex-1 sm:min-w-[16rem]">
      <slot name="search" />
    </div>

    <div class="flex items-center justify-end gap-2 sm:gap-3 flex-wrap sm:ml-auto">
      <div class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        <span class="hidden sm:inline">Show:</span>
        <select
          v-model="pageSize"
          class="h-11 bg-background border border-border/85 rounded-xl px-3 text-xs font-bold uppercase tracking-wider outline-none cursor-pointer focus:ring-2 focus:ring-primary/20 shrink-0"
          aria-label="Show items per page"
        >
          <option v-for="size in props.pageSizeOptions" :key="size" :value="size">{{ size }} / page</option>
        </select>
      </div>

      <div v-if="props.showViewToggle" class="flex items-center border rounded-lg overflow-hidden">
        <button
          type="button"
          @click="viewMode = 'grid'"
          :class="cn('p-2.5 transition-all shrink-0 cursor-pointer', viewMode === 'grid' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted')"
          title="Grid view"
          aria-label="Grid view"
        >
          <Grid class="w-4 h-4" />
        </button>
        <button
          type="button"
          @click="viewMode = 'list'"
          :class="cn('p-2.5 transition-all shrink-0 cursor-pointer', viewMode === 'list' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted')"
          title="List view"
          aria-label="List view"
        >
          <List class="w-4 h-4" />
        </button>
      </div>

      <select
        v-model="sort"
        class="h-11 bg-background border border-border/85 rounded-xl px-3 sm:px-4 text-xs font-bold uppercase tracking-wider outline-none cursor-pointer focus:ring-2 focus:ring-primary/20 shrink-0"
        aria-label="Sort products"
      >
        <option v-for="option in props.sortOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
  </div>
</template>
