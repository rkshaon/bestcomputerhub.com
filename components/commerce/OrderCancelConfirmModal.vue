<!-- File: /components/commerce/OrderCancelConfirmModal.vue -->
<script setup lang="ts">
// Confirmation before a customer cancels their own pending order.
import { AlertTriangle, Loader2 } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';

defineProps<{
  isOpen: boolean;
  orderNumber: string;
  /** True while the cancel request is running; the modal cannot be dismissed meanwhile. */
  isSubmitting: boolean;
}>();

const emit = defineEmits<{
  (e: 'confirm'): void;
  (e: 'close'): void;
}>();
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-md"
    :show-close-button="false"
    :close-on-backdrop="!isSubmitting"
    :close-on-escape="!isSubmitting"
    @close="emit('close')"
  >
    <div class="p-6 space-y-6">
      <div class="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
        <AlertTriangle class="w-6 h-6" />
      </div>
      <div>
        <h3 class="text-lg font-bold text-foreground">Cancel this order?</h3>
        <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
          Order <span class="font-bold text-foreground">{{ orderNumber }}</span> will be cancelled and its items released.
          This cannot be undone.
        </p>
      </div>
      <div class="flex items-center justify-end gap-3 pt-2">
        <UiButton variant="outline" class="rounded-xl h-10 px-5 text-xs font-bold" :disabled="isSubmitting" @click="emit('close')">
          Keep order
        </UiButton>
        <UiButton class="rounded-xl h-10 px-5 text-xs font-bold bg-rose-600 hover:bg-rose-700" :disabled="isSubmitting" @click="emit('confirm')">
          <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin mr-2" />
          Cancel order
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
