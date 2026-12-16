<!-- File: /features/admin/products/components/ProductRowActions.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Edit2, Trash2, Eye, ExternalLink } from 'lucide-vue-next';

const props = defineProps<{
  variant: 'card' | 'row';
  storefrontUrl: string;
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
}>();

defineEmits<{
  (e: 'view'): void;
  (e: 'edit'): void;
  (e: 'delete'): void;
}>();

const isCard = computed(() => props.variant === 'card');
</script>

<template>
  <div :class="isCard ? 'flex items-center gap-1' : 'flex items-center justify-end gap-1'">
    <NuxtLink
      :to="storefrontUrl"
      target="_blank"
      rel="noopener noreferrer"
      class="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center"
      title="View on Storefront"
      aria-label="View on Storefront"
    >
      <ExternalLink class="w-4 h-4" />
    </NuxtLink>
    <button
      v-if="canView"
      type="button"
      @click="$emit('view')"
      class="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center"
      title="View Product Details"
      aria-label="View product details"
    >
      <Eye class="w-4 h-4" />
    </button>
    <button
      v-if="canEdit"
      type="button"
      @click="$emit('edit')"
      class="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors cursor-pointer"
      :title="isCard ? 'Edit Product' : 'Edit product'"
      aria-label="Edit product"
    >
      <Edit2 class="w-4 h-4" />
    </button>
    <button
      v-if="canDelete"
      type="button"
      @click="$emit('delete')"
      class="p-2 text-muted-foreground hover:text-destructive hover:bg-muted rounded-lg transition-colors cursor-pointer"
      :title="isCard ? 'Delete Product' : 'Delete product'"
      aria-label="Delete product"
    >
      <Trash2 class="w-4 h-4" />
    </button>
  </div>
</template>
