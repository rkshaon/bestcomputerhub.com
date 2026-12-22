<!-- File: /features/admin/transactions/components/TransactionTable.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { ArrowRightLeft, Plus, Eye, Pencil, Trash2, Send } from 'lucide-vue-next';
import type { TransactionListItem } from '@/types/transaction';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiButton from '@/components/ui/Button.vue';

const props = defineProps<{
  transactions: TransactionListItem[];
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
  (e: 'post', id: number): void;
  (e: 'create'): void;
}>();

const tableColumns = computed<UiTableColumn<TransactionListItem>[]>(() => [
  { key: 'transaction_no', label: 'No.', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'transaction_date', label: 'Date', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'transaction_type', label: 'Type', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'accounts', label: 'Dr / Cr', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'total_debit', label: 'Amount', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'status', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-3 text-right', cellClass: 'px-4 py-3 text-right' }
]);

const TYPE_LABEL: Record<string, string> = {
  JOURNAL: 'Journal',
  PAYMENT: 'Payment',
  RECEIPT: 'Receipt',
  INVESTMENT: 'Investment',
  OWNER_WITHDRAWAL: 'Owner Withdrawal',
  PURCHASE: 'Purchase',
  SALE: 'Sale',
  ADJUSTMENT: 'Adjustment',
  OPENING_BALANCE: 'Opening Balance',
  TRANSFER: 'Transfer'
};

const formatAmount = (value: string): string => {
  const num = Number(value);
  return Number.isFinite(num) ? num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : value;
};
</script>

<template>
  <UiTable
    :columns="tableColumns"
    :data="transactions"
    :loading="isLoading"
    key-field="id"
  >
    <template #cell-transaction_no="{ item }">
      <button
        type="button"
        class="font-mono text-[11px] font-bold text-foreground hover:text-primary transition-colors cursor-pointer"
        @click="$emit('view', item.id)"
      >
        {{ item.transaction_no || `#${item.id}` }}
      </button>
    </template>

    <template #cell-transaction_date="{ item }">
      <span class="text-xs text-foreground">{{ item.transaction_date }}</span>
    </template>

    <template #cell-transaction_type="{ item }">
      <UiBadge variant="secondary">{{ TYPE_LABEL[item.transaction_type] || item.transaction_type }}</UiBadge>
    </template>

    <template #cell-accounts="{ item }">
      <div class="text-[11px] leading-tight">
        <p class="text-foreground font-semibold truncate max-w-[14rem]">
          Dr {{ item.primary_debit_account ? `${item.primary_debit_account.code || '—'} - ${item.primary_debit_account.name}` : '—' }}
          <span v-if="item.debit_line_count > 1">+{{ item.debit_line_count - 1 }}</span>
        </p>
        <p class="text-muted-foreground truncate max-w-[14rem]">
          Cr {{ item.primary_credit_account ? `${item.primary_credit_account.code || '—'} - ${item.primary_credit_account.name}` : '—' }}
          <span v-if="item.credit_line_count > 1">+{{ item.credit_line_count - 1 }}</span>
        </p>
      </div>
    </template>

    <template #cell-total_debit="{ item }">
      <span class="font-mono text-xs font-bold text-foreground">{{ formatAmount(item.total_debit) }}</span>
    </template>

    <template #cell-status="{ item }">
      <UiBadge :variant="item.status === 'POSTED' ? 'success' : 'warning'">{{ item.status === 'POSTED' ? 'Posted' : 'Draft' }}</UiBadge>
    </template>

    <template #cell-actions="{ item }">
      <div class="flex items-center justify-end gap-1">
        <button
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          title="View transaction"
          aria-label="View transaction"
          @click="$emit('view', item.id)"
        >
          <Eye class="w-4 h-4" />
        </button>
        <button
          v-if="item.status === 'DRAFT' && canEdit"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-emerald-600 hover:bg-emerald-500/10 transition-colors cursor-pointer"
          title="Post transaction"
          aria-label="Post transaction"
          @click="$emit('post', item.id)"
        >
          <Send class="w-4 h-4" />
        </button>
        <button
          v-if="item.status === 'DRAFT' && canEdit"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          title="Edit transaction"
          aria-label="Edit transaction"
          @click="$emit('edit', item.id)"
        >
          <Pencil class="w-4 h-4" />
        </button>
        <button
          v-if="item.status === 'DRAFT' && canDelete"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          title="Delete transaction"
          aria-label="Delete transaction"
          @click="$emit('delete', item.id)"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </div>
    </template>

    <template #empty>
      <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
        <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
          <ArrowRightLeft class="w-7 h-7 text-muted-foreground" />
        </div>
        <div>
          <p class="font-display font-medium text-lg text-foreground">No Transactions Found</p>
          <p class="text-xs max-w-sm mx-auto mt-1">
            Manual journal entries recorded against the chart of accounts.
          </p>
        </div>
        <UiButton
          v-if="canCreate"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('create')"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>New Transaction</span>
        </UiButton>
      </div>
    </template>

    <template #footer>
      <UiPagination
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-count="totalCount"
        :items-per-page="itemsPerPage"
        item-label="transactions"
        prefix-label="Showing"
        variant="footer"
      />
    </template>
  </UiTable>
</template>
