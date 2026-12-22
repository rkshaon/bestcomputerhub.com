<!-- File: /features/admin/transactions/components/TransactionFormModal.vue -->
<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { AlertCircle, Loader2, X, Plus, Trash2 } from 'lucide-vue-next';
import { useTransactionService } from '@/composables/useTransactionService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { cn } from '@/utils';
import { TRANSACTION_TYPES } from '@/types/transaction';
import type { ChartOfAccount } from '@/types/chartOfAccount';
import type { Transaction, TransactionType, TransactionPayload, TransactionLinePayload } from '@/types/transaction';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import ChartOfAccountPicker from '@/features/admin/chart-of-accounts/components/ChartOfAccountPicker.vue';

const PERM_ADD = ['transaction_api.add_accountingtransaction', 'add_accountingtransaction'];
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

interface LineRow {
  key: number;
  accountId: string;
  accountLabel: ChartOfAccount | null;
  side: 'debit' | 'credit';
  amount: string;
  description: string;
  error: string | null;
}

let rowKeySeq = 0;
const makeEmptyRow = (): LineRow => ({ key: rowKeySeq++, accountId: '', accountLabel: null, side: 'debit', amount: '', description: '', error: null });

const props = defineProps<{
  isOpen: boolean;
  isCreate: boolean;
  isEdit: boolean;
  isResolving: boolean;
  transaction: Transaction | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const today = () => new Date().toISOString().slice(0, 10);

const transactionService = useTransactionService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError } = useToast();

const formDate = ref(today());
const formType = ref<TransactionType>('JOURNAL');
const formReference = ref('');
const formDescription = ref('');
const lines = ref<LineRow[]>([makeEmptyRow(), makeEmptyRow()]);
const formError = ref<string | null>(null);
const isSubmitting = ref(false);
const dateInputRef = ref<HTMLInputElement | null>(null);

const totals = computed(() => {
  let debit = 0;
  let credit = 0;
  for (const row of lines.value) {
    const amount = parseFloat(row.amount);
    if (!Number.isFinite(amount)) continue;
    if (row.side === 'debit') debit += amount;
    else credit += amount;
  }
  return { debit: Math.round(debit * 100) / 100, credit: Math.round(credit * 100) / 100 };
});

const isBalanced = computed(() => totals.value.debit > 0 && totals.value.debit === totals.value.credit);

const resetForm = (entity?: Transaction | null) => {
  formError.value = null;
  if (entity) {
    formDate.value = entity.transaction_date;
    formType.value = entity.transaction_type;
    formReference.value = entity.reference ?? '';
    formDescription.value = entity.description ?? '';
    lines.value = entity.lines.map((line) => {
      const debit = parseFloat(line.debit_amount);
      const side: 'debit' | 'credit' = debit > 0 ? 'debit' : 'credit';
      const amount = side === 'debit' ? line.debit_amount : line.credit_amount;
      return {
        key: rowKeySeq++,
        accountId: String(line.account.id),
        accountLabel: line.account as unknown as ChartOfAccount,
        side,
        amount: String(Number(amount)),
        description: line.description ?? '',
        error: null
      };
    });
    if (lines.value.length < 2) lines.value.push(makeEmptyRow());
  } else {
    formDate.value = today();
    formType.value = 'JOURNAL';
    formReference.value = '';
    formDescription.value = '';
    lines.value = [makeEmptyRow(), makeEmptyRow()];
  }
};

const addLine = () => {
  lines.value.push(makeEmptyRow());
};

const removeLine = (key: number) => {
  if (lines.value.length <= 2) return;
  lines.value = lines.value.filter((row) => row.key !== key);
};

watch(
  () => props.isCreate,
  async (isOpen) => {
    if (!isOpen) return;
    resetForm();
    await nextTick();
    dateInputRef.value?.focus();
  },
  { immediate: true }
);

watch(
  [() => props.isEdit, () => props.transaction],
  async ([isEdit, entity]) => {
    if (!isEdit || !entity) return;
    resetForm(entity);
  },
  { immediate: true }
);

const extractLineErrors = (err: unknown): { nonField: string | null; lineErrors: Record<number, string> } => {
  const anyErr = err as Record<string, any> | null | undefined;
  const payload = anyErr?.data || anyErr?.response?._data || anyErr?.response?.data;
  const lineErrors: Record<number, string> = {};
  let nonField: string | null = null;
  if (payload && typeof payload === 'object') {
    const rawLines = payload.lines;
    if (Array.isArray(rawLines)) {
      rawLines.forEach((lineErr: unknown, idx: number) => {
        if (!lineErr || typeof lineErr !== 'object') return;
        const messages: string[] = [];
        for (const value of Object.values(lineErr as Record<string, unknown>)) {
          if (Array.isArray(value)) messages.push(...value.filter((v) => typeof v === 'string'));
          else if (typeof value === 'string') messages.push(value);
        }
        const [firstMessage] = messages;
        if (firstMessage) lineErrors[idx] = firstMessage;
      });
    } else if (typeof rawLines === 'string') {
      nonField = rawLines;
    }
    if (!nonField && typeof payload.detail === 'string') nonField = payload.detail;
  }
  return { nonField, lineErrors };
};

const handleSubmit = async () => {
  const isEditing = props.isEdit;
  const entity = isEditing ? props.transaction : null;
  const required = isEditing ? PERM_CHANGE : PERM_ADD;
  if (!hasPermission(required)) {
    formError.value = `Access denied. The ${isEditing ? 'change' : 'add'} transaction permission is required.`;
    return;
  }
  if (isEditing && !entity) {
    formError.value = 'No transaction selected for editing.';
    return;
  }

  lines.value.forEach((row) => (row.error = null));
  let hasRowError = false;
  for (const row of lines.value) {
    if (!row.accountId) {
      row.error = 'Account is required.';
      hasRowError = true;
    } else if (!(parseFloat(row.amount) > 0)) {
      row.error = 'Amount must be greater than zero.';
      hasRowError = true;
    }
  }
  if (lines.value.length < 2) {
    formError.value = 'At least two transaction lines are required.';
    return;
  }
  if (hasRowError) {
    formError.value = 'Please correct the highlighted lines.';
    return;
  }
  if (!isBalanced.value) {
    formError.value = `Total debit (${totals.value.debit.toFixed(2)}) must equal total credit (${totals.value.credit.toFixed(2)}).`;
    return;
  }

  if (isSubmitting.value) return;
  isSubmitting.value = true;
  formError.value = null;
  const fallback = isEditing ? 'Failed to update transaction.' : 'Failed to create transaction.';

  const linePayloads: TransactionLinePayload[] = lines.value.map((row) => ({
    account_id: Number(row.accountId),
    description: row.description.trim() || undefined,
    debit_amount: row.side === 'debit' ? parseFloat(row.amount) : 0,
    credit_amount: row.side === 'credit' ? parseFloat(row.amount) : 0
  }));

  try {
    if (isEditing && entity) {
      const payload: TransactionPayload = {
        transaction_date: formDate.value,
        transaction_type: formType.value,
        reference: formReference.value.trim(),
        description: formDescription.value.trim(),
        lines: linePayloads
      };
      await transactionService.updateTransaction(entity.id, payload);
      toastSuccess('Transaction updated.');
    } else {
      const payload: TransactionPayload = {
        transaction_date: formDate.value,
        transaction_type: formType.value,
        reference: formReference.value.trim(),
        description: formDescription.value.trim(),
        lines: linePayloads
      };
      await transactionService.createTransaction(payload);
      toastSuccess('Transaction created as a draft.');
    }
    emit('saved');
  } catch (err: unknown) {
    const { nonField, lineErrors } = extractLineErrors(err);
    lines.value.forEach((row, idx) => {
      if (lineErrors[idx]) row.error = lineErrors[idx];
    });
    const parsed = handleApiError(err, fallback);
    formError.value = nonField || parsed;
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-2xl"
    :show-close-button="false"
    @close="$emit('close')"
  >
    <div
      v-if="isEdit && isResolving && !transaction"
      class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading transaction...</p>
    </div>

    <form v-else class="w-full relative overflow-hidden flex flex-col cursor-default" @submit.prevent="handleSubmit">
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Accounting</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
            {{ isEdit ? 'Edit Transaction' : 'New Transaction' }}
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
        <div v-if="formError" role="alert" class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive">
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ formError }}</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label for="txn-date" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Date <span class="text-destructive">*</span>
            </label>
            <input
              id="txn-date"
              ref="dateInputRef"
              v-model="formDate"
              type="date"
              class="w-full h-10 px-3.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all"
              :disabled="isSubmitting"
              required
            />
          </div>
          <div>
            <label for="txn-type" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Type <span class="text-destructive">*</span>
            </label>
            <select
              id="txn-type"
              v-model="formType"
              class="w-full h-10 px-3.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all cursor-pointer"
              :disabled="isSubmitting"
            >
              <option v-for="type in TRANSACTION_TYPES" :key="type" :value="type">{{ TYPE_LABEL[type] }}</option>
            </select>
          </div>
          <div>
            <label for="txn-reference" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Reference
            </label>
            <input
              id="txn-reference"
              v-model="formReference"
              type="text"
              placeholder="e.g. INV-1042"
              class="w-full h-10 px-3.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all"
              :disabled="isSubmitting"
            />
          </div>
        </div>

        <div>
          <label for="txn-description" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Description
          </label>
          <textarea
            id="txn-description"
            v-model="formDescription"
            rows="2"
            class="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all resize-none"
            :disabled="isSubmitting"
          />
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Lines <span class="text-destructive">*</span>
            </label>
            <UiButton type="button" variant="outline" class="rounded-lg h-7 px-2.5 gap-1 text-[11px] font-bold" :disabled="isSubmitting" @click="addLine">
              <Plus class="w-3 h-3" /> Add Line
            </UiButton>
          </div>

          <div class="space-y-2">
            <div
              v-for="(row, idx) in lines"
              :key="row.key"
              class="p-2.5 bg-muted/30 border border-border rounded-xl space-y-1.5"
            >
              <div class="flex items-center gap-2">
                <div class="flex-1 min-w-0">
                  <ChartOfAccountPicker v-model="row.accountId" :label="row.accountLabel" />
                </div>
                <select
                  v-model="row.side"
                  class="h-10 px-2 bg-background border border-input rounded-lg text-[11px] font-bold uppercase outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer shrink-0"
                  :disabled="isSubmitting"
                >
                  <option value="debit">Dr</option>
                  <option value="credit">Cr</option>
                </select>
                <input
                  v-model="row.amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  class="w-28 h-10 px-2.5 bg-background border border-input rounded-lg text-xs font-mono font-bold text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all shrink-0"
                  :disabled="isSubmitting"
                />
                <button
                  type="button"
                  class="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors cursor-pointer shrink-0 disabled:opacity-30 disabled:pointer-events-none"
                  title="Remove line"
                  aria-label="Remove line"
                  :disabled="lines.length <= 2 || isSubmitting"
                  @click="removeLine(row.key)"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                v-model="row.description"
                type="text"
                placeholder="Line description (optional)"
                class="w-full h-8 px-2.5 bg-background border border-input rounded-lg text-[11px] text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all"
                :disabled="isSubmitting"
              />
              <p v-if="row.error" class="text-[11px] font-medium text-destructive">{{ row.error }}</p>
              <p class="sr-only">Line {{ idx + 1 }}</p>
            </div>
          </div>

          <div
            :class="cn(
              'mt-2 flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold',
              isBalanced ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'
            )"
          >
            <span>Debit: {{ totals.debit.toFixed(2) }}</span>
            <span>Credit: {{ totals.credit.toFixed(2) }}</span>
            <span>{{ isBalanced ? 'Balanced' : 'Unbalanced' }}</span>
          </div>
        </div>
      </div>

      <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
        <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" :disabled="isSubmitting" @click="$emit('close')">
          Cancel
        </UiButton>
        <UiButton type="submit" variant="primary" class="rounded-xl h-9 px-5 gap-2 font-bold text-xs" :disabled="isSubmitting">
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ isSubmitting ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Draft') }}</span>
        </UiButton>
      </div>
    </form>
  </UiAdminModal>
</template>
