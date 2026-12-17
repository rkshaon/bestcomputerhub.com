<!-- File: /pages/admin/customers/[id].vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { ChevronLeft, Loader2, Lock, UserCog } from 'lucide-vue-next';
import { cn } from '@/utils';
import { useCustomerService } from '@/composables/useCustomerService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { extractErrorMessage, useToast } from '@/composables/useToast';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import Button from '@/components/ui/Button.vue';
import AdminCustomerSummaryCards from '@/components/admin/customers/AdminCustomerSummaryCards.vue';
import AdminCustomerInfoPanel from '@/components/admin/customers/AdminCustomerInfoPanel.vue';
import AdminCustomerOrdersTab from '@/components/admin/customers/AdminCustomerOrdersTab.vue';
import AdminCustomerCartTab from '@/components/admin/customers/AdminCustomerCartTab.vue';
import AdminCustomerWishlistTab from '@/components/admin/customers/AdminCustomerWishlistTab.vue';
import AdminCustomerPhoneModal from '@/components/admin/customers/AdminCustomerPhoneModal.vue';
import AdminCustomerAddressesTab from '@/components/admin/customers/AdminCustomerAddressesTab.vue';
import AdminPhoneVerificationHistory from '@/components/admin/AdminPhoneVerificationHistory.vue';
import type { CustomerDetail, CustomerSummary } from '@/types';

definePageMeta({
  layout: 'admin'
});

const route = useRoute();
const router = useRouter();
const customerId = String(route.params.id);
const customerService = useCustomerService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError } = useToast();

// The summary reveals order figures: the backend also requires view_sale.
const canViewSummary = computed(() => hasPermission('sale_api.view_sale'));

const customer = ref<CustomerDetail | null>(null);
const isLoadingCustomer = ref(true);
const customerError = ref<string | null>(null);

const summary = ref<CustomerSummary | null>(null);
const isLoadingSummary = ref(false);
const summaryError = ref<string | null>(null);

// Only a verified email shows a mark; a failed or pending check shows nothing.
const emailVerified = ref(false);
const fetchVerification = async () => {
  try {
    emailVerified.value = (await customerService.getCustomerVerification(customerId)).email_verified;
  } catch {
    emailVerified.value = false;
  }
};

const fetchCustomer = async () => {
  isLoadingCustomer.value = true;
  customerError.value = null;
  void fetchVerification();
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

// Promotional opt-out (SMS and email share one flag): staff with change_customerprofile (the backend enforces it).
const canChangeSmsOptOut = computed(() => hasPermission('customer_api.change_customerprofile') && !!customer.value?.is_active);
const isChangingSmsOptOut = ref(false);

const toggleSmsOptOut = async () => {
  if (isChangingSmsOptOut.value || !customer.value || !canChangeSmsOptOut.value) return;
  isChangingSmsOptOut.value = true;
  try {
    await customerService.setSmsMarketingOptOut(customerId, !customer.value.sms_marketing_opt_out);
    customer.value = await customerService.getCustomer(customerId);
    toastSuccess(customer.value.sms_marketing_opt_out ? 'Opted out of promotional SMS and email.' : 'Opted back in to promotional SMS and email.');
  } catch (err) {
    handleApiError(err, 'Failed to change the promotional messages preference.');
  } finally {
    isChangingSmsOptOut.value = false;
  }
};

// Convert to staff: needs its own permission, and only a customer account.
const canConvertToStaff = computed(
  () =>
    hasPermission('customer_api.convert_customer_to_staff') &&
    customer.value?.role === 'CUSTOMER' &&
    !!customer.value?.is_active
);
const isStaffAccount = computed(() => customer.value?.role === 'STAFF' || customer.value?.role === 'OWNER');
const isConvertOpen = ref(false);

// Change the account phone: its own permission, and only a customer account
// (a staff or owner phone is changed in Users).
const canChangePhone = computed(
  () =>
    hasPermission('customer_api.change_customer_phone') &&
    customer.value?.role === 'CUSTOMER' &&
    !!customer.value?.is_active
);
const isPhoneOpen = ref(false);
const onPhoneSaved = (updated: CustomerDetail) => {
  customer.value = updated;
  isPhoneOpen.value = false;
  toastSuccess('Phone number updated. It starts unverified.');
};
const isConverting = ref(false);

const convertToStaff = async () => {
  if (isConverting.value || !canConvertToStaff.value) return;
  isConverting.value = true;
  try {
    customer.value = await customerService.convertToStaff(customerId);
    isConvertOpen.value = false;
    toastSuccess('This customer is now a staff member. Assign a role in Users so they can use the admin.');
  } catch (err) {
    handleApiError(err, 'Failed to convert this customer to staff.');
  } finally {
    isConverting.value = false;
  }
};

const displayName = computed(() => customer.value?.full_name?.trim() || customer.value?.email || `Customer #${customerId}`);

// Tabs: each is shown only with its permission (the backend enforces the same).
type TabKey = 'orders' | 'cart' | 'wishlist' | 'addresses' | 'phone';
const tabs = computed(() =>
  [
    { key: 'orders' as const, label: 'Orders', allowed: hasPermission('sale_api.view_sale') },
    { key: 'cart' as const, label: 'Cart', allowed: hasPermission('cart_api.view_cart') },
    { key: 'wishlist' as const, label: 'Wishlist', allowed: hasPermission('wishlist_api.view_wishlist') },
    { key: 'addresses' as const, label: 'Addresses', allowed: hasPermission('customer_api.view_customeraddress') },
    {
      key: 'phone' as const,
      label: 'Phone verification',
      allowed: hasPermission('sms_api.view_phoneverification') && !!customer.value?.user_id
    }
  ].filter((tab) => tab.allowed)
);
const activeTab = computed<TabKey | null>(() => {
  const requested = String(route.query.tab ?? '');
  return tabs.value.find((tab) => tab.key === requested)?.key ?? tabs.value[0]?.key ?? null;
});
// Load a tab only once it has been opened, then keep it.
const openedTabs = ref(new Set<TabKey>());
watch(activeTab, (key) => { if (key) openedTabs.value.add(key); }, { immediate: true });

const selectTab = (key: TabKey) => {
  router.replace({ query: { ...route.query, tab: key } });
};

const focusTab = (event: KeyboardEvent) => {
  const keys = tabs.value.map((tab) => tab.key);
  const current = keys.indexOf(activeTab.value as TabKey);
  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  if (!step || current < 0) return;
  event.preventDefault();
  const next = keys[(current + step + keys.length) % keys.length];
  if (next) {
    selectTab(next);
    requestAnimationFrame(() => document.getElementById(`customer-tab-${next}`)?.focus());
  }
};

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
          <span v-if="isStaffAccount" class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary">
            {{ customer.role === 'OWNER' ? 'Owner' : 'Staff' }}
          </span>
          <Button
            v-if="canConvertToStaff"
            type="button"
            variant="outline"
            size="sm"
            class="ml-auto gap-2"
            @click="isConvertOpen = true"
          >
            <UserCog class="w-4 h-4" aria-hidden="true" />
            Convert to staff
          </Button>
        </div>
        <p v-if="isStaffAccount" class="text-sm text-muted-foreground">
          This account is also a staff member. Manage its access in
          <NuxtLink :to="{ path: '/admin/users', query: { search: customer.email } }" class="font-semibold text-primary hover:underline">Users</NuxtLink>.
        </p>
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <span class="font-mono">#{{ customer.id }}</span>
          <span class="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-xs font-bold">{{ CUSTOMER_TYPE_LABELS[customer.customer_type] ?? customer.customer_type }}</span>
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

      <!-- Basic info (left) and tabs (right) -->
      <div class="grid grid-cols-1 lg:grid-cols-[18rem_minmax(0,1fr)] gap-6 items-start">
        <AdminCustomerInfoPanel
          :customer="customer"
          :can-change-sms-opt-out="canChangeSmsOptOut"
          :is-changing-sms-opt-out="isChangingSmsOptOut"
          :can-edit-phone="canChangePhone"
          :email-verified="emailVerified"
          @toggle-sms-opt-out="toggleSmsOptOut"
          @edit-phone="isPhoneOpen = true"
        />

        <section v-if="tabs.length" class="bg-card border border-border rounded-2xl shadow-sm min-w-0">
          <div class="flex gap-1 px-3 border-b border-border overflow-x-auto overflow-y-hidden" role="tablist" aria-label="Customer activity" @keydown="focusTab">
            <button
              v-for="tab in tabs"
              :id="`customer-tab-${tab.key}`"
              :key="tab.key"
              type="button"
              role="tab"
              :aria-selected="activeTab === tab.key"
              :aria-controls="`customer-panel-${tab.key}`"
              :tabindex="activeTab === tab.key ? 0 : -1"
              :class="cn(
                'px-4 py-3 text-sm font-semibold border-b-2 -mb-px whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t',
                activeTab === tab.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              )"
              @click="selectTab(tab.key)"
            >
              {{ tab.label }}
            </button>
          </div>
          <div
            v-for="tab in tabs"
            v-show="activeTab === tab.key"
            :id="`customer-panel-${tab.key}`"
            :key="tab.key"
            role="tabpanel"
            :aria-labelledby="`customer-tab-${tab.key}`"
          >
            <template v-if="openedTabs.has(tab.key)">
              <AdminCustomerOrdersTab v-if="tab.key === 'orders'" :customer-id="customerId" />
              <AdminCustomerCartTab v-else-if="tab.key === 'cart'" :customer-id="customerId" />
              <AdminCustomerWishlistTab v-else-if="tab.key === 'wishlist'" :customer-id="customerId" />
              <AdminCustomerAddressesTab v-else-if="tab.key === 'addresses'" :customer-id="customerId" />
              <AdminPhoneVerificationHistory v-else-if="customer?.user_id" :user-id="customer.user_id" />
            </template>
          </div>
        </section>
      </div>
    </template>

    <!-- Change the account phone -->
    <AdminCustomerPhoneModal
      :is-open="isPhoneOpen && canChangePhone"
      :customer-id="customerId"
      :current-phone="customer?.phone ?? null"
      @close="isPhoneOpen = false"
      @saved="onPhoneSaved"
    />

    <!-- Convert to staff confirmation -->
    <UiAdminModal
      :is-open="isConvertOpen && canConvertToStaff"
      max-width="max-w-md"
      :show-close-button="false"
      @close="isConvertOpen = false"
    >
      <div class="p-6 space-y-6">
        <div class="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
          <UserCog class="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <h3 class="text-lg font-bold text-foreground">Convert {{ displayName }} to staff?</h3>
          <ul class="text-xs text-muted-foreground mt-2 leading-relaxed list-disc pl-4 space-y-1">
            <li>The account becomes a staff account and appears in Users.</li>
            <li>The customer's orders, cart, addresses and profile are kept.</li>
            <li>No role is assigned, so they have no admin access until you assign one in Users.</li>
            <li>This cannot be undone from here.</li>
          </ul>
        </div>
        <div class="flex items-center justify-end gap-3 pt-2">
          <Button variant="outline" size="sm" :disabled="isConverting" @click="isConvertOpen = false">Cancel</Button>
          <Button variant="primary" size="sm" class="gap-2" :disabled="isConverting" @click="convertToStaff">
            <Loader2 v-if="isConverting" class="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>{{ isConverting ? 'Converting...' : 'Convert to staff' }}</span>
          </Button>
        </div>
      </div>
    </UiAdminModal>
  </div>
</template>
