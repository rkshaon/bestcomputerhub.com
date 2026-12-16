<!-- File: /features/admin/categories/featured/components/FeaturedGridCard.vue -->
<script setup lang="ts">
import { Sparkles, GripVertical, ArrowUp, ArrowDown } from 'lucide-vue-next';
import FeaturedRowActions from '@/features/admin/categories/featured/components/FeaturedRowActions.vue';
import { decodeHtmlEntities } from '@/utils';
import type { FeaturedCategory } from '@/types';

defineProps<{
  category: FeaturedCategory;
  index: number;
  total: number;
  isDragged: boolean;
  isDragOver: boolean;
  canEdit: boolean;
  canUnfeature: boolean;
  isUnfeaturing: boolean;
}>();

defineEmits<{
  (e: 'dragstart', event: DragEvent): void;
  (e: 'dragover', event: DragEvent): void;
  (e: 'dragleave', event: DragEvent): void;
  (e: 'drop', event: DragEvent): void;
  (e: 'dragend', event: DragEvent): void;
  (e: 'move-up'): void;
  (e: 'move-down'): void;
  (e: 'view'): void;
  (e: 'edit'): void;
  (e: 'unfeature'): void;
}>();
</script>

<template>
  <div
    draggable="true"
    @dragstart="$emit('dragstart', $event)"
    @dragover="$emit('dragover', $event)"
    @dragleave="$emit('dragleave', $event)"
    @drop="$emit('drop', $event)"
    @dragend="$emit('dragend', $event)"
    :class="[
      'bg-card text-card-foreground border border-border rounded-2xl p-5 shadow-xs hover:shadow-md transition-all duration-200 relative group flex flex-col justify-between cursor-grab active:cursor-grabbing',
      isDragged && 'opacity-40 bg-amber-500/10 border-2 border-dashed border-amber-500 ring-2 ring-amber-500/20',
      isDragOver && 'border-2 border-amber-500 bg-amber-500/15 ring-2 ring-amber-500/30'
    ]"
  >
    <div>
      <div class="flex items-start justify-between gap-3 mb-4">
        <div class="flex items-center gap-3">
          <div class="p-1 text-muted-foreground/50 group-hover:text-amber-500 transition-colors">
            <GripVertical class="w-4 h-4" />
          </div>
          <div class="w-12 h-12 rounded-2xl bg-muted/60 border border-border flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
            <img v-if="category.featured_icon" :src="category.featured_icon" :alt="category.name" class="w-full h-full object-cover" />
            <span v-else-if="category.icon" class="text-lg">{{ category.icon }}</span>
            <Sparkles v-else class="w-5 h-5 text-amber-500/60" />
          </div>
          <div class="min-w-0">
            <h3 class="font-bold text-sm text-foreground group-hover:text-primary transition-colors truncate">
              {{ decodeHtmlEntities(category.name) }}
            </h3>
            <p class="text-[10px] text-muted-foreground font-mono tracking-wider mt-0.5 truncate">
              /{{ category.slug }}/
            </p>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <Sparkles class="w-3 h-3 fill-amber-500 text-amber-500" />
            <span>#{{ category.featured_display_order ?? category.display_order ?? index + 1 }}</span>
          </span>
        </div>
      </div>

      <div class="bg-muted/30 border border-border/50 rounded-xl p-3 text-xs space-y-1.5 mb-4">
        <div class="flex justify-between items-center text-[11px]">
          <span class="text-muted-foreground">Position:</span>
          <span class="font-mono font-bold text-foreground">#{{ category.featured_display_order ?? category.display_order ?? index + 1 }}</span>
        </div>
        <div v-if="category.short_description" class="text-[11px] text-muted-foreground line-clamp-2 mt-1">
          {{ category.short_description }}
        </div>
      </div>
    </div>

    <div class="flex items-center justify-between border-t border-border pt-3 mt-2">
      <div class="flex items-center gap-1">
        <button
          type="button"
          @click.stop="$emit('move-up')"
          :disabled="index === 0"
          class="p-1 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed"
          title="Move Up"
          aria-label="Move Up"
        >
          <ArrowUp class="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          @click.stop="$emit('move-down')"
          :disabled="index === total - 1"
          class="p-1 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed"
          title="Move Down"
          aria-label="Move Down"
        >
          <ArrowDown class="w-3.5 h-3.5" />
        </button>
      </div>

      <div class="flex items-center gap-1">
        <FeaturedRowActions
          :can-edit="canEdit"
          :can-unfeature="canUnfeature"
          :is-unfeaturing="isUnfeaturing"
          @view="$emit('view')"
          @edit="$emit('edit')"
          @unfeature="$emit('unfeature')"
        />
      </div>
    </div>
  </div>
</template>
