<!-- File: /features/admin/transactions/components/TransactionFilterBar.vue -->
<script setup lang="ts">
import { ArrowRightLeft, Search } from 'lucide-vue-next';
import { TRANSACTION_TYPES } from '@/types/transaction';
import type { TransactionType, TransactionStatus } from '@/types/transaction';

defineProps<{
  totalCount: number;
  pageSizes: readonly number[];
}>();

const searchQuery = defineModel<string>('searchQuery', { required: true });
const typeFilter = defineModel<TransactionType | 'all'>('typeFilter', { required: true });
const statusFilter = defineModel<TransactionStatus | 'all'>('statusFilter', { required: true });
const itemsPerPage = defineModel<number>('itemsPerPage', { required: true });

const TYPE_LABEL: Record<TransactionType, string> = {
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
</script>

<template>
  <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
    <div class="flex items-center gap-2.5">
      <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
        <ArrowRightLeft class="w-4 h-4" />
      </div>
      <div>
        <p class="text-xs font-bold text-foreground">Transactions</p>
        <p class="text-[11px] text-muted-foreground">
          {{ totalCount }} {{ totalCount === 1 ? 'transaction' : 'transactions' }} total
        </p>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2 self-end lg:self-center">
      <div class="relative">
        <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search no., reference, account..."
          aria-label="Search transactions"
          class="h-9 w-60 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20"
        />
      </div>

      <label for="transactions-type-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
        Type:
      </label>
      <select
        id="transactions-type-filter"
        v-model="typeFilter"
        class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20"
      >
        <option value="all">All</option>
        <option v-for="type in TRANSACTION_TYPES" :key="type" :value="type">{{ TYPE_LABEL[type] }}</option>
      </select>

      <label for="transactions-status-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
        Status:
      </label>
      <select
        id="transactions-status-filter"
        v-model="statusFilter"
        class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20"
      >
        <option value="all">All</option>
        <option value="DRAFT">Draft</option>
        <option value="POSTED">Posted</option>
      </select>

      <label for="transactions-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
        Show:
      </label>
      <select
        id="transactions-page-size"
        v-model="itemsPerPage"
        class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
      >
        <option v-for="size in pageSizes" :key="size" :value="size">
          {{ size }} / page
        </option>
      </select>
    </div>
  </div>
</template>
