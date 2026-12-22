<!-- File: /features/admin/transactions/components/TransactionViewModal.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue';
import { X, Loader2, Send, AlertCircle } from 'lucide-vue-next';
import { useTransactionService } from '@/composables/useTransactionService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import type { Transaction, TransactionType } from '@/types/transaction';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import UiBadge from '@/components/ui/UiBadge.vue';

const PERM_CHANGE = ['transaction_api.change_accountingtransaction', 'change_accountingtransaction'];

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

const props = defineProps<{
  isOpen: boolean;
  isResolving: boolean;
  transaction: Transaction | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'posted'): void;
}>();

const transactionService = useTransactionService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError } = useToast();

const isPosting = ref(false);
const postError = ref<string | null>(null);

const canPost = computed(() => props.transaction?.status === 'DRAFT' && hasPermission(PERM_CHANGE));

const formatAmount = (value: string): string => {
  const num = Number(value);
  return Number.isFinite(num) ? num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : value;
};

const handlePost = async () => {
  if (!props.transaction || isPosting.value) return;
  if (!hasPermission(PERM_CHANGE)) {
    postError.value = 'Access denied. The change transaction permission is required.';
    return;
  }
  isPosting.value = true;
  postError.value = null;
  try {
    await transactionService.postTransaction(props.transaction.id);
    toastSuccess('Transaction posted.');
    emit('posted');
  } catch (err: unknown) {
    postError.value = handleApiError(err, 'Failed to post transaction.');
  } finally {
    isPosting.value = false;
  }
};
</script>

<template>
  <UiAdminModal :is-open="isOpen" max-width="max-w-xl" :show-close-button="false" @close="$emit('close')">
    <div v-if="isResolving && !transaction" class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground">
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading transaction...</p>
    </div>

    <div v-else-if="transaction" class="w-full relative overflow-hidden flex flex-col cursor-default">
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Accounting</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5 font-mono">
            {{ transaction.transaction_no || `#${transaction.id}` }}
          </h2>
        </div>
        <button
          type="button"
          class="w-9 h-9 border border-border rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
          title="Close"
          aria-label="Close"
          @click="$emit('close')"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
        <div v-if="postError" role="alert" class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive">
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ postError }}</p>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Date</p>
            <p class="font-semibold text-foreground mt-0.5">{{ transaction.transaction_date }}</p>
          </div>
          <div>
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Type</p>
            <p class="mt-0.5"><UiBadge variant="secondary">{{ TYPE_LABEL[transaction.transaction_type] || transaction.transaction_type }}</UiBadge></p>
          </div>
          <div>
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Status</p>
            <p class="mt-0.5"><UiBadge :variant="transaction.status === 'POSTED' ? 'success' : 'warning'">{{ transaction.status === 'POSTED' ? 'Posted' : 'Draft' }}</UiBadge></p>
          </div>
          <div>
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Reference</p>
            <p class="font-semibold text-foreground mt-0.5 truncate">{{ transaction.reference || '—' }}</p>
          </div>
        </div>

        <p v-if="transaction.description" class="text-xs text-muted-foreground border-l-2 border-border pl-3">
          {{ transaction.description }}
        </p>

        <div>
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground mb-1.5">Lines</p>
          <div class="border border-border rounded-xl overflow-hidden divide-y divide-border">
            <div v-for="line in transaction.lines" :key="line.id" class="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
              <div class="min-w-0">
                <p class="font-semibold text-foreground truncate">{{ line.account.code || '—' }} - {{ line.account.name }}</p>
                <p v-if="line.description" class="text-[11px] text-muted-foreground truncate">{{ line.description }}</p>
              </div>
              <div class="shrink-0 text-right font-mono font-bold">
                <span v-if="Number(line.debit_amount) > 0" class="text-foreground">Dr {{ formatAmount(line.debit_amount) }}</span>
                <span v-else class="text-muted-foreground">Cr {{ formatAmount(line.credit_amount) }}</span>
              </div>
            </div>
          </div>
          <div class="mt-2 flex items-center justify-between px-3.5 py-2 bg-muted/30 border border-border rounded-xl text-xs font-bold text-foreground">
            <span>Total Debit: {{ formatAmount(transaction.total_debit) }}</span>
            <span>Total Credit: {{ formatAmount(transaction.total_credit) }}</span>
          </div>
        </div>
      </div>

      <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
        <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" @click="$emit('close')">
          Close
        </UiButton>
        <UiButton v-if="canPost" type="button" variant="primary" class="rounded-xl h-9 px-5 gap-2 font-bold text-xs" :disabled="isPosting" @click="handlePost">
          <Loader2 v-if="isPosting" class="w-3.5 h-3.5 animate-spin" />
          <Send v-else class="w-3.5 h-3.5" />
          <span>{{ isPosting ? 'Posting...' : 'Post Transaction' }}</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
