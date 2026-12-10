<!-- File: /components/commerce/OrderDetailView.vue -->
<script setup lang="ts">
import { 
  Truck, 
  CheckCircle2, 
  Clock, 
  CreditCard,
  MapPin,
  Package,
  AlertCircle,
  RefreshCcw
} from 'lucide-vue-next';
import { formatCurrency, cn, decodeHtmlEntities } from '@/utils';
import type { Order, OrderItem, OrderShippingAddress } from '@/types/order';

const props = defineProps<{
  order: Order;
}>();

const getProductUrl = (item: OrderItem): string | null => {
  const rawSlug = item.product?.slug;
  if (typeof rawSlug !== 'string') return null;
  const cleanSlug = rawSlug.trim().replace(/^\/+|\/+$/g, '');
  return cleanSlug ? `/product/${cleanSlug}/` : null;
};

defineEmits<{
  (e: 'cancel'): void;
}>();

const statusConfig = {
  pending: { icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', label: 'Awaiting Confirmation' },
  confirmed: { icon: CheckCircle2, color: 'text-sky-600', bg: 'bg-sky-50', label: 'Confirmed' },
  processing: { icon: Package, color: 'text-blue-600', bg: 'bg-blue-50', label: 'Processing' },
  packaged: { icon: Package, color: 'text-blue-600', bg: 'bg-blue-50', label: 'Packaged' },
  shipped: { icon: Truck, color: 'text-indigo-600', bg: 'bg-indigo-50', label: 'In Transit' },
  out_of_delivery: { icon: Truck, color: 'text-indigo-600', bg: 'bg-indigo-50', label: 'Out for Delivery' },
  delivered: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', label: 'Delivered' },
  returned: { icon: RefreshCcw, color: 'text-orange-600', bg: 'bg-orange-50', label: 'Returned' },
  cancelled: { icon: AlertCircle, color: 'text-rose-600', bg: 'bg-rose-50', label: 'Cancelled' },
  refunded: { icon: CreditCard, color: 'text-slate-600', bg: 'bg-slate-50', label: 'Refunded' },
};

/** Name, company, street lines, city/state/postcode, country: blank parts left out. */
const addressLines = (address: OrderShippingAddress): string[] =>
  [
    [address.firstName, address.lastName].filter(Boolean).join(' '),
    address.company,
    address.street,
    address.street2,
    [[address.city, address.state].filter(Boolean).join(', '), address.zipCode].filter(Boolean).join(' '),
    address.country
  ].filter((line): line is string => Boolean(line && line.trim()));

const currentStatus = computed(() => {
  const st = props.order?.status || 'pending';
  return statusConfig[st as keyof typeof statusConfig] || statusConfig.pending;
});
</script>

<template>
  <div class="space-y-8" v-if="order">
    <div :class="cn('p-6 rounded-[2rem] border flex items-center justify-between', currentStatus.bg, currentStatus.bg.includes('dark:') ? '' : 'dark:bg-slate-900')">
      <div class="flex items-center gap-5">
        <div :class="cn('w-12 h-12 rounded-2xl flex items-center justify-center bg-white')">
          <component :is="currentStatus.icon" :class="cn('w-6 h-6', currentStatus.color)" />
        </div>
        <div>
          <p class="text-[10px] font-bold uppercase tracking-widest opacity-60">Status</p>
          <h3 :class="cn('text-xl font-display font-black', currentStatus.color)">
            {{ currentStatus.label }}
          </h3>
        </div>
      </div>
    </div>

    <div class="bg-card border rounded-[2rem] p-8 shadow-sm space-y-6">
      <h3 class="text-lg font-bold border-b pb-4">Order Items</h3>
      <div v-for="item in (order.items || [])" :key="item.id" class="flex gap-4">
        <div class="w-16 h-16 rounded-lg bg-muted flex items-center justify-center overflow-hidden">
          <Package class="w-6 h-6 text-muted-foreground" />
        </div>
        <div class="flex-grow">
          <p class="font-bold text-sm">
            <NuxtLink
              v-if="getProductUrl(item)"
              :to="getProductUrl(item)!"
              class="hover:text-primary hover:underline transition-colors"
            >
              {{ decodeHtmlEntities(item.product?.name || 'Product') }}
            </NuxtLink>
            <template v-else>
              {{ decodeHtmlEntities(item.product?.name || 'Product') }}
            </template>
          </p>
          <p class="text-xs text-muted-foreground">SKU: {{ item.sku || 'N/A' }} | Qty: {{ item.quantity }}</p>
        </div>
        <div class="text-right">
          <p class="font-bold text-sm">{{ formatCurrency(item.lineTotal || 0) }}</p>
          <p class="text-[10px] text-muted-foreground">@ {{ formatCurrency(item.price || 0) }}</p>
        </div>
      </div>
      <div class="space-y-2 pt-4 border-t text-sm">
        <div class="flex justify-between text-muted-foreground"><p>Subtotal</p><p>{{ formatCurrency(order.subtotal || 0) }}</p></div>
        <div class="flex justify-between text-muted-foreground"><p>Shipping</p><p>{{ formatCurrency(order.shippingCharge || 0) }}</p></div>
        <div class="flex justify-between text-muted-foreground"><p>Discount</p><p>-{{ formatCurrency(order.discountTotal || 0) }}</p></div>
        <div class="flex justify-between text-muted-foreground"><p>Tax</p><p>{{ formatCurrency(order.taxTotal || 0) }}</p></div>
        <div class="flex justify-between font-black text-lg pt-2"><p>Grand Total</p><p>{{ formatCurrency(order.totalAmount || 0) }}</p></div>
      </div>
    </div>

    <!-- Shipping and billing addresses -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
      <section class="bg-card border rounded-[2rem] p-8 shadow-sm space-y-4" aria-labelledby="order-shipping-address">
        <h3 id="order-shipping-address" class="text-lg font-bold">Shipping Address</h3>
        <address v-if="order.shippingAddress" class="not-italic text-sm text-muted-foreground space-y-0.5">
          <p v-for="(line, index) in addressLines(order.shippingAddress)" :key="index" :class="index === 0 ? 'font-bold text-foreground' : ''">{{ line }}</p>
          <p v-if="order.shippingAddress.phone" class="pt-2">
            <a :href="`tel:${order.shippingAddress.phone}`" class="font-bold text-sky-600 hover:underline">{{ order.shippingAddress.phone }}</a>
          </p>
        </address>
        <p v-else class="text-sm text-muted-foreground">No shipping address on this order.</p>
        <p class="text-sm font-bold pt-2">Shipping Method: <span class="font-normal">{{ order.shippingMethod?.name || 'Not set' }}</span></p>
      </section>

      <section class="bg-card border rounded-[2rem] p-8 shadow-sm space-y-4" aria-labelledby="order-billing-address">
        <h3 id="order-billing-address" class="text-lg font-bold">Billing Address</h3>
        <address v-if="order.billingAddress" class="not-italic text-sm text-muted-foreground space-y-0.5">
          <p v-for="(line, index) in addressLines(order.billingAddress)" :key="index" :class="index === 0 ? 'font-bold text-foreground' : ''">{{ line }}</p>
          <p v-if="order.billingAddress.phone" class="pt-2">
            <a :href="`tel:${order.billingAddress.phone}`" class="font-bold text-sky-600 hover:underline">{{ order.billingAddress.phone }}</a>
          </p>
        </address>
        <!-- Orders placed before billing addresses were stored billed to the shipping address. -->
        <p v-else-if="order.shippingAddress" class="text-sm text-muted-foreground">Same as shipping address.</p>
        <p v-else class="text-sm text-muted-foreground">No billing address on this order.</p>
      </section>
    </div>

    <!-- Customer details -->
    <section class="bg-card border rounded-[2rem] p-8 shadow-sm space-y-4" aria-labelledby="order-customer-details">
      <h3 id="order-customer-details" class="text-lg font-bold">Customer Details</h3>
      <div class="text-sm space-y-2">
        <p><span class="text-muted-foreground">Name:</span> <span class="font-bold">{{ order.customerName || 'Guest' }}</span></p>
        <p v-if="order.customerEmail"><span class="text-muted-foreground">Email:</span> <a :href="`mailto:${order.customerEmail}`" class="font-bold text-sky-600 hover:underline">{{ order.customerEmail }}</a></p>
        <p v-if="order.customerPhone"><span class="text-muted-foreground">Phone:</span> <a :href="`tel:${order.customerPhone}`" class="font-bold text-sky-600 hover:underline">{{ order.customerPhone }}</a></p>
        <p v-if="order.customerType"><span class="text-muted-foreground">Type:</span> <span class="font-bold">{{ order.customerType }}</span></p>
        <p><span class="text-muted-foreground">Customer ID:</span> <span class="font-mono">{{ order.customerId || 'N/A' }}</span></p>
        <p v-if="order.customerStatus"><span class="text-muted-foreground">Status:</span> <span class="font-bold">{{ order.customerStatus }}</span></p>
        <p v-if="order.customerNotes" class="text-xs text-muted-foreground mt-2 italic">Note: {{ order.customerNotes }}</p>
      </div>
    </section>

    <section class="bg-card border rounded-[2rem] p-8 shadow-sm space-y-4" aria-labelledby="order-payment">
      <h3 id="order-payment" class="text-lg font-bold">Payment Information</h3>
      <p class="text-sm font-bold text-muted-foreground">Status: <span class="text-foreground uppercase">{{ order.paymentStatus }}</span></p>
    </section>

    <div v-if="order.accounting" class="bg-card border rounded-[2rem] p-8 shadow-sm space-y-4">
        <h3 class="text-lg font-bold">Accounting Information</h3>
        <div class="grid grid-cols-2 gap-4 text-sm">
            <div>
                <p class="text-muted-foreground">Account Name</p>
                <p class="font-bold">{{ order.accounting.account.name }}</p>
            </div>
            <div>
                <p class="text-muted-foreground">Account Type</p>
                <p class="font-bold">{{ order.accounting.account.type }}</p>
            </div>
            <div>
                <p class="text-muted-foreground">Transaction No.</p>
                <p class="font-bold font-mono">{{ order.accounting.transaction.no }}</p>
            </div>
            <div>
                <p class="text-muted-foreground">Status</p>
                <p class="font-bold">{{ order.accounting.transaction.status }}</p>
            </div>
             <div class="col-span-2">
                <p class="text-muted-foreground">Reference</p>
                <p class="font-bold">{{ order.accounting.transaction.reference }}</p>
            </div>
        </div>
    </div>
  </div>
</template>
