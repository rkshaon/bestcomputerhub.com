<!-- File: /features/admin/attributes/components/AttributeTable.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { SlidersHorizontal, Plus, Eye, Pencil, Trash2, Loader2 } from 'lucide-vue-next';
import { cn } from '@/utils';
import type { Attribute } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';

const props = defineProps<{
  attributes: Attribute[];
  isLoading: boolean;
  togglingId: number | null;
  totalPages: number;
  totalCount: number;
  itemsPerPage: number;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}>();

const currentPage = defineModel<number>('currentPage', { required: true });

defineEmits<{
  (e: 'view', id: number): void;
  (e: 'edit', id: number): void;
  (e: 'delete', id: number): void;
  (e: 'create'): void;
  (e: 'toggle-filterable', attribute: Attribute): void;
}>();

const tableColumns = computed<UiTableColumn<Attribute>[]>(() => {
  const cols: UiTableColumn<Attribute>[] = [
    { key: 'name', label: 'Attribute', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'group', label: 'Group', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'values_count', label: 'Values', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'is_filterable', label: 'Storefront Filter', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'display_order', label: 'Order', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' }
  ];
  if (props.canView || props.canEdit || props.canDelete) {
    cols.push({ key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-3 text-right', cellClass: 'px-4 py-3 text-right' });
  }
  return cols;
});
</script>

<template>
  <UiTable
    :columns="tableColumns"
    :data="attributes"
    :loading="isLoading"
    key-field="id"
  >
    <template #cell-name="{ item }">
      <div class="flex items-center gap-3 max-w-md">
        <div class="w-8 h-8 bg-primary/10 text-primary border border-primary/20 rounded-lg flex items-center justify-center shrink-0">
          <SlidersHorizontal class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <button
            type="button"
            class="text-xs font-bold text-foreground hover:text-primary transition-colors text-left leading-tight cursor-pointer"
            @click="$emit('view', item.id)"
          >
            {{ item.name }}<span v-if="item.unit" class="font-normal text-muted-foreground"> ({{ item.unit }})</span>
          </button>
          <p class="font-mono text-[10px] text-muted-foreground truncate">attr_{{ item.slug }}</p>
        </div>
      </div>
    </template>

    <template #cell-group="{ item }">
      <span v-if="item.group" class="text-xs font-semibold text-foreground">{{ item.group }}</span>
      <span v-else class="text-xs text-muted-foreground">General</span>
    </template>

    <template #cell-values_count="{ item }">
      <button
        type="button"
        class="font-mono text-xs text-muted-foreground hover:text-primary cursor-pointer"
        :title="`Manage values of ${item.name}`"
        @click="$emit('view', item.id)"
      >
        {{ item.values_count ?? 0 }}
      </button>
    </template>

    <template #cell-is_filterable="{ item }">
      <button
        v-if="canEdit"
        type="button"
        role="switch"
        :aria-checked="item.is_filterable"
        :aria-label="item.is_filterable ? `Stop offering ${item.name} as a filter` : `Offer ${item.name} as a filter`"
        :title="item.is_filterable ? 'Shown as a storefront filter' : 'Specification only'"
        :disabled="togglingId !== null"
        class="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-muted/60 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        @click="$emit('toggle-filterable', item)"
      >
        <span :class="cn('relative inline-flex h-5 w-9 shrink-0 rounded-full border border-border transition-colors', item.is_filterable ? 'bg-primary' : 'bg-muted')">
          <span :class="cn('absolute top-0.5 h-3.5 w-3.5 rounded-full bg-background shadow transition-transform', item.is_filterable ? 'translate-x-[18px]' : 'translate-x-0.5')" />
        </span>
        <Loader2 v-if="togglingId === item.id" class="w-3.5 h-3.5 animate-spin text-muted-foreground" />
        <span v-else class="text-[10px] uppercase font-bold tracking-widest" :class="item.is_filterable ? 'text-primary' : 'text-muted-foreground'">
          {{ item.is_filterable ? 'Filter' : 'Spec only' }}
        </span>
      </button>
      <span v-else class="text-[10px] uppercase font-bold tracking-widest" :class="item.is_filterable ? 'text-primary' : 'text-muted-foreground'">
        {{ item.is_filterable ? 'Filter' : 'Spec only' }}
      </span>
    </template>

    <template #cell-display_order="{ item }">
      <span class="font-mono text-xs text-muted-foreground">#{{ item.display_order }}</span>
    </template>

    <template #cell-actions="{ item }">
      <div class="flex items-center justify-end gap-1">
        <button
          v-if="canView"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title="View attribute and values"
          aria-label="View attribute and values"
          @click="$emit('view', item.id)"
        >
          <Eye class="w-4 h-4" />
        </button>
        <button
          v-if="canEdit"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          title="Edit attribute"
          aria-label="Edit attribute"
          @click="$emit('edit', item.id)"
        >
          <Pencil class="w-4 h-4" />
        </button>
        <button
          v-if="canDelete"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          title="Delete attribute"
          aria-label="Delete attribute"
          @click="$emit('delete', item.id)"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </div>
    </template>

    <template #empty>
      <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
        <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
          <SlidersHorizontal class="w-7 h-7 text-muted-foreground" />
        </div>
        <div>
          <p class="font-display font-medium text-lg text-foreground">No Attributes Found</p>
          <p class="text-xs max-w-sm mx-auto mt-1">
            Attributes are product properties such as "RAM Type" or "Capacity". Filterable attributes appear as filters on category pages.
          </p>
        </div>
        <UiButton
          v-if="canCreate"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('create')"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Add Attribute</span>
        </UiButton>
      </div>
    </template>

    <template #footer>
      <UiPagination
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-count="totalCount"
        :items-per-page="itemsPerPage"
        item-label="attributes"
        prefix-label="Showing"
        variant="footer"
      />
    </template>
  </UiTable>
</template>
