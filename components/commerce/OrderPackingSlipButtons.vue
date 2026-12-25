<!-- File: /components/commerce/OrderPackingSlipButtons.vue -->
<script setup lang="ts">
// Staff-only: view, print or download the backend-generated packing slip of one order.
import { computed, ref } from 'vue';
import { Download, Eye, Loader2, Printer } from 'lucide-vue-next';
import OrderInvoicePreviewModal from '@/components/commerce/OrderInvoicePreviewModal.vue';
import { useOrderInvoice } from '@/composables/useOrderInvoice';
import type { Order } from '@/types/order';

const props = defineProps<{
  order: Pick<Order, 'id' | 'orderNumber' | 'status'>;
}>();

const { busyOrderId, download, print } = useOrderInvoice('staff', 'packing-slip');
const busy = computed(() => busyOrderId.value === props.order.id);
const isPreviewOpen = ref(false);

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold hover:border-primary/40 hover:text-primary transition-colors disabled:opacity-50';
</script>

<template>
  <div class="space-y-2">
    <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Packing slip</p>
    <div class="flex flex-wrap gap-2">
      <button type="button" :class="buttonClass" @click="isPreviewOpen = true">
        <Eye class="w-4 h-4" /> View
      </button>
      <button type="button" :class="buttonClass" :disabled="busy" @click="print(order)">
        <Printer class="w-4 h-4" /> Print
      </button>
      <button type="button" :class="buttonClass" :disabled="busy" @click="download(order)">
        <Loader2 v-if="busy" class="w-4 h-4 animate-spin" />
        <Download v-else class="w-4 h-4" />
        Download
      </button>
    </div>
    <OrderInvoicePreviewModal
      :is-open="isPreviewOpen"
      :order="order"
      scope="staff"
      kind="packing-slip"
      @close="isPreviewOpen = false"
    />
  </div>
</template>
