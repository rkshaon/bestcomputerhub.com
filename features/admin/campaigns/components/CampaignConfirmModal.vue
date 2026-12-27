<!-- File: /features/admin/campaigns/components/CampaignConfirmModal.vue -->
<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';

/** A plain confirmation for a campaign action (cancel, delete, refresh, clone). */
withDefaults(defineProps<{
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  isBusy?: boolean;
}>(), {
  destructive: false,
  isBusy: false
});

defineEmits<{
  (e: 'close'): void;
  (e: 'confirm'): void;
}>();
</script>

<template>
  <UiAdminModal :is-open="isOpen" max-width="max-w-md" :show-close-button="false" @close="$emit('close')">
    <div class="p-6 space-y-5">
      <div>
        <h3 class="text-lg font-bold text-foreground">{{ title }}</h3>
        <p class="text-sm text-muted-foreground mt-1.5 leading-relaxed">{{ message }}</p>
      </div>
      <div class="flex items-center justify-end gap-3">
        <UiButton variant="outline" class="rounded-xl h-10 px-5 text-xs font-bold" :disabled="isBusy" @click="$emit('close')">
          Keep as is
        </UiButton>
        <UiButton
          :variant="destructive ? 'destructive' : 'primary'"
          class="rounded-xl h-10 px-5 text-xs font-bold gap-2"
          :disabled="isBusy"
          @click="$emit('confirm')"
        >
          <Loader2 v-if="isBusy" class="w-4 h-4 animate-spin" />
          {{ confirmLabel }}
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
