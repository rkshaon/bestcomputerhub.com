<!-- File: /features/admin/dashboard/components/DashboardRecentOrdersCard.vue -->
<script setup lang="ts">
import { Receipt, ArrowRight } from 'lucide-vue-next';
import { formatCurrency, decodeHtmlEntities } from '@/utils';
import { toMoney, getOrderStatusBadgeMeta } from '@/utils/order';
import type { RecentOrder, RecentOrderItem } from '@/types';
import UiCard from '@/components/ui/UiCard.vue';
import DashboardPanelError from '@/features/admin/dashboard/components/DashboardPanelError.vue';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';

defineProps<{
  recentOrders: RecentOrder[];
  isLoading: boolean;
  error: string | null;
}>();

defineEmits<{
  (e: 'retry'): void;
}>();

const MAX_VISIBLE_RECENT_ORDER_ITEMS = 2;

const getRecentOrderItems = (order: RecentOrder): RecentOrderItem[] =>
  Array.isArray(order?.items) ? order.items : [];

const getVisibleRecentOrderItems = (order: RecentOrder): RecentOrderItem[] =>
  getRecentOrderItems(order).slice(0, MAX_VISIBLE_RECENT_ORDER_ITEMS);

const getRemainingRecentOrderItemsCount = (order: RecentOrder): number =>
  Math.max(0, getRecentOrderItems(order).length - MAX_VISIBLE_RECENT_ORDER_ITEMS);

const getRemainingRecentOrderItemsTooltip = (order: RecentOrder): string =>
  getRecentOrderItems(order)
    .slice(MAX_VISIBLE_RECENT_ORDER_ITEMS)
    .map((item) => decodeHtmlEntities(item?.name) || 'Unnamed Product')
    .join(', ');

const getRecentOrderItemUrl = (item: RecentOrderItem): string | null => {
  if (typeof item?.slug !== 'string') return null;
  const cleanSlug = item.slug.trim().replace(/^\/+|\/+$/g, '');
  return cleanSlug ? `/product/${cleanSlug}/` : null;
};

const recentOrdersColumns: UiTableColumn<RecentOrder>[] = [
  {
    key: 'invoice_number',
    label: 'Invoice',
    headerClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap',
    cellClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap'
  },
  {
    key: 'customer_name',
    label: 'Customer',
    headerClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap',
    cellClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap'
  },
  {
    key: 'items',
    label: 'Items',
    wrap: true,
    headerClass: '!px-2.5 !py-2.5 xl:!px-3',
    cellClass: '!px-2.5 !py-2.5 xl:!px-3 min-w-[160px] max-w-[260px]'
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap',
    cellClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap'
  },
  {
    key: 'total',
    label: 'Total',
    align: 'right',
    headerClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap',
    cellClass: '!px-2.5 !py-2.5 xl:!px-3 text-right whitespace-nowrap'
  }
];
</script>

<template>
  <UiCard class="lg:col-span-8 min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3.5">
      <div>
        <h3 class="text-base font-display font-bold">Recent Orders</h3>
        <p class="text-xs text-muted-foreground mt-0.5">
          <template v-if="isLoading">
            Loading latest customer orders...
          </template>
          <template v-else>
            Latest orders across the store
          </template>
        </p>
      </div>
      <NuxtLink
        to="/admin/orders/"
        class="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline underline-offset-4 self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm shrink-0"
      >
        <span>View All Orders</span>
        <ArrowRight class="w-3.5 h-3.5" aria-hidden="true" />
      </NuxtLink>
    </div>

    <!-- Independent Recent Orders Error State with Retry -->
    <DashboardPanelError
      v-if="error"
      :message="error"
      min-height-class="min-h-[180px]"
      :disabled="isLoading"
      :spinning="isLoading"
      @retry="$emit('retry')"
    />

    <template v-else>
      <!-- Tablet & Desktop Compact Table -->
      <div class="hidden md:block flex-1 min-w-0">
        <UiTable
          :columns="recentOrdersColumns"
          :data="recentOrders"
          key-field="invoice_number"
          :loading="isLoading"
          :loading-rows="5"
          :hoverable="true"
          wrapper-class="bg-transparent dark:bg-transparent border-0 shadow-none rounded-none"
        >
          <template #cell-invoice_number="{ item }">
            <span class="font-mono text-xs font-bold text-foreground tracking-tight">
              {{ item.invoice_number || '—' }}
            </span>
          </template>

          <template #cell-customer_name="{ item }">
            <span class="text-xs sm:text-sm font-semibold text-foreground">
              {{ item.customer_name?.trim() ? decodeHtmlEntities(item.customer_name.trim()) : 'Guest Customer' }}
            </span>
          </template>

          <template #cell-items="{ item }">
            <span v-if="getRecentOrderItems(item).length === 0" class="text-xs text-muted-foreground italic">
              No items
            </span>
            <div v-else class="flex flex-col gap-0.5 min-w-0">
              <template
                v-for="(orderItem, itemIdx) in getVisibleRecentOrderItems(item)"
                :key="`${item.invoice_number}-item-${orderItem.id ?? itemIdx}-${itemIdx}`"
              >
                <NuxtLink
                  v-if="getRecentOrderItemUrl(orderItem)"
                  :to="getRecentOrderItemUrl(orderItem)!"
                  class="text-xs font-medium text-foreground hover:text-primary hover:underline underline-offset-4 truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm transition-colors"
                >
                  {{ decodeHtmlEntities(orderItem.name) || 'Unnamed Product' }}
                </NuxtLink>
                <span
                  v-else
                  class="text-xs font-medium text-foreground truncate"
                >
                  {{ decodeHtmlEntities(orderItem.name) || 'Unnamed Product' }}
                </span>
              </template>
              <span
                v-if="getRemainingRecentOrderItemsCount(item) > 0"
                class="inline-flex items-center self-start text-[11px] font-semibold text-muted-foreground"
                :title="getRemainingRecentOrderItemsTooltip(item)"
              >
                +{{ getRemainingRecentOrderItemsCount(item) }} more
              </span>
            </div>
          </template>

          <template #cell-status="{ item }">
            <UiBadge :variant="getOrderStatusBadgeMeta(item.status).variant" size="xs">
              {{ getOrderStatusBadgeMeta(item.status).label }}
            </UiBadge>
          </template>

          <template #cell-total="{ item }">
            <span class="text-xs sm:text-sm font-display font-extrabold text-foreground tabular-nums">
              {{ formatCurrency(toMoney(item.total)) }}
            </span>
          </template>

          <template #empty>
            <div class="flex flex-col items-center justify-center text-center py-2">
              <Receipt class="w-8 h-8 text-muted-foreground/50 mb-2 stroke-[1.5]" aria-hidden="true" />
              <p class="text-xs font-bold text-foreground">No recent orders yet.</p>
              <p class="text-xs text-muted-foreground mt-1">
                Latest store orders will appear here once placed.
              </p>
            </div>
          </template>
        </UiTable>
      </div>

      <!-- Mobile Compact Stacked List (no page-level horizontal overflow) -->
      <div class="md:hidden flex-1 min-w-0">
        <div v-if="isLoading" class="divide-y divide-border/70 animate-pulse">
          <div v-for="i in 4" :key="`recent-order-skeleton-${i}`" class="py-3 first:pt-1 last:pb-1 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <div class="h-3.5 w-32 rounded bg-muted"></div>
              <div class="h-5 w-16 rounded-full bg-muted"></div>
            </div>
            <div class="flex items-center justify-between gap-2">
              <div class="h-3.5 w-24 rounded bg-muted"></div>
              <div class="h-4 w-20 rounded bg-muted"></div>
            </div>
            <div class="h-3 w-44 rounded bg-muted"></div>
          </div>
        </div>

        <div
          v-else-if="recentOrders.length === 0"
          class="flex flex-col items-center justify-center text-center py-8"
        >
          <Receipt class="w-8 h-8 text-muted-foreground/50 mb-2 stroke-[1.5]" aria-hidden="true" />
          <p class="text-xs font-bold text-foreground">No recent orders yet.</p>
          <p class="text-xs text-muted-foreground mt-1">
            Latest store orders will appear here once placed.
          </p>
        </div>

        <div v-else class="divide-y divide-border/70">
          <div
            v-for="(order, index) in recentOrders"
            :key="order.invoice_number || `mobile-recent-order-${index}`"
            class="py-3 first:pt-1 last:pb-1 space-y-1.5"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-xs font-bold text-foreground tracking-tight break-all min-w-0">
                {{ order.invoice_number || '—' }}
              </span>
              <UiBadge
                :variant="getOrderStatusBadgeMeta(order.status).variant"
                size="xs"
                class="shrink-0"
              >
                {{ getOrderStatusBadgeMeta(order.status).label }}
              </UiBadge>
            </div>

            <div class="flex items-baseline justify-between gap-3">
              <span class="text-xs font-semibold text-foreground truncate min-w-0">
                {{ order.customer_name?.trim() ? decodeHtmlEntities(order.customer_name.trim()) : 'Guest Customer' }}
              </span>
              <span class="text-sm font-display font-extrabold text-foreground tabular-nums shrink-0">
                {{ formatCurrency(toMoney(order.total)) }}
              </span>
            </div>

            <div class="flex flex-col gap-0.5 min-w-0">
              <span v-if="getRecentOrderItems(order).length === 0" class="text-xs text-muted-foreground italic">
                No items
              </span>
              <template v-else>
                <template
                  v-for="(orderItem, itemIdx) in getVisibleRecentOrderItems(order)"
                  :key="`mobile-${order.invoice_number}-item-${orderItem.id ?? itemIdx}-${itemIdx}`"
                >
                  <NuxtLink
                    v-if="getRecentOrderItemUrl(orderItem)"
                    :to="getRecentOrderItemUrl(orderItem)!"
                    class="text-xs text-muted-foreground hover:text-primary hover:underline underline-offset-4 truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm transition-colors"
                  >
                    {{ decodeHtmlEntities(orderItem.name) || 'Unnamed Product' }}
                  </NuxtLink>
                  <span v-else class="text-xs text-muted-foreground truncate">
                    {{ decodeHtmlEntities(orderItem.name) || 'Unnamed Product' }}
                  </span>
                </template>
                <span
                  v-if="getRemainingRecentOrderItemsCount(order) > 0"
                  class="inline-flex items-center self-start text-[11px] font-semibold text-muted-foreground"
                  :title="getRemainingRecentOrderItemsTooltip(order)"
                >
                  +{{ getRemainingRecentOrderItemsCount(order) }} more
                </span>
              </template>
            </div>
          </div>
        </div>
      </div>

      <div
        v-if="!isLoading && recentOrders.length > 0"
        class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border"
      >
        <span>
          Showing {{ recentOrders.length }} recent {{ recentOrders.length === 1 ? 'order' : 'orders' }}
        </span>
        <span>Live store snapshot</span>
      </div>
    </template>
  </UiCard>
</template>
