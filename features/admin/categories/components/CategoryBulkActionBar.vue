<!-- File: /features/admin/categories/components/CategoryBulkActionBar.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Loader2, Menu, Trash2, X } from 'lucide-vue-next';

const props = withDefaults(defineProps<{
  selectedCount: number;
  isUpdating: boolean;
  variant?: 'card' | 'bar';
  canDelete?: boolean;
}>(), {
  variant: 'card',
  canDelete: false
});

const emit = defineEmits<{
  (e: 'bulk-menu-update', showInMenu: boolean): void;
  (e: 'bulk-delete'): void;
  (e: 'clear'): void;
}>();

const rootClass = computed(() => props.variant === 'card'
  ? 'bg-card text-card-foreground border border-border rounded-2xl p-3 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs'
  : 'px-4 py-2.5 bg-primary/5 border-b border-border flex flex-wrap items-center justify-between gap-3 text-xs');
</script>

<template>
  <div :class="rootClass">
    <div class="flex items-center gap-2 font-medium text-foreground">
      <span class="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-bold bg-primary text-primary-foreground">
        {{ selectedCount }}
      </span>
      <span>{{ selectedCount === 1 ? 'category' : 'categories' }} selected</span>
    </div>
    <div class="flex items-center gap-2">
      <UiButton
        size="sm"
        variant="outline"
        class="h-8 px-3 text-xs gap-1.5 font-bold border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
        :disabled="isUpdating"
        @click="emit('bulk-menu-update', true)"
      >
        <Loader2 v-if="isUpdating" class="w-3.5 h-3.5 animate-spin" />
        <Menu v-else class="w-3.5 h-3.5" />
        <span>Mark as Menu</span>
      </UiButton>

      <UiButton
        size="sm"
        variant="outline"
        class="h-8 px-3 text-xs gap-1.5 font-bold border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
        :disabled="isUpdating"
        @click="emit('bulk-menu-update', false)"
      >
        <Loader2 v-if="isUpdating" class="w-3.5 h-3.5 animate-spin" />
        <Menu v-else class="w-3.5 h-3.5" />
        <span>Remove from Menu</span>
      </UiButton>

      <UiButton
        v-if="canDelete"
        size="sm"
        variant="outline"
        class="h-8 px-3 text-xs gap-1.5 font-bold border-destructive/30 text-destructive hover:bg-destructive/10 cursor-pointer"
        :disabled="isUpdating"
        @click="emit('bulk-delete')"
      >
        <Trash2 class="w-3.5 h-3.5" />
        <span>Delete</span>
      </UiButton>

      <button
        type="button"
        @click="emit('clear')"
        class="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors cursor-pointer"
        title="Clear Selection"
        aria-label="Clear selection"
      >
        <X class="w-4 h-4" />
      </button>
    </div>
  </div>
</template>
