<!-- File: /features/admin/purchases/components/PurchaseTable.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { ShoppingBag, Plus, Eye, Pencil, Trash2, CheckCircle2, Ban } from 'lucide-vue-next';
import type { PurchaseListItem } from '@/types/purchase';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiButton from '@/components/ui/Button.vue';

const props = defineProps<{
  purchases: PurchaseListItem[];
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
  (e: 'view', id: number): void;
  (e: 'edit', id: number): void;
  (e: 'delete', id: number): void;
  (e: 'confirm', id: number): void;
  (e: 'cancel', id: number): void;
  (e: 'create'): void;
}>();

const tableColumns = computed<UiTableColumn<PurchaseListItem>[]>(() => [
  { key: 'invoice_number', label: 'Invoice', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'purchase_date', label: 'Date', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'supplier', label: 'Supplier', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'account', label: 'Account', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'total_amount', label: 'Total', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'status', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-3 text-right', cellClass: 'px-4 py-3 text-right' }
]);

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'error'> = {
  DRAFT: 'warning',
  CONFIRMED: 'success',
  CANCELLED: 'error'
};

const formatAmount = (value: string): string => {
  const num = Number(value);
  return Number.isFinite(num) ? num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : value;
};
</script>

<template>
  <UiTable
    :columns="tableColumns"
    :data="purchases"
    :loading="isLoading"
    key-field="id"
  >
    <template #cell-invoice_number="{ item }">
      <button
        type="button"
        class="font-mono text-[11px] font-bold text-foreground hover:text-primary transition-colors cursor-pointer"
        @click="$emit('view', item.id)"
      >
        {{ item.invoice_number || `#${item.id}` }}
      </button>
    </template>

    <template #cell-purchase_date="{ item }">
      <span class="text-xs text-foreground">{{ item.purchase_date }}</span>
    </template>

    <template #cell-supplier="{ item }">
      <span class="text-xs font-semibold text-foreground truncate max-w-[12rem] block">{{ item.supplier.name }}</span>
    </template>

    <template #cell-account="{ item }">
      <span class="text-[11px] text-muted-foreground">
        {{ item.account ? `${item.account.code || '—'} - ${item.account.name}` : '—' }}
      </span>
    </template>

    <template #cell-total_amount="{ item }">
      <span class="font-mono text-xs font-bold text-foreground">{{ formatAmount(item.total_amount) }}</span>
    </template>

    <template #cell-status="{ item }">
      <UiBadge :variant="STATUS_VARIANT[item.status] || 'secondary'">
        {{ item.status.charAt(0) + item.status.slice(1).toLowerCase() }}
      </UiBadge>
    </template>

    <template #cell-actions="{ item }">
      <div class="flex items-center justify-end gap-1">
        <button
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          title="View purchase"
          aria-label="View purchase"
          @click="$emit('view', item.id)"
        >
          <Eye class="w-4 h-4" />
        </button>
        <button
          v-if="item.status === 'DRAFT' && canEdit"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-emerald-600 hover:bg-emerald-500/10 transition-colors cursor-pointer"
          title="Confirm purchase"
          aria-label="Confirm purchase"
          @click="$emit('confirm', item.id)"
        >
          <CheckCircle2 class="w-4 h-4" />
        </button>
        <button
          v-if="item.status === 'DRAFT' && canEdit"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          title="Edit purchase"
          aria-label="Edit purchase"
          @click="$emit('edit', item.id)"
        >
          <Pencil class="w-4 h-4" />
        </button>
        <button
          v-if="item.status === 'CONFIRMED' && canEdit"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-pointer"
          title="Cancel purchase"
          aria-label="Cancel purchase"
          @click="$emit('cancel', item.id)"
        >
          <Ban class="w-4 h-4" />
        </button>
        <button
          v-if="item.status === 'DRAFT' && canDelete"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          title="Delete purchase"
          aria-label="Delete purchase"
          @click="$emit('delete', item.id)"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </div>
    </template>

    <template #empty>
      <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
        <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
          <ShoppingBag class="w-7 h-7 text-muted-foreground" />
        </div>
        <div>
          <p class="font-display font-medium text-lg text-foreground">No Purchases Found</p>
          <p class="text-xs max-w-sm mx-auto mt-1">
            Supplier purchases recorded and posted against the chart of accounts.
          </p>
        </div>
        <UiButton
          v-if="canCreate"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('create')"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>New Purchase</span>
        </UiButton>
      </div>
    </template>

    <template #footer>
      <UiPagination
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-count="totalCount"
        :items-per-page="itemsPerPage"
        item-label="purchases"
        prefix-label="Showing"
        variant="footer"
      />
    </template>
  </UiTable>
</template>
