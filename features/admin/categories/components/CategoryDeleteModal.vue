<!-- File: /features/admin/categories/components/CategoryDeleteModal.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Trash2, Loader2 } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import type { Category } from '@/types';

interface Props {
  isOpen: boolean;
  category: Category | null;
  isResolving: boolean;
  isDeleting: boolean;
}

const props = defineProps<Props>();

defineEmits<{
  (e: 'close'): void;
  (e: 'confirm'): void;
}>();

const isWaiting = computed(() => props.isResolving && !props.category);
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
        <h3 class="text-lg font-bold text-foreground">Confirm Category Deletion</h3>
        <p v-if="isWaiting" class="text-xs text-muted-foreground mt-1.5 flex items-center gap-2">
          <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
          <span>Resolving category details...</span>
        </p>
        <p v-else class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
          Are you sure you want to delete Category <span class="font-bold text-foreground">"{{ category?.name }}"</span>? Unlinking from nested classes might occur automatically.
        </p>
      </div>

      <div class="flex items-center justify-end gap-3 pt-2">
        <UiButton
          variant="outline"
          class="rounded-xl h-10 px-5 text-xs font-bold cursor-pointer"
          :disabled="isDeleting || isWaiting"
          @click="$emit('close')"
        >
          Cancel
        </UiButton>

        <UiButton
          class="rounded-xl h-10 px-5 text-xs font-bold bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2 cursor-pointer"
          :disabled="isDeleting || isWaiting || !category"
          @click="$emit('confirm')"
        >
          <Loader2 v-if="isDeleting" class="w-4 h-4 animate-spin" />
          <Trash2 v-else class="w-3.5 h-3.5" />
          <span>Delete Category</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
