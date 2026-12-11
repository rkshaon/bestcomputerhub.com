<!-- File: /pages/admin/customers/[id].vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { ChevronLeft, Mail, Phone, CalendarDays, Loader2, Lock } from 'lucide-vue-next';
import { cn } from '@/utils';
import { useCustomerService } from '@/composables/useCustomerService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { extractErrorMessage } from '@/composables/useToast';
import AdminCustomerSummaryCards from '@/components/admin/customers/AdminCustomerSummaryCards.vue';
import type { CustomerDetail, CustomerSummary } from '@/types';

definePageMeta({
  layout: 'admin'
});

const route = useRoute();
const customerId = String(route.params.id);
const customerService = useCustomerService();
const { hasPermission } = useAdminPermissions();

// The summary reveals order figures: the backend also requires view_sale.
const canViewSummary = computed(() => hasPermission('sale_api.view_sale'));

const customer = ref<CustomerDetail | null>(null);
const isLoadingCustomer = ref(true);
const customerError = ref<string | null>(null);

const summary = ref<CustomerSummary | null>(null);
const isLoadingSummary = ref(false);
const summaryError = ref<string | null>(null);

const fetchCustomer = async () => {
  isLoadingCustomer.value = true;
  customerError.value = null;
  try {
    customer.value = await customerService.getCustomer(customerId);
  } catch (err) {
    customerError.value = extractErrorMessage(err, 'This customer could not be loaded.');
  } finally {
    isLoadingCustomer.value = false;
  }
};

const fetchSummary = async () => {
  if (!canViewSummary.value) return;
  isLoadingSummary.value = true;
  summaryError.value = null;
  try {
    summary.value = await customerService.getCustomerSummary(customerId);
  } catch (err) {
    summaryError.value = extractErrorMessage(err, 'The customer summary could not be loaded.');
  } finally {
    isLoadingSummary.value = false;
  }
};

const displayName = computed(() => customer.value?.full_name?.trim() || customer.value?.email || `Customer #${customerId}`);

const memberSince = computed(() => {
  const value = customer.value?.created_at;
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? '—'
    : parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
});

const CUSTOMER_TYPE_LABELS: Record<string, string> = {
  WEBSITE: 'Website',
  POS: 'POS',
  FACEBOOK: 'Facebook'
};

onMounted(() => {
  fetchCustomer();
  fetchSummary();
});
</script>

<template>
  <div class="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500">
    <NuxtLink to="/admin/customers" class="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
      <ChevronLeft class="w-4 h-4" aria-hidden="true" />
      Customers
    </NuxtLink>

    <div v-if="isLoadingCustomer" class="py-16 flex items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
      <Loader2 class="w-4 h-4 animate-spin text-primary" aria-hidden="true" />
      Loading customer...
    </div>

    <div v-else-if="customerError || !customer" class="p-6 rounded-2xl border border-destructive/30 bg-destructive/5 text-sm" role="alert">
      <p class="font-medium">{{ customerError || 'This customer could not be loaded.' }}</p>
      <button type="button" class="mt-2 text-xs font-bold text-primary hover:underline" @click="fetchCustomer">Try again</button>
    </div>

    <template v-else>
      <!-- Header -->
      <header class="space-y-2">
        <div class="flex flex-wrap items-center gap-3">
          <h1 class="text-3xl font-display font-extrabold tracking-tight text-foreground">{{ displayName }}</h1>
          <span
            :class="cn(
              'px-2.5 py-0.5 rounded-full text-xs font-bold',
              customer.is_active ? 'bg-emerald-500/10 text-emerald-600' : 'bg-muted text-muted-foreground'
            )"
          >
            {{ customer.is_active ? 'Active' : 'Inactive' }}
          </span>
        </div>
        <div class="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <span class="font-mono">#{{ customer.id }}</span>
          <span class="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-xs font-bold">{{ CUSTOMER_TYPE_LABELS[customer.customer_type] ?? customer.customer_type }}</span>
          <a v-if="customer.email" :href="`mailto:${customer.email}`" class="inline-flex items-center gap-1.5 hover:text-primary">
            <Mail class="w-3.5 h-3.5" aria-hidden="true" /> {{ customer.email }}
          </a>
          <a v-if="customer.phone" :href="`tel:${customer.phone}`" class="inline-flex items-center gap-1.5 hover:text-primary">
            <Phone class="w-3.5 h-3.5" aria-hidden="true" /> {{ customer.phone }}
          </a>
          <span class="inline-flex items-center gap-1.5">
            <CalendarDays class="w-3.5 h-3.5" aria-hidden="true" /> Member since {{ memberSince }}
          </span>
        </div>
      </header>

      <!-- Summary cards -->
      <AdminCustomerSummaryCards
        v-if="canViewSummary"
        :summary="summary"
        :is-loading="isLoadingSummary"
        :error="summaryError"
        @retry="fetchSummary"
      />
      <div v-else class="p-5 rounded-2xl border border-dashed bg-muted/30 text-sm text-muted-foreground flex items-center gap-2">
        <Lock class="w-4 h-4 shrink-0" aria-hidden="true" />
        You need permission to view sales to see this customer's order summary.
      </div>
    </template>
  </div>
</template>
