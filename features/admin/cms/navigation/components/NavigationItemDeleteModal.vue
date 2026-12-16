<!-- File: /features/admin/cms/navigation/components/NavigationItemDeleteModal.vue -->
<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next';
import type { NavigationTreeItem } from '@/components/admin/NavigationTreeNode.vue';
import type { PageSummary } from '@/features/admin/cms/navigation/types';
import { formatPageSlugPath } from '@/features/admin/cms/navigation/composables/useNavigationPageResolver';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

const props = defineProps<{
  isOpen: boolean;
  item: NavigationTreeItem | null;
  pageLookup: Record<number, PageSummary>;
  isDeleting: boolean;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'confirm'): void;
}>();

const formatTarget = (target: NavigationTreeItem): string => {
  if (target.link_type === 'PAGE') {
    if (!target.page) return 'No CMS page assigned';
    const pageInfo = props.pageLookup[target.page];
    if (pageInfo) {
      const slugPath = formatPageSlugPath(pageInfo.slug);
      return slugPath ? `${pageInfo.title} (${slugPath})` : pageInfo.title;
    }
    return `CMS Page #${target.page}`;
  }
  return target.external_url || 'No URL specified';
};
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    title="Delete Navigation Item"
    subtitle="Are you sure you want to remove this navigation item?"
    max-width="max-w-md"
    @close="$emit('close')"
  >
    <div v-if="item" class="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div class="p-6 space-y-4">
        <div class="p-3.5 bg-destructive/10 border border-destructive/20 rounded-xl space-y-1">
          <p class="font-bold text-sm text-foreground">{{ item.label }}</p>
          <p class="text-xs text-muted-foreground font-mono">
            {{ formatTarget(item) }}
          </p>
        </div>

        <p v-if="item.children.length > 0" class="text-xs text-amber-600 dark:text-amber-400 font-medium">
          Note: This item currently has {{ item.children.length }} child {{ item.children.length === 1 ? 'item' : 'items' }}.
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
