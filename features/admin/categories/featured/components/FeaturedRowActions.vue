<!-- File: /features/admin/categories/featured/components/FeaturedRowActions.vue -->
<script setup lang="ts">
import { Eye, Edit2, Loader2, Sparkles } from 'lucide-vue-next';

defineProps<{
  canEdit: boolean;
  canUnfeature: boolean;
  isUnfeaturing: boolean;
}>();

defineEmits<{
  (e: 'view'): void;
  (e: 'edit'): void;
  (e: 'unfeature'): void;
}>();
</script>

<template>
  <button
    type="button"
    @click="$emit('view')"
    class="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-all cursor-pointer"
    title="View Category Details"
    aria-label="View Category Details"
  >
    <Eye class="w-4 h-4" />
  </button>

  <button
    v-if="canEdit"
    type="button"
    @click="$emit('edit')"
    class="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-all cursor-pointer"
    title="Edit Category"
    aria-label="Edit Category"
  >
    <Edit2 class="w-4 h-4" />
  </button>

  <button
    v-if="canUnfeature"
    type="button"
    @click="$emit('unfeature')"
    :disabled="isUnfeaturing"
    class="p-1.5 text-amber-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 rounded-lg transition-all cursor-pointer disabled:opacity-40"
    title="Remove from Featured Categories"
    aria-label="Remove from Featured Categories"
  >
    <Loader2 v-if="isUnfeaturing" class="w-4 h-4 animate-spin text-primary" />
    <Sparkles v-else class="w-4 h-4 fill-amber-500 text-amber-500" />
  </button>
</template>
