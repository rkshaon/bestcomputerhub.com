<!-- File: /features/admin/smart-builder/components/StepCategoryTable.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { FolderTree, Plus, Eye, Pencil, Trash2, Loader2, GripVertical, ArrowUp, ArrowDown } from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import type { BuilderStepCategory } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';

interface Props {
  mappings: BuilderStepCategory[];
  isLoading: boolean;
  totalPages: number;
  totalCount: number;
  itemsPerPage: number;
  selectedStepId: number | null;
  hasUnsavedOrderChanges: boolean;
  isSavingOrder: boolean;
  togglingActiveMappingId: number | null;
  canReorderMappings: boolean;
  canViewMappings: boolean;
  canEditMapping: boolean;
  canDeleteMapping: boolean;
  canLaunchCreate: boolean;
  getStepDisplayLabel: (stepId: number | null | undefined) => string;
  rowAttrs: (item: BuilderStepCategory) => Record<string, unknown>;
  rowClass: (item: BuilderStepCategory) => string;
}

const props = defineProps<Props>();

defineEmits<{
  (e: 'view', id: number): void;
  (e: 'edit', id: number): void;
  (e: 'delete', id: number): void;
  (e: 'create'): void;
  (e: 'move-up', index: number): void;
  (e: 'move-down', index: number): void;
  (e: 'select-step', stepId: number): void;
  (e: 'toggle-active', mapping: BuilderStepCategory): void;
}>();

const currentPage = defineModel<number>('currentPage', { required: true });

const tableColumns = computed<UiTableColumn<BuilderStepCategory>[]>(() => {
  const cols: UiTableColumn<BuilderStepCategory>[] = [];

  if (props.canReorderMappings) {
    cols.push({
      key: 'reorder',
      label: 'Order',
      width: '84px',
      align: 'center',
      headerClass: 'px-3 py-3 text-center',
      cellClass: 'px-3 py-2.5 text-center'
    });
  }

  cols.push(
    {
      key: 'display_order',
      label: 'Pos',
      width: '68px',
      align: 'center',
      headerClass: 'px-3 py-3 text-center',
      cellClass: 'px-3 py-2.5 text-center'
    },
    { key: 'category', label: 'Product Category', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'builder_step', label: 'Builder Step', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'include_descendants', label: 'Descendants', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'is_active', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' }
  );

  if (props.canViewMappings || props.canEditMapping || props.canDeleteMapping) {
    cols.push({
      key: 'actions',
      label: 'Actions',
      align: 'right',
      headerClass: 'px-4 py-3 text-right',
      cellClass: 'px-4 py-2.5 text-right'
    });
  }

  return cols;
});
</script>

<template>
  <UiTable
    :columns="tableColumns"
    :data="mappings"
    :loading="isLoading"
    key-field="id"
    :row-attrs="rowAttrs"
    :row-class="rowClass"
  >
    <!-- Reorder Controls Column (only shown when safe sibling reordering is active) -->
    <template #cell-reorder="{ item, index }">
      <div class="flex items-center justify-center gap-1">
        <span
          class="p-1 rounded text-muted-foreground cursor-grab active:cursor-grabbing"
          title="Drag row to reorder category mapping"
        >
          <GripVertical class="w-4 h-4" />
        </span>
        <div class="flex flex-col gap-0.5">
          <button
            type="button"
            class="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
            :disabled="index === 0 || isSavingOrder"
            :title="`Move ${decodeHtmlEntities(item.category?.name || 'category')} up`"
            :aria-label="`Move ${decodeHtmlEntities(item.category?.name || 'category')} up`"
            @click.stop="$emit('move-up', index)"
          >
            <ArrowUp class="w-3 h-3" />
          </button>
          <button
            type="button"
            class="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
            :disabled="index === mappings.length - 1 || isSavingOrder"
            :title="`Move ${decodeHtmlEntities(item.category?.name || 'category')} down`"
            :aria-label="`Move ${decodeHtmlEntities(item.category?.name || 'category')} down`"
            @click.stop="$emit('move-down', index)"
          >
            <ArrowDown class="w-3 h-3" />
          </button>
        </div>
      </div>
    </template>

    <!-- Display Order Column -->
    <template #cell-display_order="{ item }">
      <span class="font-mono tabular-nums text-xs font-bold text-foreground">
        {{ item.display_order }}
      </span>
    </template>

    <!-- Product Category Column -->
    <template #cell-category="{ item }">
      <div class="min-w-0 max-w-xs">
        <button
          type="button"
          class="text-xs font-bold text-foreground hover:text-primary transition-colors text-left leading-tight cursor-pointer"
          @click="$emit('view', item.id)"
        >
          {{ decodeHtmlEntities(item.category?.name || `Category #${item.category?.id ?? item.id}`) }}
        </button>
        <p class="text-[11px] font-mono text-muted-foreground truncate mt-0.5">
          #{{ item.category?.id }} · {{ item.category?.slug }}
        </p>
      </div>
    </template>

    <!-- Parent Builder Step Column -->
    <template #cell-builder_step="{ item }">
      <button
        v-if="selectedStepId !== item.builder_step && !hasUnsavedOrderChanges && !isSavingOrder"
        type="button"
        class="text-xs font-medium text-foreground hover:text-primary transition-colors text-left cursor-pointer"
        :title="`Filter mappings by ${getStepDisplayLabel(item.builder_step)}`"
        @click="$emit('select-step', item.builder_step)"
      >
        {{ getStepDisplayLabel(item.builder_step) }}
      </button>
      <span v-else class="text-xs text-muted-foreground">
        {{ getStepDisplayLabel(item.builder_step) }}
      </span>
    </template>

    <!-- Include Descendants Column -->
    <template #cell-include_descendants="{ item }">
      <span
        class="text-xs font-semibold"
        :class="item.include_descendants ? 'text-primary' : 'text-muted-foreground'"
        :title="
          item.include_descendants
            ? 'Products from child subcategories are included in this step'
            : 'Only products directly assigned to this category are included'
        "
      >
        {{ item.include_descendants ? 'Included' : 'Direct only' }}
      </span>
    </template>

    <!-- Status Column -->
    <template #cell-is_active="{ item }">
      <button
        v-if="canEditMapping"
        type="button"
        role="switch"
        :aria-checked="item.is_active"
        :aria-label="item.is_active ? 'Deactivate mapping' : 'Activate mapping'"
        :title="item.is_active ? 'Deactivate mapping' : 'Activate mapping'"
        :disabled="togglingActiveMappingId !== null || isSavingOrder"
        class="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-muted/60 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        @click="$emit('toggle-active', item)"
      >
        <span
          :class="cn(
            'relative inline-flex h-5 w-9 shrink-0 rounded-full border border-border transition-colors',
            item.is_active ? 'bg-primary' : 'bg-muted'
          )"
        >
          <span
            :class="cn(
              'absolute top-0.5 h-3.5 w-3.5 rounded-full bg-background shadow transition-transform',
              item.is_active ? 'translate-x-[18px]' : 'translate-x-0.5'
            )"
          />
        </span>
        <Loader2 v-if="togglingActiveMappingId === item.id" class="w-3.5 h-3.5 animate-spin text-muted-foreground" />
        <span
          v-else
          class="text-[11px] font-semibold"
          :class="item.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
        >
          {{ item.is_active ? 'Active' : 'Inactive' }}
        </span>
      </button>
      <span
        v-else
        class="text-[11px] font-semibold"
        :class="item.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
      >
        {{ item.is_active ? 'Active' : 'Inactive' }}
      </span>
    </template>

    <!-- Actions Column -->
    <template #cell-actions="{ item }">
      <div class="flex items-center justify-end gap-1">
        <button
          v-if="canViewMappings"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title="View mapping details"
          aria-label="View mapping details"
          @click="$emit('view', item.id)"
        >
          <Eye class="w-4 h-4" />
        </button>
        <button
          v-if="canEditMapping"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          title="Edit mapping"
          aria-label="Edit mapping"
          @click="$emit('edit', item.id)"
        >
          <Pencil class="w-4 h-4" />
        </button>
        <button
          v-if="canDeleteMapping"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          title="Delete mapping"
          aria-label="Delete mapping"
          @click="$emit('delete', item.id)"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </div>
    </template>

    <!-- Empty State -->
    <template #empty>
      <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
        <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
          <FolderTree class="w-7 h-7 text-muted-foreground" />
        </div>
        <div>
          <p class="font-display font-medium text-lg text-foreground">No Step Categories Found</p>
          <p class="text-xs max-w-sm mx-auto mt-1">
            {{
              selectedStepId !== null
                ? `No category mappings match the current filter for ${getStepDisplayLabel(selectedStepId)}.`
                : 'Add a category mapping to connect product categories to a builder step, or adjust your status filter.'
            }}
          </p>
        </div>
        <UiButton
          v-if="canLaunchCreate"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('create')"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Add Category</span>
        </UiButton>
      </div>
    </template>

    <!-- Pagination Footer -->
    <template #footer>
      <UiPagination
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-count="totalCount"
        :items-per-page="itemsPerPage"
        item-label="categories"
        prefix-label="Showing"
        variant="footer"
      />
    </template>
  </UiTable>
</template>
