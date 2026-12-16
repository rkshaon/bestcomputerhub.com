<!-- File: /features/admin/categories/components/CategoryGridCard.vue -->
<script setup lang="ts">
import { GripVertical, Sparkles } from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import type { Category } from '@/types';

// Drag listeners (dragstart, dragover, drop, ...) are passed by the page and
// fall through to the root element.
defineProps<{
  category: Category;
  selected: boolean;
  isDragged: boolean;
  isDragOver: boolean;
  parentName: string;
}>();

const emit = defineEmits<{
  (e: 'toggle-select', id: string | number): void;
}>();
</script>

<template>
  <div
    draggable="true"
    :class="[
      'bg-card text-card-foreground border rounded-2xl p-6 shadow-sm hover:border-primary/40 hover:shadow-md transition-all duration-300 flex flex-col justify-between group cursor-grab active:cursor-grabbing',
      isDragged ? 'opacity-40 scale-[0.98]' : '',
      isDragOver ? 'border-primary/60 border-dashed bg-primary/5' : 'border-border'
    ]"
  >
    <div class="space-y-4">
      <!-- Icon & Menu Status & Checkbox -->
      <div class="flex items-start justify-between gap-4">
        <div class="flex items-center gap-3">
          <GripVertical class="w-4 h-4 text-muted-foreground/30 group-hover:text-muted-foreground/80 cursor-grab active:cursor-grabbing shrink-0" />
          <input
            type="checkbox"
            :checked="selected"
            @change="emit('toggle-select', category.id)"
            class="w-4 h-4 rounded border-border text-primary focus:ring-primary/20 cursor-pointer accent-primary shrink-0"
            :aria-label="`Select ${category.name}`"
          />
          <div class="w-12 h-12 bg-background border border-border rounded-xl flex items-center justify-center text-xl shadow-sm shrink-0 group-hover:scale-105 transition-transform duration-300 overflow-hidden">
            <span>{{ category.icon || '📁' }}</span>
          </div>
        </div>

        <div v-if="category.is_featured === true" class="flex items-center gap-1.5 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20 text-amber-600 dark:text-amber-400">
          <Sparkles class="w-3 h-3 fill-amber-500 text-amber-500" />
          <span class="text-[10px] uppercase font-bold tracking-widest">
            Featured
          </span>
        </div>

        <div class="flex items-center gap-2 bg-muted/50 px-3 py-1 rounded-full border border-border/60">
          <span :class="cn(
            'w-2 h-2 rounded-full ring-4',
            category.show_in_menu === true
              ? 'bg-emerald-500 ring-emerald-500/10'
              : 'bg-muted-foreground/30 ring-muted-foreground/10'
          )"></span>
          <span class="text-[10px] uppercase font-bold tracking-widest" :class="category.show_in_menu === true ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'">
            {{ category.show_in_menu === true ? 'In Menu' : 'Hidden' }}
          </span>
        </div>
      </div>

      <!-- Name and Slug -->
      <div>
        <h3 class="text-base font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
          {{ decodeHtmlEntities(category.name) }}
        </h3>
        <div class="mt-1 flex items-center gap-2 flex-wrap">
          <span class="font-mono text-[10px] text-muted-foreground bg-muted/50 px-2 py-0.5 rounded border border-border/60 uppercase tracking-wider font-semibold">
            /{{ category.slug }}
          </span>
          <span v-if="category.parentCategoryId" class="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
            <span class="w-1 h-1 rounded-full bg-muted-foreground/60"></span>
            {{ decodeHtmlEntities(parentName) }}
          </span>
        </div>
      </div>

      <!-- Description -->
      <p class="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
        {{ category.description || 'No database memo recorded for this classification node.' }}
      </p>

      <!-- Order & Hierarchy Metadata -->
      <div class="pt-3 border-t border-border/60 flex items-center justify-between text-xs">
        <div class="flex items-center gap-1.5 text-muted-foreground">
          <span class="text-[11px] font-bold text-foreground font-mono">
            Order: #{{ category.order !== undefined ? category.order : 0 }}
          </span>
        </div>
        <span v-if="category.subCategories?.length" class="text-[11px] font-semibold text-muted-foreground">
          {{ category.subCategories.length }} sub-nodes
        </span>
        <span v-else class="text-[11px] text-muted-foreground">
          {{ category.parentCategoryId ? 'Sub-category' : 'Main category' }}
        </span>
      </div>
    </div>

    <!-- Card Actions Footer -->
    <div class="mt-5 pt-3 border-t border-border/60 flex items-center justify-between">
      <span class="text-[10px] font-mono font-semibold text-muted-foreground truncate max-w-[120px]">
        {{ category.id }}
      </span>

      <slot name="actions" />
    </div>
  </div>
</template>
