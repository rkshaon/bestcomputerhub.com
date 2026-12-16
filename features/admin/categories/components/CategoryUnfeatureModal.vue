<!-- File: /features/admin/categories/components/CategoryUnfeatureModal.vue -->
<script setup lang="ts">
import { Sparkles, Loader2 } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import { decodeHtmlEntities } from '@/utils';
import type { Category } from '@/types';

interface Props {
  isOpen: boolean;
  category: Pick<Category, 'name'> | null;
  isProcessing: boolean;
}

defineProps<Props>();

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
      <div class="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
        <Sparkles class="w-6 h-6" />
      </div>

      <div>
        <h3 class="text-lg font-bold text-foreground">Remove Category from Featured</h3>
        <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
          Are you sure you want to unfeature Category <span class="font-bold text-foreground">"{{ decodeHtmlEntities(category?.name || '') }}"</span>? It will no longer appear in featured category sections on the storefront.
        </p>
        <p class="text-[11px] text-muted-foreground/80 mt-2 italic">
          Note: The category's featured icon asset will be retained and not deleted.
        </p>
      </div>

      <div class="flex items-center justify-end gap-3 pt-2">
        <UiButton
          variant="outline"
          class="rounded-xl h-10 px-5 text-xs font-bold cursor-pointer"
          :disabled="isProcessing"
          @click="$emit('close')"
        >
          Cancel
        </UiButton>

        <UiButton
          class="rounded-xl h-10 px-5 text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 gap-2 cursor-pointer"
          :disabled="isProcessing"
          @click="$emit('confirm')"
        >
          <Loader2 v-if="isProcessing" class="w-4 h-4 animate-spin" />
          <Sparkles v-else class="w-3.5 h-3.5" />
          <span>Unfeature Category</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
