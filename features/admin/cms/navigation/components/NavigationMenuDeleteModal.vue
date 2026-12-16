<!-- File: /features/admin/cms/navigation/components/NavigationMenuDeleteModal.vue -->
<script setup lang="ts">
import { Menu, Loader2 } from 'lucide-vue-next';
import type { CmsNavigationMenu } from '@/types/cms';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

defineProps<{
  isOpen: boolean;
  menu: CmsNavigationMenu | null;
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
    title="Delete Navigation Menu"
    subtitle="Confirm soft deletion of this navigation menu."
    max-width="max-w-md"
    @close="$emit('close')"
  >
    <div v-if="menu" class="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div class="p-6 space-y-4">
        <div class="p-3.5 bg-destructive/10 border border-destructive/20 rounded-xl flex items-center gap-3">
          <Menu class="w-6 h-6 text-destructive shrink-0" />
          <div class="min-w-0">
            <p class="font-bold text-sm text-foreground truncate">{{ menu.name }}</p>
            <p class="text-xs text-muted-foreground font-mono truncate">{{ menu.key }}</p>
          </div>
        </div>
        <p class="text-xs text-muted-foreground leading-relaxed">
          Deleting this menu marks it inactive and removes it from management and public navigation listings. There is no restore action in the admin panel.
        </p>
      </div>

      <div class="flex items-center justify-end gap-2 px-6 py-4 border-t border-border bg-card shrink-0">
        <UiButton
          type="button"
          variant="outline"
          class="h-9 px-4 text-xs font-semibold rounded-xl"
          @click="$emit('close')"
          :disabled="isDeleting"
        >
          Cancel
        </UiButton>
        <UiButton
          type="button"
          variant="destructive"
          class="h-9 px-4 text-xs font-semibold rounded-xl"
          @click="$emit('confirm')"
          :disabled="isDeleting"
        >
          <Loader2 v-if="isDeleting" class="w-3.5 h-3.5 animate-spin mr-1.5" />
          <span>Confirm Delete</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
