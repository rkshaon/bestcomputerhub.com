<!-- File: /components/admin/customers/AdminCustomerOrdersTab.vue -->
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import { formatCurrency } from '@/utils';
import { getOrderStatusBadgeMeta } from '@/utils/order';
import { useSalesService } from '@/composables/useSalesService';
import { extractErrorMessage } from '@/composables/useToast';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import type { Order } from '@/types/order';

/** Orders tab: the customer's orders from GET /api/v1/sales/?customer={id}. */
const props = defineProps<{ customerId: number | string }>();

const PAGE_SIZE = 10;
const salesService = useSalesService();
const orders = ref<Order[]>([]);
const count = ref(0);
const page = ref(1);
const isLoading = ref(false);
const error = ref<string | null>(null);

const load = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    const data = await salesService.getSales({ customer: props.customerId, page: page.value, page_size: PAGE_SIZE });
    orders.value = data.results;
    count.value = data.count;
  } catch (err) {
    error.value = extractErrorMessage(err, "This customer's orders could not be loaded.");
  } finally {
    isLoading.value = false;
  }
};

const changePage = (value: number) => {
  page.value = value;
  load();
};

const formatDate = (value: string): string => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

onMounted(load);
</script>

<template>
  <div>
    <div v-if="isLoading && orders.length === 0" class="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
      <Loader2 class="w-4 h-4 animate-spin text-primary" aria-hidden="true" /> Loading orders...
    </div>
    <div v-else-if="error" class="m-5 p-4 rounded-xl border border-destructive/30 bg-destructive/5 text-sm" role="alert">
      <p class="font-medium">{{ error }}</p>
      <button type="button" class="mt-2 text-xs font-bold text-primary hover:underline" @click="load">Try again</button>
    </div>
    <p v-else-if="orders.length === 0" class="py-12 text-center text-sm text-muted-foreground">This customer has no orders yet.</p>
    <template v-else>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
              <th scope="col" class="px-5 py-3">Order</th>
              <th scope="col" class="px-5 py-3">Date</th>
              <th scope="col" class="px-5 py-3">Status</th>
              <th scope="col" class="px-5 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-for="order in orders" :key="order.id" class="hover:bg-muted/40">
              <td class="px-5 py-3">
                <NuxtLink :to="`/admin/orders/${order.id}`" class="font-semibold text-primary hover:underline">{{ order.orderNumber }}</NuxtLink>
              </td>
              <td class="px-5 py-3 text-muted-foreground whitespace-nowrap">{{ formatDate(order.createdAt) }}</td>
              <td class="px-5 py-3">
                <UiBadge :variant="getOrderStatusBadgeMeta(order.status).variant">{{ getOrderStatusBadgeMeta(order.status).label }}</UiBadge>
              </td>
              <td class="px-5 py-3 text-right font-semibold whitespace-nowrap">{{ formatCurrency(order.totalAmount) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPagination
        v-if="count > PAGE_SIZE"
        :current-page="page"
        :total-pages="Math.ceil(count / PAGE_SIZE)"
        :total-count="count"
        :items-per-page="PAGE_SIZE"
        item-label="orders"
        @update:current-page="changePage"
      />
    </template>
  </div>
</template>
