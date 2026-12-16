<!-- File: /features/admin/cms/pages/components/CmsPagesTable.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { FileCode, Edit2, Trash2, Eye, Globe, Archive, RotateCcw, Send, EyeOff } from 'lucide-vue-next';
import type { CmsPage } from '@/types/cms';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';
import { formatPageSlugPath, getPageStatusKey, getPageStatusLabel } from '../helpers';

defineProps<{
  pages: CmsPage[];
  loading: boolean;
  canEdit: boolean;
  canDelete: boolean;
  totalCount: number;
  totalPages: number;
  itemsPerPage: number;
}>();

defineEmits<{
  (e: 'view', id: CmsPage['id']): void;
  (e: 'edit', id: CmsPage['id']): void;
  (e: 'compose', page: CmsPage): void;
  (e: 'publish', page: CmsPage): void;
  (e: 'unpublish', page: CmsPage): void;
  (e: 'archive', page: CmsPage): void;
  (e: 'restore', page: CmsPage): void;
  (e: 'delete', id: CmsPage['id']): void;
}>();

const currentPage = defineModel<number>('currentPage', { required: true });

const tableColumns = computed<UiTableColumn<CmsPage>[]>(() => [
  { key: 'title', label: 'Page Title & Slug', width: '320px' },
  { key: 'template', label: 'Template', width: '150px' },
  { key: 'status', label: 'Status', width: '120px', align: 'center' },
  { key: 'updated_at', label: 'Last Updated', width: '180px' },
  { key: 'actions', label: 'Actions', width: '150px', align: 'right' }
]);
</script>

<template>
  <div class="bg-card border border-border rounded-xl shadow-xs overflow-hidden">
    <UiTable
      :columns="tableColumns"
      :data="pages"
      :loading="loading"
      key-field="id"
      empty-text="No CMS pages found"
      empty-description="Create your first CMS page to begin publishing dynamic layouts."
    >
      <template #cell-title="{ item }">
        <div class="space-y-1 py-1">
          <p class="font-bold text-xs text-foreground">{{ item.title }}</p>
          <div class="flex items-center gap-2">
            <span class="font-mono text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{{ formatPageSlugPath(item.slug) || '—' }}</span>
            <NuxtLink
              v-if="getPageStatusKey(item) === 'published' && formatPageSlugPath(item.slug)"
              :to="formatPageSlugPath(item.slug)"
              target="_blank"
              class="inline-flex items-center gap-1 text-[10px] font-medium text-primary hover:underline"
            >
              <Globe class="w-2.5 h-2.5" />
              <span>Preview</span>
            </NuxtLink>
          </div>
        </div>
      </template>

      <template #cell-template="{ item }">
        <span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-muted text-foreground border border-border">
          {{ item.template_key || 'blank' }}
        </span>
      </template>

      <template #cell-status="{ item }">
        <div class="flex items-center justify-center">
          <span :class="['inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border', getPageStatusKey(item) === 'published' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/50' : getPageStatusKey(item) === 'archived' ? 'bg-muted text-muted-foreground border-border' : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/50']">
            <span :class="['w-1.5 h-1.5 rounded-full', getPageStatusKey(item) === 'published' ? 'bg-emerald-500' : getPageStatusKey(item) === 'archived' ? 'bg-muted-foreground' : 'bg-amber-500']"></span>
            {{ getPageStatusLabel(item) }}
          </span>
        </div>
      </template>

      <template #cell-updated_at="{ item }">
        <span class="text-xs text-muted-foreground font-mono">
          {{ item.updated_at ? new Date(item.updated_at).toLocaleString() : '—' }}
        </span>
      </template>

      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end gap-1">
          <UiButton
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
            title="View Page Details"
            @click="$emit('view', item.id)"
          >
            <Eye class="w-3.5 h-3.5" />
          </UiButton>
          <UiButton
            v-if="canEdit"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
            title="Edit Page"
            @click="$emit('edit', item.id)"
          >
            <Edit2 class="w-3.5 h-3.5" />
          </UiButton>
          <UiButton
            v-if="canEdit"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 text-primary hover:text-primary hover:bg-primary/10 rounded-lg"
            title="Manage Page Composition & Sections"
            @click="$emit('compose', item)"
          >
            <FileCode class="w-3.5 h-3.5" />
          </UiButton>
          <UiButton
            v-if="canEdit && !item.archived_at && !item.live"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10 rounded-lg"
            title="Publish Page"
            @click="$emit('publish', item)"
          >
            <Send class="w-3.5 h-3.5" />
          </UiButton>
          <UiButton
            v-if="canEdit && !item.archived_at && item.live"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
            title="Unpublish Page"
            @click="$emit('unpublish', item)"
          >
            <EyeOff class="w-3.5 h-3.5" />
          </UiButton>
          <UiButton
            v-if="canEdit && !item.archived_at"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 text-amber-600 hover:text-amber-700 hover:bg-amber-500/10 rounded-lg"
            title="Archive Page"
            @click="$emit('archive', item)"
          >
            <Archive class="w-3.5 h-3.5" />
          </UiButton>
          <UiButton
            v-if="canEdit && item.archived_at"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10 rounded-lg"
            title="Restore Page"
            @click="$emit('restore', item)"
          >
            <RotateCcw class="w-3.5 h-3.5" />
          </UiButton>
          <UiButton
            v-if="canDelete"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 text-destructive/80 hover:text-destructive hover:bg-destructive/10 rounded-lg"
            title="Delete Page"
            @click="$emit('delete', item.id)"
          >
            <Trash2 class="w-3.5 h-3.5" />
          </UiButton>
        </div>
      </template>
    </UiTable>

    <div v-if="totalCount > 0" class="border-t border-border px-3.5 py-2 bg-card">
      <UiPagination
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-count="totalCount"
        :items-per-page="itemsPerPage"
        item-label="pages"
      />
    </div>
  </div>
</template>
