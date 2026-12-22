<!-- File: /features/admin/purchases/components/PurchaseViewModal.vue -->
<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { X, Loader2, CheckCircle2, Ban, AlertCircle, ExternalLink } from 'lucide-vue-next';
import { usePurchaseService } from '@/composables/usePurchaseService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import type { Purchase, PurchaseAccountSummary } from '@/types/purchase';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import UiBadge from '@/components/ui/UiBadge.vue';
import ChartOfAccountPicker from '@/features/admin/chart-of-accounts/components/ChartOfAccountPicker.vue';

const PERM_CHANGE = ['purchase_api.change_purchase', 'change_purchase'];

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'error'> = {
  DRAFT: 'warning',
  CONFIRMED: 'success',
  CANCELLED: 'error'
};

const props = defineProps<{
  isOpen: boolean;
  isResolving: boolean;
  purchase: Purchase | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'changed'): void;
}>();

const purchaseService = usePurchaseService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError } = useToast();

const isConfirming = ref(false);
const isCancelling = ref(false);
const actionError = ref<string | null>(null);
const confirmAccountId = ref('');
const confirmAccountLabel = ref<PurchaseAccountSummary | null>(null);

const canChange = computed(() => hasPermission(PERM_CHANGE));

const formatAmount = (value: string): string => {
  const num = Number(value);
  return Number.isFinite(num) ? num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : value;
};

watch(
  () => props.purchase,
  (purchase) => {
    actionError.value = null;
    confirmAccountId.value = purchase?.account ? String(purchase.account.id) : '';
    confirmAccountLabel.value = purchase?.account ?? null;
  },
  { immediate: true }
);

const handleConfirm = async () => {
  if (!props.purchase || isConfirming.value) return;
  if (!canChange.value) {
    actionError.value = 'Access denied. The change purchase permission is required.';
    return;
  }
  if (!confirmAccountId.value) {
    actionError.value = 'Select a funding account before confirming.';
    return;
  }
  isConfirming.value = true;
  actionError.value = null;
  try {
    await purchaseService.confirmPurchase(props.purchase.id, { account_id: Number(confirmAccountId.value) });
    toastSuccess('Purchase confirmed and posted.');
    emit('changed');
  } catch (err: unknown) {
    actionError.value = handleApiError(err, 'Failed to confirm purchase.');
  } finally {
    isConfirming.value = false;
  }
};

const handleCancel = async () => {
  if (!props.purchase || isCancelling.value) return;
  if (!canChange.value) {
    actionError.value = 'Access denied. The change purchase permission is required.';
    return;
  }
  isCancelling.value = true;
  actionError.value = null;
  try {
    await purchaseService.cancelPurchase(props.purchase.id);
    toastSuccess('Purchase cancelled.');
    emit('changed');
  } catch (err: unknown) {
    actionError.value = handleApiError(err, 'Failed to cancel purchase.');
  } finally {
    isCancelling.value = false;
  }
};
</script>

<template>
  <UiAdminModal :is-open="isOpen" max-width="max-w-xl" :show-close-button="false" @close="$emit('close')">
    <div v-if="isResolving && !purchase" class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground">
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading purchase...</p>
    </div>

    <div v-else-if="purchase" class="w-full relative overflow-hidden flex flex-col cursor-default">
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Accounting</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5 font-mono">
            {{ purchase.invoice_number || `#${purchase.id}` }}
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
        <div v-if="actionError" role="alert" class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive">
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ actionError }}</p>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Date</p>
            <p class="font-semibold text-foreground mt-0.5">{{ purchase.purchase_date }}</p>
          </div>
          <div>
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Status</p>
            <p class="mt-0.5"><UiBadge :variant="STATUS_VARIANT[purchase.status] || 'secondary'">{{ purchase.status.charAt(0) + purchase.status.slice(1).toLowerCase() }}</UiBadge></p>
          </div>
          <div class="col-span-2">
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Supplier</p>
            <p class="font-semibold text-foreground mt-0.5 truncate">{{ purchase.supplier.name }}</p>
          </div>
          <div class="col-span-2">
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Funding Account</p>
            <p class="font-semibold text-foreground mt-0.5 truncate">
              {{ purchase.account ? `${purchase.account.code || '—'} - ${purchase.account.name}` : '—' }}
            </p>
          </div>
          <div class="col-span-2" v-if="purchase.accounting_transaction">
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Posted Transaction</p>
            <NuxtLink
              :to="`/admin/accounting/transactions?modal=view&id=${purchase.accounting_transaction.id}`"
              class="font-semibold text-primary mt-0.5 inline-flex items-center gap-1 hover:underline"
            >
              {{ purchase.accounting_transaction.transaction_no }}
              <ExternalLink class="w-3 h-3" />
            </NuxtLink>
          </div>
          <div class="col-span-2" v-if="purchase.cancellation_transaction">
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Cancellation Transaction</p>
            <NuxtLink
              :to="`/admin/accounting/transactions?modal=view&id=${purchase.cancellation_transaction.id}`"
              class="font-semibold text-primary mt-0.5 inline-flex items-center gap-1 hover:underline"
            >
              {{ purchase.cancellation_transaction.transaction_no }}
              <ExternalLink class="w-3 h-3" />
            </NuxtLink>
          </div>
        </div>

        <p v-if="purchase.notes" class="text-xs text-muted-foreground border-l-2 border-border pl-3">
          {{ purchase.notes }}
        </p>

        <div>
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground mb-1.5">Items</p>
          <div class="border border-border rounded-xl overflow-hidden divide-y divide-border">
            <div v-for="item in purchase.items" :key="item.id" class="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
              <div class="min-w-0">
                <p class="font-semibold text-foreground truncate">{{ item.product_variant.sku }} - {{ item.product_variant.product }}</p>
                <p class="text-[11px] text-muted-foreground truncate">{{ item.quantity }} × {{ formatAmount(item.unit_cost) }}</p>
              </div>
              <span class="shrink-0 font-mono font-bold text-foreground">{{ formatAmount(item.line_total) }}</span>
            </div>
          </div>
          <div class="mt-2 space-y-1 px-3.5 py-2.5 bg-muted/30 border border-border rounded-xl text-xs">
            <div class="flex items-center justify-between text-muted-foreground">
              <span>Subtotal</span><span class="font-mono">{{ formatAmount(purchase.subtotal_amount) }}</span>
            </div>
            <div class="flex items-center justify-between text-muted-foreground">
              <span>Discount</span><span class="font-mono">-{{ formatAmount(purchase.discount_amount) }}</span>
            </div>
            <div class="flex items-center justify-between text-muted-foreground">
              <span>Tax</span><span class="font-mono">+{{ formatAmount(purchase.tax_amount) }}</span>
            </div>
            <div class="flex items-center justify-between font-bold text-foreground pt-1 border-t border-border">
              <span>Total</span><span class="font-mono">{{ formatAmount(purchase.total_amount) }}</span>
            </div>
          </div>
        </div>

        <div v-if="purchase.status === 'DRAFT' && canChange" class="space-y-2">
          <label class="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Confirm with Funding Account
          </label>
          <ChartOfAccountPicker v-model="confirmAccountId" :label="confirmAccountLabel" />
        </div>
      </div>

      <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
        <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" @click="$emit('close')">
          Close
        </UiButton>
        <UiButton
          v-if="purchase.status === 'DRAFT' && canChange"
          type="button"
          variant="primary"
          class="rounded-xl h-9 px-5 gap-2 font-bold text-xs"
          :disabled="isConfirming"
          @click="handleConfirm"
        >
          <Loader2 v-if="isConfirming" class="w-3.5 h-3.5 animate-spin" />
          <CheckCircle2 v-else class="w-3.5 h-3.5" />
          <span>{{ isConfirming ? 'Confirming...' : 'Confirm Purchase' }}</span>
        </UiButton>
        <UiButton
          v-if="purchase.status === 'CONFIRMED' && canChange"
          type="button"
          variant="destructive"
          class="rounded-xl h-9 px-5 gap-2 font-bold text-xs"
          :disabled="isCancelling"
          @click="handleCancel"
        >
          <Loader2 v-if="isCancelling" class="w-3.5 h-3.5 animate-spin" />
          <Ban v-else class="w-3.5 h-3.5" />
          <span>{{ isCancelling ? 'Cancelling...' : 'Cancel Purchase' }}</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
