<!-- File: /features/admin/brands/components/BrandDeleteModal.vue -->
<script setup lang="ts">
import { Trash2 } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import type { Brand } from '@/types';

defineProps<{
  isOpen: boolean;
  brand: Brand | null;
  isSubmitPending: boolean;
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
      <div class="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 flex items-center justify-center">
        <Trash2 class="w-6 h-6" />
      </div>

      <div>
        <h3 class="text-lg font-bold text-foreground">Confirm Brand Deletion</h3>
        <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
          Are you sure you want to delete the brand <span class="font-bold text-foreground">"{{ brand?.name }}"</span>? All mapped products will remain, but their brand link will be removed.
        </p>
      </div>

      <div class="flex items-center justify-end gap-3 pt-2">
        <button 
          type="button"
          class="px-5 py-3 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold transition-all cursor-pointer"
          @click="$emit('close')"
          :disabled="isSubmitPending"
        >
          Cancel
        </button>

        <button 
          type="button"
          class="px-6 py-3 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 hover:bg-rose-600/90 gap-2 transition-all cursor-pointer flex items-center"
          @click="$emit('confirm')"
          :disabled="isSubmitPending"
        >
          <span v-if="isSubmitPending" class="animate-spin border-2 border-white/35 border-t-white rounded-full w-4 h-4 mr-1"></span>
          <span>Delete Brand</span>
        </button>
      </div>
    </div>
  </UiAdminModal>
</template>
