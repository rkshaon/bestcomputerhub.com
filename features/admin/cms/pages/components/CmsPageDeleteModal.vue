<!-- File: /features/admin/cms/pages/components/CmsPageDeleteModal.vue -->
<script setup lang="ts">
import { FileText, RefreshCw } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import type { CmsPageDetail } from '@/types/cms';
import { formatPageSlugPath } from '../helpers';

defineProps<{
  isOpen: boolean;
  page: CmsPageDetail | null | undefined;
  isDeleting: boolean;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'confirm'): void;
}>();
</script>

<template>
  <!-- Delete Confirmation Modal -->
  <UiAdminModal
    :is-open="isOpen"
    title="Delete CMS Page"
    subtitle="Are you sure you want to permanently delete this CMS page?"
    @close="$emit('close')"
  >
    <div v-if="page" class="space-y-4 p-6">
      <div class="p-3.5 bg-destructive/10 border border-destructive/20 rounded-xl flex items-center gap-3">
        <FileText class="w-6 h-6 text-destructive shrink-0" />
        <div>
          <p class="font-bold text-sm text-foreground">{{ page.title }}</p>
          <p class="text-xs text-muted-foreground font-mono">{{ formatPageSlugPath(page.slug) || '—' }}</p>
        </div>
      </div>
      <div class="flex items-center justify-end gap-2 pt-2 border-t border-border">
        <UiButton variant="outline" class="h-9 px-4 text-xs font-semibold rounded-xl" @click="$emit('close')" :disabled="isDeleting">Cancel</UiButton>
        <UiButton variant="destructive" class="h-9 px-4 text-xs font-semibold rounded-xl" @click="$emit('confirm')" :disabled="isDeleting">
          <RefreshCw v-if="isDeleting" class="w-3.5 h-3.5 animate-spin mr-1" />
          <span>Confirm Delete</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
