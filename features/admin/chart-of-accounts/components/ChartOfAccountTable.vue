<!-- File: /features/admin/chart-of-accounts/components/ChartOfAccountTable.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { BookOpenCheck, Plus, Pencil, Trash2 } from 'lucide-vue-next';
import type { AccountType, ChartOfAccount } from '@/types/chartOfAccount';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiButton from '@/components/ui/Button.vue';

const props = defineProps<{
  accounts: ChartOfAccount[];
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

const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  ASSET: 'Asset',
  LIABILITY: 'Liability',
  EQUITY: 'Equity',
  REVENUE: 'Revenue',
  EXPENSE: 'Expense'
};

const ACCOUNT_TYPE_VARIANT: Record<AccountType, 'success' | 'error' | 'info' | 'primary' | 'warning'> = {
  ASSET: 'success',
  LIABILITY: 'error',
  EQUITY: 'info',
  REVENUE: 'primary',
  EXPENSE: 'warning'
};

const tableColumns = computed<UiTableColumn<ChartOfAccount>[]>(() => {
  const cols: UiTableColumn<ChartOfAccount>[] = [
    { key: 'code', label: 'Code', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'name', label: 'Account', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'account_type', label: 'Type', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'parent', label: 'Parent', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'is_active', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' }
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
    :data="accounts"
    :loading="isLoading"
    key-field="id"
  >
    <template #cell-code="{ item }">
      <span class="font-mono text-[11px] font-bold text-foreground">{{ item.code || '—' }}</span>
    </template>

    <template #cell-name="{ item }">
      <button
        type="button"
        class="text-xs font-bold text-foreground hover:text-primary transition-colors text-left leading-tight cursor-pointer"
        :disabled="!canEdit"
        @click="canEdit && $emit('edit', item.id)"
      >
        {{ item.name }}
      </button>
      <p v-if="item.description" class="text-[10px] text-muted-foreground truncate max-w-xs">{{ item.description }}</p>
    </template>

    <template #cell-account_type="{ item }">
      <UiBadge :variant="ACCOUNT_TYPE_VARIANT[item.account_type]">{{ ACCOUNT_TYPE_LABEL[item.account_type] }}</UiBadge>
    </template>

    <template #cell-parent="{ item }">
      <span class="text-xs text-muted-foreground">{{ item.parent || '—' }}</span>
    </template>

    <template #cell-is_active="{ item }">
      <UiBadge :variant="item.is_active ? 'success' : 'secondary'">{{ item.is_active ? 'Active' : 'Inactive' }}</UiBadge>
    </template>

    <template #cell-actions="{ item }">
      <div class="flex items-center justify-end gap-1">
        <button
          v-if="canEdit"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          title="Edit account"
          aria-label="Edit account"
          @click="$emit('edit', item.id)"
        >
          <Pencil class="w-4 h-4" />
        </button>
        <button
          v-if="canDelete"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          title="Delete account"
          aria-label="Delete account"
          @click="$emit('delete', item.id)"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </div>
    </template>

    <template #empty>
      <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
        <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
          <BookOpenCheck class="w-7 h-7 text-muted-foreground" />
        </div>
        <div>
          <p class="font-display font-medium text-lg text-foreground">No Accounts Found</p>
          <p class="text-xs max-w-sm mx-auto mt-1">
            The chart of accounts is the ledger structure Transactions and Purchases post against.
          </p>
        </div>
        <UiButton
          v-if="canCreate"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('create')"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Add Account</span>
        </UiButton>
      </div>
    </template>

    <template #footer>
      <UiPagination
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-count="totalCount"
        :items-per-page="itemsPerPage"
        item-label="accounts"
        prefix-label="Showing"
        variant="footer"
      />
    </template>
  </UiTable>
</template>
