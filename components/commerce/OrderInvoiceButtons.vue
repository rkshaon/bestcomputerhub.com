<!-- File: /components/commerce/OrderInvoiceButtons.vue -->
<script setup lang="ts">
// Download / print the backend-generated invoice (or order summary) of one order.
// `full` shows both buttons; `compact` shows a single download control sized for lists.
import { computed, ref } from 'vue';
import { Download, Eye, Loader2, Printer } from 'lucide-vue-next';
import OrderInvoicePreviewModal from '@/components/commerce/OrderInvoicePreviewModal.vue';
import { useOrderInvoice } from '@/composables/useOrderInvoice';
import { getOrderInvoiceLabel, type OrderInvoiceScope } from '@/utils/orderInvoice';
import type { Order } from '@/types/order';

const props = withDefaults(
  defineProps<{
    order: Pick<Order, 'id' | 'orderNumber' | 'status'>;
    scope: OrderInvoiceScope;
    variant?: 'full' | 'compact' | 'icon';
  }>(),
  { variant: 'full' }
);

const { busyOrderId, download, print } = useOrderInvoice(props.scope);
const busy = computed(() => busyOrderId.value === props.order.id);
const documentName = computed(() => getOrderInvoiceLabel(props.order.status));
const downloadLabel = computed(() => `Download ${documentName.value}`);
const isPreviewOpen = ref(false);
</script>

<template>
  <div v-if="variant === 'full'" class="flex flex-wrap gap-2">
    <button
      type="button"
      class="inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold hover:border-primary/40 hover:text-primary transition-colors"
      @click="isPreviewOpen = true"
    >
      <Eye class="w-4 h-4" />
      View {{ documentName }}
    </button>
    <button
      type="button"
      class="inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold hover:border-primary/40 hover:text-primary transition-colors disabled:opacity-50"
      :disabled="busy"
      @click="download(order)"
    >
      <Loader2 v-if="busy" class="w-4 h-4 animate-spin" />
      <Download v-else class="w-4 h-4" />
      {{ downloadLabel }}
    </button>
    <button
      type="button"
      class="inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold hover:border-primary/40 hover:text-primary transition-colors disabled:opacity-50"
      :disabled="busy"
      @click="print(order)"
    >
      <Printer class="w-4 h-4" />
      Print
    </button>
    <OrderInvoicePreviewModal :is-open="isPreviewOpen" :order="order" :scope="scope" @close="isPreviewOpen = false" />
  </div>

  <button
    v-else-if="variant === 'icon'"
    type="button"
    class="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors disabled:opacity-50"
    :title="downloadLabel"
    :aria-label="downloadLabel"
    :disabled="busy"
    @click.stop="download(order)"
  >
    <Loader2 v-if="busy" class="w-4 h-4 animate-spin" />
    <Download v-else class="w-4 h-4" />
  </button>

  <button
    v-else
    type="button"
    class="inline-flex items-center justify-center rounded-full text-xs font-bold gap-1.5 px-4 py-2 border hover:border-primary/40 hover:text-primary transition-colors disabled:opacity-50"
    :disabled="busy"
    @click="download(order)"
  >
    <Loader2 v-if="busy" class="w-3 h-3 animate-spin" />
    <Download v-else class="w-3 h-3" />
    {{ downloadLabel }}
  </button>
</template>
