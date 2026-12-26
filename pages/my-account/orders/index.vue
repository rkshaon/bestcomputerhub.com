<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useOrderService } from '@/composables/useOrderService';
import OrderInvoiceButtons from '@/components/commerce/OrderInvoiceButtons.vue';
import { formatCurrency, formatDate } from '@/utils';
import { getOrderStatusBadgeMeta } from '@/utils/order';
import {
  ORDER_LIST_PAGE_SIZE,
  filterOrdersByStatus,
  getOrderStatusFilterOptions,
  getPaymentStatusLabel,
  paginateOrders
} from '@/utils/orderList';
import UiPagination from '@/components/ui/UiPagination.vue';
import type { Order } from '@/types/order';
import { ArrowRight } from 'lucide-vue-next';

const orderService = useOrderService();
const orders = ref<Order[]>([]);
const isLoadingOrders = ref(false);

const fetchOrders = async () => {
  isLoadingOrders.value = true;
  try {
    const res = await orderService.getOrders();
    orders.value = res.results || [];
  } catch (err) {
    console.error('Failed to load order history.', err);
  } finally {
    isLoadingOrders.value = false;
  }
};

const statusFilter = ref('all');
const currentPage = ref(1);

const statusOptions = computed(() =>
  getOrderStatusFilterOptions(orders.value, (status) => getOrderStatusBadgeMeta(status).label)
);
const filteredOrders = computed(() => filterOrdersByStatus(orders.value, statusFilter.value));
const pageData = computed(() => paginateOrders(filteredOrders.value, currentPage.value));

// A new filter starts at the first page.
watch(statusFilter, () => {
  currentPage.value = 1;
});

onMounted(fetchOrders);
</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-500">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl sm:text-[26px] font-display font-bold">Recent Orders</h1>
      <select
        v-if="orders.length > 0"
        v-model="statusFilter"
        aria-label="Filter orders by status"
        class="h-9 rounded-full border bg-card px-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary/30"
      >
        <option v-for="option in statusOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>

    <div v-if="isLoadingOrders" class="py-12 text-center text-muted-foreground text-sm">
      Loading your order history...
    </div>
    <div v-else-if="orders.length === 0" class="py-12 text-center text-muted-foreground text-sm bg-card border rounded-[2rem]">
      You haven't placed any orders yet.
    </div>
    <div v-else-if="filteredOrders.length === 0" class="py-12 text-center text-muted-foreground text-sm bg-card border rounded-[2rem]">
      No orders with this status.
    </div>
    <div v-else class="grid grid-cols-1 gap-4">
      <div 
        v-for="order in pageData.items" 
        :key="order.id"
        class="bg-card border rounded-[2rem] p-6 hover:border-primary/40 transition-colors group"
      >
        <div class="flex flex-col md:flex-row gap-6">
          <div class="w-full md:w-24 h-24 bg-muted rounded-2xl overflow-hidden shrink-0">
            <img v-if="order.items?.length > 0 && order.items[0]?.product" :src="order.items[0].product.images?.[0]" :alt="order.items[0].product?.name || 'Product'" class="w-full h-full object-cover" />
          </div>
          
          <div class="flex-grow space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div class="space-y-1">
                <p class="text-xs font-bold text-muted-foreground uppercase tracking-widest">{{ order.orderNumber }}</p>
                <p class="font-bold">Ordered on {{ formatDate(order.createdAt) }}</p>
              </div>
              
              <div class="flex items-center gap-6">
                <div class="text-right">
                  <p class="text-xs text-muted-foreground font-bold uppercase tracking-tight">Total Value</p>
                  <p class="text-lg font-bold">{{ formatCurrency(order.totalAmount) }}</p>
                </div>
                <div class="flex flex-col items-end gap-1.5">
                  <UiBadge :variant="getOrderStatusBadgeMeta(order.status).variant" size="sm">
                    {{ getOrderStatusBadgeMeta(order.status).label }}
                  </UiBadge>
                  <UiBadge :variant="order.paymentStatus === 'unpaid' ? 'ghost' : 'success'">
                    {{ getPaymentStatusLabel(order.paymentStatus) }}
                  </UiBadge>
                </div>
              </div>
            </div>

            <div class="flex items-center justify-between pt-4 border-t">
              <p class="text-sm text-muted-foreground">{{ order.itemCount ?? order.items?.length ?? 0 }} items in this package</p>
              <div class="flex items-center gap-2">
                <OrderInvoiceButtons :order="order" scope="customer" variant="compact" />
                <NuxtLink :to="`/my-account/orders/${order.id}`" class="inline-flex items-center justify-center rounded-full text-xs font-bold gap-1.5 px-4 py-2 hover:bg-muted transition-colors">
                    View Details <ArrowRight class="w-3 h-3" />
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <UiPagination
      v-if="pageData.totalPages > 1"
      v-model:current-page="currentPage"
      :total-pages="pageData.totalPages"
      :total-count="filteredOrders.length"
      :items-per-page="ORDER_LIST_PAGE_SIZE"
      item-label="orders"
      variant="card"
    />
  </div>
</template>
