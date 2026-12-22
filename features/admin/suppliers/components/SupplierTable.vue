<!-- File: /features/admin/suppliers/components/SupplierTable.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Building2, Plus, Pencil, Trash2 } from 'lucide-vue-next';
import type { Supplier } from '@/types/supplier';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiButton from '@/components/ui/Button.vue';

const props = defineProps<{
  suppliers: Supplier[];
  isLoading: boolean;
  totalPages: number;
  totalCount: number;
  itemsPerPage: number;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}>();

const currentPage = defineModel<number>('currentPage', { required: true });

defineEmits<{
  (e: 'edit', id: number): void;
  (e: 'delete', id: number): void;
  (e: 'create'): void;
}>();

const PAYMENT_TYPE_LABEL: Record<Supplier['payment_type'], string> = {
  cod: 'Cash on Delivery',
  credit: 'Credit',
  prepaid: 'Prepaid'
};

const PAYMENT_TYPE_VARIANT: Record<Supplier['payment_type'], 'secondary' | 'warning' | 'info'> = {
  cod: 'secondary',
  credit: 'warning',
  prepaid: 'info'
};

const tableColumns = computed<UiTableColumn<Supplier>[]>(() => {
  const cols: UiTableColumn<Supplier>[] = [
    { key: 'name', label: 'Supplier', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'contact', label: 'Contact', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'payment_type', label: 'Payment Terms', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' }
  ];
  if (props.canEdit || props.canDelete) {
    cols.push({ key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-3 text-right', cellClass: 'px-4 py-3 text-right' });
  }
  return cols;
});
</script>

<template>
  <UiTable
    :columns="tableColumns"
    :data="suppliers"
    :loading="isLoading"
    key-field="id"
  >
    <template #cell-name="{ item }">
      <div class="flex items-center gap-3 max-w-md">
        <div class="w-8 h-8 bg-primary/10 text-primary border border-primary/20 rounded-lg flex items-center justify-center shrink-0">
          <Building2 class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <button
            type="button"
            class="text-xs font-bold text-foreground hover:text-primary transition-colors text-left leading-tight cursor-pointer"
            :disabled="!canEdit"
            @click="canEdit && $emit('edit', item.id)"
          >
            {{ item.name }}
          </button>
          <p v-if="item.address" class="text-[10px] text-muted-foreground truncate">{{ item.address }}</p>
        </div>
      </div>
    </template>

    <template #cell-contact="{ item }">
      <div class="text-xs text-foreground">
        <p v-if="item.contact_person" class="font-semibold">{{ item.contact_person }}</p>
        <p v-if="item.phone" class="text-muted-foreground">{{ item.phone }}</p>
        <p v-if="item.email" class="text-muted-foreground">{{ item.email }}</p>
        <p v-if="!item.contact_person && !item.phone && !item.email" class="text-muted-foreground">&mdash;</p>
      </div>
    </template>

    <template #cell-payment_type="{ item }">
      <div class="flex items-center gap-2">
        <UiBadge :variant="PAYMENT_TYPE_VARIANT[item.payment_type]">{{ PAYMENT_TYPE_LABEL[item.payment_type] }}</UiBadge>
        <span v-if="item.payment_type === 'credit' && item.credit_days" class="text-[10px] font-mono text-muted-foreground">
          {{ item.credit_days }}d
        </span>
      </div>
    </template>

    <template #cell-actions="{ item }">
      <div class="flex items-center justify-end gap-1">
        <button
          v-if="canEdit"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          title="Edit supplier"
          aria-label="Edit supplier"
          @click="$emit('edit', item.id)"
        >
          <Pencil class="w-4 h-4" />
        </button>
        <button
          v-if="canDelete"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          title="Delete supplier"
          aria-label="Delete supplier"
          @click="$emit('delete', item.id)"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </div>
    </template>

    <template #empty>
      <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
        <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
          <Building2 class="w-7 h-7 text-muted-foreground" />
        </div>
        <div>
          <p class="font-display font-medium text-lg text-foreground">No Suppliers Found</p>
          <p class="text-xs max-w-sm mx-auto mt-1">
            Suppliers are the vendors purchases are recorded against.
          </p>
        </div>
        <UiButton
          v-if="canCreate"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('create')"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Add Supplier</span>
        </UiButton>
      </div>
    </template>

    <template #footer>
      <UiPagination
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-count="totalCount"
        :items-per-page="itemsPerPage"
        item-label="suppliers"
        prefix-label="Showing"
        variant="footer"
      />
    </template>
  </UiTable>
</template>
