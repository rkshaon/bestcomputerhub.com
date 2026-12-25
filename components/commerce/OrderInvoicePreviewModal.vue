<!-- File: /components/commerce/OrderInvoicePreviewModal.vue -->
<script setup lang="ts">
// Previews the backend-generated invoice (or order summary) PDF in a modal, with Download and Print.
// The PDF is fetched once when the modal opens and reused by all three actions.
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import { AlertCircle, Download, ExternalLink, Loader2, Printer, RefreshCw } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import { useOrderInvoice } from '@/composables/useOrderInvoice';
import { extractErrorMessage } from '@/composables/useToast';
import { getOrderInvoiceLabel, type OrderDocument, type OrderInvoiceScope } from '@/utils/orderInvoice';
import type { Order } from '@/types/order';

const props = defineProps<{
  isOpen: boolean;
  order: Pick<Order, 'id' | 'orderNumber' | 'status'>;
  scope: OrderInvoiceScope;
  /** Which PDF to preview; defaults to the invoice (or order summary). */
  kind?: OrderDocument;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const { fetchPdf, downloadBlob, printBlob } = useOrderInvoice(props.scope, props.kind ?? 'invoice');

const blob = ref<Blob | null>(null);
const previewUrl = ref<string | null>(null);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);

const documentName = computed(() =>
  props.kind === 'packing-slip' ? 'packing slip' : getOrderInvoiceLabel(props.order.status)
);
const title = computed(() => {
  const name = documentName.value.replace(/^./, (c) => c.toUpperCase());
  return `${name} ${props.order.orderNumber ?? ''}`.trim();
});

const release = () => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = null;
  blob.value = null;
};

let requestId = 0;
const load = async () => {
  const current = ++requestId;
  release();
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const pdf = await fetchPdf(props.order);
    if (current !== requestId) return;
    blob.value = pdf;
    previewUrl.value = URL.createObjectURL(pdf);
  } catch (err: unknown) {
    if (current !== requestId) return;
    errorMsg.value = extractErrorMessage(err, 'Could not load the invoice. Please try again.');
  } finally {
    if (current === requestId) isLoading.value = false;
  }
};

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      load();
    } else {
      requestId++;
      release();
      errorMsg.value = null;
      isLoading.value = false;
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  requestId++;
  release();
});
</script>

<template>
  <UiAdminModal :is-open="isOpen" :title="title" max-width="max-w-4xl" @close="emit('close')">
    <div class="flex-1 min-h-0 bg-muted/30 p-3">
      <div v-if="isLoading" class="h-[70vh] flex items-center justify-center text-sm text-muted-foreground" role="status">
        <Loader2 class="w-5 h-5 animate-spin mr-2" /> Preparing {{ documentName.toLowerCase() }}...
      </div>

      <div v-else-if="errorMsg" class="h-[40vh] flex flex-col items-center justify-center gap-3 text-center px-6" role="alert">
        <AlertCircle class="w-6 h-6 text-destructive" />
        <p class="text-sm font-medium text-destructive">{{ errorMsg }}</p>
        <UiButton variant="outline" class="rounded-xl h-9 px-3.5 gap-1.5 text-xs font-bold" @click="load">
          <RefreshCw class="w-3.5 h-3.5" /> Try again
        </UiButton>
      </div>

      <iframe
        v-else-if="previewUrl"
        :src="previewUrl"
        :title="`${title} preview`"
        class="w-full h-[70vh] rounded-xl border border-border bg-white"
      />
    </div>

    <div class="px-6 py-4 border-t border-border flex flex-wrap items-center justify-end gap-2 shrink-0">
      <a
        v-if="previewUrl"
        :href="previewUrl"
        target="_blank"
        rel="noopener"
        class="mr-auto inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-primary"
      >
        <ExternalLink class="w-3.5 h-3.5" /> Open in new tab
      </a>
      <UiButton variant="outline" class="rounded-xl h-9 px-3.5 gap-1.5 text-xs font-bold" :disabled="!blob" @click="blob && printBlob(blob)">
        <Printer class="w-3.5 h-3.5" /> Print
      </UiButton>
      <UiButton class="rounded-xl h-9 px-3.5 gap-1.5 text-xs font-bold" :disabled="!blob" @click="blob && downloadBlob(blob, order)">
        <Download class="w-3.5 h-3.5" /> Download
      </UiButton>
    </div>
  </UiAdminModal>
</template>
