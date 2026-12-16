<!-- File: /features/admin/cms/navigation/components/NavigationItemsWorkspace.vue -->
<script setup lang="ts">
import {
  Menu,
  Plus,
  RefreshCw,
  AlertCircle,
  Loader2,
  FolderOpen,
  X,
  ChevronsUpDown,
  ChevronsDownUp
} from 'lucide-vue-next';
import type { CmsNavigationMenu } from '@/types/cms';
import type { NavigationTreeItem } from '@/components/admin/NavigationTreeNode.vue';
import type { PageSummary } from '@/features/admin/cms/navigation/types';
import NavigationTreeNode from '@/components/admin/NavigationTreeNode.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiButton from '@/components/ui/Button.vue';

defineProps<{
  selectedMenuId: number | null;
  selectedMenuDetail: CmsNavigationMenu | null;
  itemCount: number;
  allParentItemIds: number[];
  expandedItemIds: number[];
  isLoadingItems: boolean;
  itemsError: string | null;
  isReordering: boolean;
  hasActiveItemSearch: boolean;
  visibleNavigationTree: NavigationTreeItem[];
  pageLookup: Record<number, PageSummary>;
  togglingVisibilityId: number | null;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}>();

defineEmits<{
  (e: 'expand-all'): void;
  (e: 'collapse-all'): void;
  (e: 'reload'): void;
  (e: 'retry'): void;
  (e: 'add-item', parentId: number | null): void;
  (e: 'close'): void;
  (e: 'toggle-expand', id: number): void;
  (e: 'edit', item: NavigationTreeItem): void;
  (e: 'delete', item: NavigationTreeItem): void;
  (e: 'toggle-visibility', item: NavigationTreeItem): void;
  (e: 'move-sibling', payload: { item: NavigationTreeItem; direction: 'up' | 'down' }): void;
  (e: 'reorder-drop', payload: { source: NavigationTreeItem; target: NavigationTreeItem }): void;
}>();

const itemSearchQuery = defineModel<string>('itemSearch', { required: true });
</script>

<template>
  <div class="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
    <!-- Workspace Header -->
    <div class="px-4 sm:px-5 py-4 border-b border-border bg-muted/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div class="space-y-1 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <Menu class="w-4 h-4 text-primary shrink-0" />
          <h2 class="text-[20px] font-display font-extrabold text-foreground truncate">
            {{ selectedMenuDetail?.name || `Menu #${selectedMenuId}` }}
          </h2>
          <span
            v-if="selectedMenuDetail?.key"
            class="font-mono text-[11px] bg-muted px-2 py-0.5 rounded border border-border text-muted-foreground"
          >
            {{ selectedMenuDetail.key }}
          </span>
          <span
            v-if="selectedMenuDetail"
            :class="[
              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border',
              selectedMenuDetail.is_active
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-muted text-muted-foreground border-border'
            ]"
          >
            {{ selectedMenuDetail.is_active ? 'Active' : 'Inactive' }}
          </span>
        </div>
        <p class="text-xs text-muted-foreground">
          Manage hierarchical links, visibility, and sibling display order ({{ itemCount }} {{ itemCount === 1 ? 'item' : 'items' }}).
        </p>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <UiButton
          v-if="allParentItemIds.length > 0"
          type="button"
          variant="outline"
          size="sm"
          class="h-8 px-2.5 text-xs font-semibold rounded-lg gap-1"
          @click="expandedItemIds.length === allParentItemIds.length ? $emit('collapse-all') : $emit('expand-all')"
        >
          <ChevronsDownUp v-if="expandedItemIds.length === allParentItemIds.length" class="w-3.5 h-3.5" />
          <ChevronsUpDown v-else class="w-3.5 h-3.5" />
          <span>{{ expandedItemIds.length === allParentItemIds.length ? 'Collapse All' : 'Expand All' }}</span>
        </UiButton>

        <UiButton
          type="button"
          variant="outline"
          size="sm"
          class="h-8 px-2.5 text-xs font-semibold rounded-lg gap-1"
          :disabled="isLoadingItems"
          @click="$emit('reload')"
        >
          <RefreshCw :class="['w-3.5 h-3.5', isLoadingItems && 'animate-spin']" />
          <span>Reload</span>
        </UiButton>

        <UiButton
          v-if="canCreate"
          type="button"
          size="sm"
          class="h-8 px-3 text-xs font-bold rounded-lg gap-1 bg-primary text-primary-foreground shadow-xs"
          :disabled="isLoadingItems || !selectedMenuDetail"
          @click="$emit('add-item', null)"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Add Root Item</span>
        </UiButton>

        <button
          type="button"
          @click="$emit('close')"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title="Close items panel"
          aria-label="Close items panel"
        >
          <X class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Item Search & Reorder Guard Notice -->
    <div class="px-4 sm:px-5 py-3 border-b border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <UiSearchInput
        v-model="itemSearchQuery"
        placeholder="Filter navigation items by label, page, or URL..."
        class="w-full sm:w-80"
      />

      <div class="flex items-center gap-2 text-[11px] text-muted-foreground">
        <Loader2 v-if="isReordering" class="w-3.5 h-3.5 animate-spin text-primary" />
        <span v-if="isReordering" class="font-semibold text-primary">Saving sibling order...</span>
        <span v-else-if="hasActiveItemSearch" class="text-amber-600 dark:text-amber-400 font-medium">
          Reordering is disabled while filtering. Clear search to reorder siblings.
        </span>
        <span v-else-if="canEdit">
          Drag siblings or use arrows to reorder within the same parent level.
        </span>
      </div>
    </div>

    <!-- Workspace Body -->
    <div class="p-4 sm:p-5">
      <!-- Loading State -->
      <div v-if="isLoadingItems" class="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
        <Loader2 class="w-7 h-7 animate-spin text-primary" />
        <p class="text-xs font-medium">Loading navigation items...</p>
      </div>

      <!-- Error State -->
      <div v-else-if="itemsError" class="p-4 bg-destructive/10 border border-destructive/20 rounded-xl flex items-center justify-between gap-4 text-destructive">
        <div class="flex items-center gap-2.5">
          <AlertCircle class="w-5 h-5 shrink-0" />
          <span class="text-xs font-medium">{{ itemsError }}</span>
        </div>
        <UiButton
          variant="outline"
          size="sm"
          class="h-8 text-xs border-destructive/30 shrink-0"
          @click="$emit('retry')"
        >
          Retry
        </UiButton>
      </div>

      <!-- Empty Items State -->
      <div v-else-if="itemCount === 0" class="py-12 px-4 text-center bg-muted/20 border border-dashed border-border rounded-2xl">
        <FolderOpen class="w-10 h-10 text-muted-foreground/50 mx-auto mb-2" />
        <h3 class="text-[18px] font-bold text-foreground">No navigation items yet</h3>
        <p class="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
          Add top-level navigation links to CMS pages or external URLs, then nest child items underneath.
        </p>
        <UiButton
          v-if="canCreate"
          type="button"
          class="mt-4 h-9 px-4 text-xs font-bold rounded-xl bg-primary text-primary-foreground gap-1.5"
          @click="$emit('add-item', null)"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Add First Item</span>
        </UiButton>
      </div>

      <!-- Filtered Empty State -->
      <div v-else-if="visibleNavigationTree.length === 0" class="py-10 px-4 text-center bg-muted/20 border border-dashed border-border rounded-2xl">
        <p class="text-sm font-bold text-foreground">No matching navigation items</p>
        <p class="text-xs text-muted-foreground mt-1">Try adjusting or clearing your item filter query.</p>
        <UiButton
          type="button"
          variant="outline"
          size="sm"
          class="mt-3 h-8 px-3 text-xs rounded-lg"
          @click="itemSearchQuery = ''"
        >
          Clear Filter
        </UiButton>
      </div>

      <!-- Hierarchical Tree -->
      <div v-else class="space-y-1">
        <NavigationTreeNode
          v-for="(rootNode, idx) in visibleNavigationTree"
          :key="rootNode.id"
          :node="rootNode"
          :depth="0"
          :sibling-index="idx"
          :sibling-count="visibleNavigationTree.length"
          :expanded-ids="expandedItemIds"
          :page-lookup="pageLookup"
          :can-create="canCreate"
          :can-edit="canEdit"
          :can-delete="canDelete"
          :is-reordering="isReordering"
          :has-active-search="hasActiveItemSearch"
          :toggling-visibility-id="togglingVisibilityId"
          @toggle-expand="$emit('toggle-expand', $event)"
          @add-child="(item) => $emit('add-item', item.id)"
          @edit="$emit('edit', $event)"
          @delete="$emit('delete', $event)"
          @toggle-visibility="$emit('toggle-visibility', $event)"
          @move-sibling="$emit('move-sibling', $event)"
          @reorder-drop="$emit('reorder-drop', $event)"
        />
      </div>
    </div>
  </div>
</template>
