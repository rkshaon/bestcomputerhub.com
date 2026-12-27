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
import { formatCurrency, formatDate, cn, decodeHtmlEntities } from '@/utils';
import { canCustomerCancelOrder, getOrderProgress, getPaymentMethodLabel } from '@/utils/order';
import type { Order, OrderItem, OrderShippingAddress } from '@/types/order';

const props = withDefaults(
  defineProps<{
    order: Order;
    /** Admin view: also shows customer internals and accounting. The customer page leaves it off. */
    staff?: boolean;
  }>(),
  { staff: false }
);

const getProductUrl = (item: OrderItem): string | null => {
  const rawSlug = item.product?.slug;
  if (typeof rawSlug !== 'string') return null;
  const cleanSlug = rawSlug.trim().replace(/^\/+|\/+$/g, '');
  return cleanSlug ? `/product/${cleanSlug}/` : null;
};

const emit = defineEmits<{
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

const progress = computed(() => getOrderProgress(props.order?.status));
const canCancel = computed(() => !props.staff && canCustomerCancelOrder(props.order?.status));
const paymentMethod = computed(() => getPaymentMethodLabel(props.order?.paymentMethodCode));

const currentStatus = computed(() => {
  const st = props.order?.status || 'pending';
  return statusConfig[st as keyof typeof statusConfig] || statusConfig.pending;
});
</script>

<template>
  <div class="space-y-8" v-if="order">
    <div :class="cn('p-6 rounded-[2rem] border space-y-6', currentStatus.bg, currentStatus.bg.includes('dark:') ? '' : 'dark:bg-slate-900')">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-5">
          <div :class="cn('w-12 h-12 rounded-2xl flex items-center justify-center bg-white')">
            <component :is="currentStatus.icon" :class="cn('w-6 h-6', currentStatus.color)" />
          </div>
          <div>
            <p class="text-[10px] font-bold uppercase tracking-widest opacity-60">Status</p>
            <h3 :class="cn('text-xl font-display font-bold', currentStatus.color)">
              {{ currentStatus.label }}
            </h3>
            <p v-if="order.createdAt" class="text-xs text-muted-foreground mt-0.5">Placed on {{ formatDate(order.createdAt) }}</p>
          </div>
        </div>
        <button
          v-if="canCancel"
          type="button"
          class="rounded-xl border border-rose-300 bg-white px-4 py-2 text-sm font-bold text-rose-600 hover:bg-rose-50 transition-colors"
          @click="emit('cancel')"
        >
          Cancel order
        </button>
      </div>

      <ol v-if="progress.length" class="grid gap-3" :style="{ gridTemplateColumns: `repeat(${progress.length}, minmax(0, 1fr))` }" aria-label="Order progress">
        <li v-for="step in progress" :key="step.key" class="space-y-1.5" :aria-current="step.state === 'current' ? 'step' : undefined">
          <div :class="cn('h-1.5 rounded-full', step.state === 'upcoming' ? 'bg-black/10' : 'bg-emerald-500')" />
          <p :class="cn('text-[10px] font-bold leading-tight', step.state === 'upcoming' ? 'text-muted-foreground' : 'text-foreground')">{{ step.label }}</p>
        </li>
      </ol>
    </div>

    <div class="bg-card border rounded-[2rem] p-8 shadow-sm space-y-6">
      <h3 class="text-xl font-bold border-b pb-4">Order Items</h3>
      <div v-for="item in (order.items || [])" :key="item.id" class="flex gap-4">
        <div class="w-16 h-16 rounded-lg bg-muted flex items-center justify-center overflow-hidden">
          <img
            v-if="item.product?.images?.[0]"
            :src="item.product.images[0]"
            :alt="decodeHtmlEntities(item.product?.name || 'Product')"
            loading="lazy"
            class="w-full h-full object-cover"
          />
          <Package v-else class="w-6 h-6 text-muted-foreground" />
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
          <p v-if="item.variantName" class="text-xs text-muted-foreground">{{ item.variantName }}</p>
          <p v-if="item.campaignName" class="text-[10px] font-bold uppercase tracking-wider text-destructive" data-testid="order-item-campaign">Campaign: {{ item.campaignName }}</p>
          <p class="text-xs text-muted-foreground">SKU: {{ item.sku || 'N/A' }} | Qty: {{ item.quantity }}</p>
        </div>
        <div class="text-right">
          <p class="font-bold text-sm">{{ formatCurrency(item.lineTotal || 0) }}</p>
          <p class="text-[10px] text-muted-foreground">
            @ <s v-if="item.originalPrice" class="decoration-destructive/40">{{ formatCurrency(item.originalPrice) }}</s> {{ formatCurrency(item.price || 0) }}
          </p>
          <p v-if="item.originalPrice" class="text-[10px] font-semibold text-green-600 dark:text-green-400">
            You saved {{ formatCurrency((item.originalPrice - item.price) * item.quantity) }}
          </p>
        </div>
      </div>
      <div class="space-y-2 pt-4 border-t text-sm">
        <div class="flex justify-between text-muted-foreground"><p>Subtotal</p><p>{{ formatCurrency(order.subtotal || 0) }}</p></div>
        <div class="flex justify-between text-muted-foreground"><p>Shipping</p><p>{{ formatCurrency(order.shippingCharge || 0) }}</p></div>
        <div v-if="order.discountTotal" class="flex justify-between text-muted-foreground"><p>Discount</p><p>-{{ formatCurrency(order.discountTotal) }}</p></div>
        <div v-if="order.taxTotal" class="flex justify-between text-muted-foreground"><p>Tax</p><p>{{ formatCurrency(order.taxTotal) }}</p></div>
        <div class="flex justify-between font-bold text-lg pt-2"><p>Grand Total</p><p>{{ formatCurrency(order.totalAmount || 0) }}</p></div>
      </div>
    </div>

    <!-- Shipping and billing addresses -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
      <section class="bg-card border rounded-[2rem] p-8 shadow-sm space-y-4" aria-labelledby="order-shipping-address">
        <h3 id="order-shipping-address" class="text-xl font-bold">Shipping Address</h3>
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
        <h3 id="order-billing-address" class="text-xl font-bold">Billing Address</h3>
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
      <h3 id="order-customer-details" class="text-xl font-bold">Customer Details</h3>
      <div class="text-sm space-y-2">
        <p><span class="text-muted-foreground">Name:</span> <span class="font-bold">{{ order.customerName || 'Guest' }}</span></p>
        <p v-if="order.customerEmail"><span class="text-muted-foreground">Email:</span> <a :href="`mailto:${order.customerEmail}`" class="font-bold text-sky-600 hover:underline">{{ order.customerEmail }}</a></p>
        <p v-if="order.customerPhone"><span class="text-muted-foreground">Phone:</span> <a :href="`tel:${order.customerPhone}`" class="font-bold text-sky-600 hover:underline">{{ order.customerPhone }}</a></p>
        <template v-if="staff">
          <p v-if="order.customerType"><span class="text-muted-foreground">Type:</span> <span class="font-bold">{{ order.customerType }}</span></p>
          <p><span class="text-muted-foreground">Customer ID:</span> <span class="font-mono">{{ order.customerId || 'N/A' }}</span></p>
          <p v-if="order.customerStatus"><span class="text-muted-foreground">Status:</span> <span class="font-bold">{{ order.customerStatus }}</span></p>
          <p v-if="order.customerNotes" class="text-xs text-muted-foreground mt-2 italic">Note: {{ order.customerNotes }}</p>
        </template>
      </div>
    </section>

    <section class="bg-card border rounded-[2rem] p-8 shadow-sm space-y-4" aria-labelledby="order-payment">
      <h3 id="order-payment" class="text-xl font-bold">Payment Information</h3>
      <p v-if="paymentMethod" class="text-sm font-bold text-muted-foreground">Method: <span class="text-foreground">{{ paymentMethod }}</span></p>
      <p class="text-sm font-bold text-muted-foreground">Status: <span class="text-foreground uppercase">{{ order.paymentStatus }}</span></p>
    </section>

    <section v-if="order.notes" class="bg-card border rounded-[2rem] p-8 shadow-sm space-y-4" aria-labelledby="order-notes">
      <h3 id="order-notes" class="text-xl font-bold">Order Notes</h3>
      <p class="text-sm text-muted-foreground whitespace-pre-line">{{ order.notes }}</p>
    </section>

    <div v-if="staff && order.accounting" class="bg-card border rounded-[2rem] p-8 shadow-sm space-y-4">
        <h3 class="text-xl font-bold">Accounting Information</h3>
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
