<!-- File: /features/admin/smart-builder/step-groups/components/StepGroupsTable.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { LayoutList, Plus, Eye, Pencil, Power, Trash2, Loader2 } from 'lucide-vue-next';
import { cn, decodeHtmlEntities, formatDate } from '@/utils';
import type { BuilderStepGroup } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';

interface Props {
  groups: BuilderStepGroup[];
  isLoading: boolean;
  togglingGroupId: number | null;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  totalPages: number;
  totalCount: number;
  itemsPerPage: number;
  getBuilderLabel: (builderId: number) => string;
}

const props = defineProps<Props>();

defineEmits<{
  (e: 'view', id: number): void;
  (e: 'edit', id: number): void;
  (e: 'delete', id: number): void;
  (e: 'create'): void;
  (e: 'select-builder', builderId: number): void;
  (e: 'toggle-active', group: BuilderStepGroup): void;
}>();

const currentPage = defineModel<number>('currentPage', { required: true });

const tableColumns = computed<UiTableColumn<BuilderStepGroup>[]>(() => {
  const cols: UiTableColumn<BuilderStepGroup>[] = [
    { key: 'name', label: 'Group', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'builder', label: 'Builder', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'display_order', label: 'Order', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'is_active', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'created_at', label: 'Created', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' }
  ];

  if (props.canView || props.canEdit || props.canDelete) {
    cols.push({
      key: 'actions',
      label: 'Actions',
      align: 'right',
      headerClass: 'px-4 py-3 text-right',
      cellClass: 'px-4 py-3 text-right'
    });
  }

  return cols;
});
</script>

<template>
  <UiTable
    :columns="tableColumns"
    :data="groups"
    :loading="isLoading"
    key-field="id"
  >
    <template #cell-name="{ item }">
      <div class="flex items-center gap-3 max-w-md">
        <div class="w-8 h-8 bg-primary/10 text-primary border border-primary/20 rounded-lg flex items-center justify-center shrink-0">
          <LayoutList class="w-4 h-4" />
        </div>
        <button
          type="button"
          class="text-xs font-bold text-foreground hover:text-primary transition-colors text-left leading-tight cursor-pointer"
          @click="$emit('view', item.id)"
        >
          {{ decodeHtmlEntities(item.name) }}
        </button>
      </div>
    </template>

    <template #cell-builder="{ item }">
      <button
        type="button"
        class="text-xs font-semibold text-foreground hover:text-primary transition-colors cursor-pointer text-left"
        :title="`Filter groups by ${getBuilderLabel(item.builder)}`"
        @click="$emit('select-builder', item.builder)"
      >
        {{ getBuilderLabel(item.builder) }}
      </button>
    </template>

    <template #cell-display_order="{ item }">
      <span class="font-mono text-xs text-muted-foreground">#{{ item.display_order }}</span>
    </template>

    <template #cell-is_active="{ item }">
      <button
        v-if="canEdit"
        type="button"
        role="switch"
        :aria-checked="item.is_active"
        :aria-label="item.is_active ? `Deactivate ${decodeHtmlEntities(item.name)}` : `Activate ${decodeHtmlEntities(item.name)}`"
        :title="item.is_active ? 'Deactivate group' : 'Activate group'"
        :disabled="togglingGroupId !== null"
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
        <Loader2 v-if="togglingGroupId === item.id" class="w-3.5 h-3.5 animate-spin text-muted-foreground" />
        <span
          v-else
          class="text-[10px] uppercase font-bold tracking-widest"
          :class="item.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
        >
          {{ item.is_active ? 'Active' : 'Inactive' }}
        </span>
      </button>
      <div v-else class="inline-flex items-center gap-2">
        <span
          :class="cn(
            'w-2 h-2 rounded-full ring-4',
            item.is_active ? 'bg-emerald-500 ring-emerald-500/10' : 'bg-muted-foreground/30 ring-muted-foreground/10'
          )"
        />
        <span
          class="text-[10px] uppercase font-bold tracking-widest"
          :class="item.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
        >
          {{ item.is_active ? 'Active' : 'Inactive' }}
        </span>
      </div>
    </template>

    <template #cell-created_at="{ item }">
      <span class="font-mono text-xs text-muted-foreground">
        {{ item.created_at ? formatDate(item.created_at) : 'N/A' }}
      </span>
    </template>

    <template #cell-actions="{ item }">
      <div class="flex items-center justify-end gap-1">
        <button
          v-if="canView"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title="View step group"
          aria-label="View step group"
          @click="$emit('view', item.id)"
        >
          <Eye class="w-4 h-4" />
        </button>
        <button
          v-if="canEdit"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          title="Edit step group"
          aria-label="Edit step group"
          @click="$emit('edit', item.id)"
        >
          <Pencil class="w-4 h-4" />
        </button>
        <button
          v-if="canEdit"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          :title="item.is_active ? 'Deactivate group' : 'Activate group'"
          :aria-label="item.is_active ? 'Deactivate group' : 'Activate group'"
          :disabled="togglingGroupId !== null"
          @click="$emit('toggle-active', item)"
        >
          <Loader2 v-if="togglingGroupId === item.id" class="w-4 h-4 animate-spin" />
          <Power v-else class="w-4 h-4" />
        </button>
        <button
          v-if="canDelete"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          title="Delete step group"
          aria-label="Delete step group"
          @click="$emit('delete', item.id)"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </div>
    </template>

    <template #empty>
      <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
        <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
          <LayoutList class="w-7 h-7 text-muted-foreground" />
        </div>
        <div>
          <p class="font-display font-medium text-lg text-foreground">No Step Groups Found</p>
          <p class="text-xs max-w-sm mx-auto mt-1">
            Groups are headings a builder's steps are shown under, e.g. "Core Components" or "Peripherals &amp; Others".
          </p>
        </div>
        <UiButton
          v-if="canCreate"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('create')"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Add Group</span>
        </UiButton>
      </div>
    </template>

    <template #footer>
      <UiPagination
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-count="totalCount"
        :items-per-page="itemsPerPage"
        item-label="groups"
        prefix-label="Showing"
        variant="footer"
      />
    </template>
  </UiTable>
</template>
