<!-- File: /features/admin/price-watch/components/PriceWatchDeleteModal.vue -->
<script setup lang="ts">
import { Trash2, Loader2 } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';

/**
 * Shared delete confirmation for price-watch records (issue #542).
 * The collected price history is kept either way.
 */
defineProps<{
  isOpen: boolean;
  heading: string;
  label: string;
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
        <h3 class="text-lg font-bold text-foreground">{{ heading }}</h3>
        <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
          <span class="font-bold text-foreground">{{ label }}</span>
          will no longer be tracked. The collected price history is kept.
        </p>
      </div>

      <div class="flex items-center justify-end gap-3 pt-2">
        <UiButton
          variant="outline"
          class="rounded-xl h-10 px-5 text-xs font-bold"
          :disabled="isDeleting"
          @click="$emit('close')"
        >
          Cancel
        </UiButton>
        <UiButton
          class="rounded-xl h-10 px-5 text-xs font-bold bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2"
          :disabled="isDeleting"
          @click="$emit('confirm')"
        >
          <Loader2 v-if="isDeleting" class="w-4 h-4 animate-spin" />
          <Trash2 v-else class="w-4 h-4" />
          <span>Remove</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
