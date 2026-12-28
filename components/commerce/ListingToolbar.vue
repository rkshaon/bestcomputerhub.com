<script setup lang="ts">
import { Grid, List } from 'lucide-vue-next';
import { cn } from '@/utils';

// Product listing toolbar: title, page size, optional grid/list toggle and sort.
const props = withDefaults(defineProps<{
  title: string;
  pageSize: number;
  sort: string;
  sortOptions: readonly { value: string; label: string }[];
  pageSizeOptions?: readonly number[];
  showViewToggle?: boolean;
  viewMode?: 'grid' | 'list';
}>(), {
  pageSizeOptions: () => [16, 24, 48, 96],
  showViewToggle: false,
  viewMode: 'grid'
});

const emit = defineEmits<{
  'update:pageSize': [value: number];
  'update:sort': [value: string];
  'update:viewMode': [value: 'grid' | 'list'];
}>();

const onPageSize = (event: Event) => {
  emit('update:pageSize', Number((event.target as HTMLSelectElement).value));
};
const onSort = (event: Event) => {
  emit('update:sort', (event.target as HTMLSelectElement).value);
};
</script>

<template>
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/60">
    <h2 class="text-2xl font-display font-bold tracking-tight text-foreground">
      {{ props.title }}
    </h2>

    <div class="flex items-center gap-2 sm:gap-3 flex-wrap shrink-0">
      <div class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        <span class="hidden sm:inline">Show:</span>
        <select
          :value="props.pageSize"
          class="h-11 bg-background border border-border/85 rounded-xl px-3 text-xs font-bold uppercase tracking-wider outline-none cursor-pointer focus:ring-2 focus:ring-primary/20 shrink-0"
          aria-label="Show items per page"
          @change="onPageSize"
        >
          <option v-for="size in props.pageSizeOptions" :key="size" :value="size">{{ size }} / page</option>
        </select>
      </div>

      <div v-if="props.showViewToggle" class="flex items-center border rounded-lg overflow-hidden">
        <button
          type="button"
          @click="emit('update:viewMode', 'grid')"
          :class="cn('p-2.5 transition-all shrink-0 cursor-pointer', props.viewMode === 'grid' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted')"
          title="Grid view"
          aria-label="Grid view"
        >
          <Grid class="w-4 h-4" />
        </button>
        <button
          type="button"
          @click="emit('update:viewMode', 'list')"
          :class="cn('p-2.5 transition-all shrink-0 cursor-pointer', props.viewMode === 'list' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted')"
          title="List view"
          aria-label="List view"
        >
          <List class="w-4 h-4" />
        </button>
      </div>

      <select
        :value="props.sort"
        class="h-11 bg-background border border-border/85 rounded-xl px-3 sm:px-4 text-xs font-bold uppercase tracking-wider outline-none cursor-pointer focus:ring-2 focus:ring-primary/20 shrink-0"
        aria-label="Sort products"
        @change="onSort"
      >
        <option v-for="option in props.sortOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
  </div>
</template>
