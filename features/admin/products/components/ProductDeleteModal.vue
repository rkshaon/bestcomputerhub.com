<!-- File: /features/admin/products/components/ProductDeleteModal.vue -->
<script setup lang="ts">
import { Trash2, Loader2 } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import type { Product } from '@/types';

defineProps<{
  isOpen: boolean;
  product: Product | null;
  isResolving: boolean;
  isDeleting: boolean;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'confirm'): void;
}>();
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-md"
    :show-close-button="false"
    @close="$emit('close')"
  >
    <div class="p-6 space-y-6">
      <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
        <Trash2 class="w-6 h-6" />
      </div>

      <div>
        <h3 class="text-lg font-bold text-foreground">Confirm Product Deletion</h3>
        <p v-if="isResolving" class="text-xs text-muted-foreground mt-1.5 flex items-center gap-2">
          <Loader2 class="w-3.5 h-3.5 animate-spin" />
          <span>Resolving product details...</span>
        </p>
        <p v-else class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
          Are you sure you want to delete the product <span class="font-bold text-foreground">"{{ product?.name }}"</span>? This product record will be permanently removed from the catalog.
        </p>
      </div>

      <div class="flex items-center justify-end gap-3 pt-2">
        <UiButton
          variant="outline"
          class="rounded-xl h-10 px-5 text-xs font-bold"
          @click="$emit('close')"
          :disabled="isDeleting || isResolving"
        >
          Cancel
        </UiButton>

        <UiButton
          class="rounded-xl h-10 px-5 text-xs font-bold bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2"
          @click="$emit('confirm')"
          :disabled="isDeleting || isResolving || !product"
        >
          <Loader2 v-if="isDeleting" class="w-4 h-4 animate-spin" />
          <Trash2 v-else class="w-3.5 h-3.5" />
          <span>Delete Product</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
