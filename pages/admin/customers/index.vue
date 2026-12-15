<!-- File: /pages/admin/customers/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { refDebounced } from '@vueuse/core';
import { 
  AlertCircle,
  Mail, 
  Phone, 
  ExternalLink, 
  Calendar, 
  RefreshCw 
} from 'lucide-vue-next';
import { useCustomerService } from '@/composables/useCustomerService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { extractErrorMessage, toastError } from '@/composables/useToast';
import { cn } from '@/utils';
import { isValidPhone } from '@/utils/phone';
import AdminCustomersOverviewCard from '@/components/admin/customers/AdminCustomersOverviewCard.vue';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import type { CustomerItem, CustomerOverview, CustomerType } from '@/types';

definePageMeta({
  layout: false
});

const route = useRoute();
const router = useRouter();

const customerService = useCustomerService();
const { canViewModule, hasPermission } = useAdminPermissions();

// The overview reveals order counts: the backend also requires view_sale.
const canViewOverview = computed(() => hasPermission('customer_api.view_customerprofile') && hasPermission('sale_api.view_sale'));

const canViewCustomers = computed(() => hasPermission('customer_api.view_customerprofile') || canViewModule('/admin/customers'));

// Page filter and pagination state initialized from URL query parameters
const searchQuery = ref<string>(route.query.search ? String(route.query.search) : '');
const debouncedSearchQuery = refDebounced(searchQuery, 300);

const customerTypeFilter = ref<CustomerType | ''>(
  (route.query.customer_type as CustomerType) || ''
);

const activeStatusFilter = ref<string>(
  route.query.is_active ? String(route.query.is_active) : ''
);

const duplicatePhoneFilter = ref<boolean>(route.query.duplicate_phone === 'true');
const duplicateEmailFilter = ref<boolean>(route.query.duplicate_email === 'true');
const orderedFilter = ref<boolean>(route.query.has_ordered === 'true');
const shippingAddressFilter = ref<boolean>(route.query.has_shipping_address === 'true');
const repeatFilter = ref<boolean>(route.query.repeat_customer === 'true');
const reachableFilter = ref<boolean>(route.query.reachable === 'true');
// '' = off, 'true' = only customers with a phone, 'false' = only those without.
const phoneFilter = ref<'' | 'true' | 'false'>(
  route.query.has_phone === 'true' || route.query.has_phone === 'false' ? route.query.has_phone : ''
);
const emailFilter = ref<'' | 'true' | 'false'>(
  route.query.has_email === 'true' || route.query.has_email === 'false' ? route.query.has_email : ''
);
const phoneValidFilter = ref<'' | 'true' | 'false'>(
  route.query.phone_valid === 'true' || route.query.phone_valid === 'false' ? route.query.phone_valid : ''
);

const duplicatePhoneParam = computed<boolean | undefined>(() => (duplicatePhoneFilter.value ? true : undefined));
const duplicateEmailParam = computed<boolean | undefined>(() => (duplicateEmailFilter.value ? true : undefined));
// Overview cards: one card filter at a time; the active card again clears it.
type OverviewCardKey = 'total' | 'ordering' | 'repeat' | 'reachable';
const activeOverviewCard = computed<OverviewCardKey | null>(() => {
  if (repeatFilter.value) return 'repeat';
  if (reachableFilter.value) return 'reachable';
  if (orderedFilter.value) return 'ordering';
  return null;
});
const selectOverviewCard = (key: OverviewCardKey) => {
  const turnOn = key !== 'total' && activeOverviewCard.value !== key;
  orderedFilter.value = turnOn && key === 'ordering';
  repeatFilter.value = turnOn && key === 'repeat';
  reachableFilter.value = turnOn && key === 'reachable';
};
const orderedParam = computed<boolean | undefined>(() => (orderedFilter.value ? true : undefined));
const repeatParam = computed<boolean | undefined>(() => (repeatFilter.value ? true : undefined));
const reachableParam = computed<boolean | undefined>(() => (reachableFilter.value ? true : undefined));
const shippingAddressParam = computed<boolean | undefined>(() => (shippingAddressFilter.value ? true : undefined));
const phoneValidParam = computed<boolean | undefined>(() => (phoneValidFilter.value ? phoneValidFilter.value === 'true' : undefined));
const hasEmailParam = computed<boolean | undefined>(() => (emailFilter.value ? emailFilter.value === 'true' : undefined));
const hasPhoneParam = computed<boolean | undefined>(() => (phoneFilter.value ? phoneFilter.value === 'true' : undefined));
const togglePhoneFilter = (value: 'true' | 'false') => {
  phoneFilter.value = phoneFilter.value === value ? '' : value;
};
const togglePhoneValidFilter = (value: 'true' | 'false') => {
  phoneValidFilter.value = phoneValidFilter.value === value ? '' : value;
};
const toggleEmailFilter = (value: 'true' | 'false') => {
  emailFilter.value = emailFilter.value === value ? '' : value;
};

const currentPage = ref<number>(
  route.query.page ? parseInt(String(route.query.page), 10) || 1 : 1
);

const itemsPerPage = ref<number>(
  route.query.pageSize
    ? parseInt(String(route.query.pageSize), 10) || 10
    : route.query.page_size
    ? parseInt(String(route.query.page_size), 10) || 10
    : 10
);

const customers = ref<CustomerItem[]>([]);
const totalCount = ref<number>(0);
const isLoading = ref<boolean>(false);
const fetchError = ref<string | null>(null);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

// Table Column Definitions
const columns: UiTableColumn<CustomerItem>[] = [
  { key: 'full_name', label: 'Customer', headerClass: 'px-6 py-3', cellClass: 'px-6 py-4' },
  { key: 'email', label: 'Email', headerClass: 'px-6 py-3', cellClass: 'px-6 py-4' },
  { key: 'phone', label: 'Phone', headerClass: 'px-6 py-3', cellClass: 'px-6 py-4' },
  { key: 'customer_type', label: 'Customer Type', headerClass: 'px-6 py-3', cellClass: 'px-6 py-4' },
  { key: 'facebook_profile_url', label: 'Facebook', headerClass: 'px-6 py-3', cellClass: 'px-6 py-4' },
  { key: 'created_at', label: 'Registration Date', headerClass: 'px-6 py-3', cellClass: 'px-6 py-4' },
  { key: 'is_active', label: 'Status', headerClass: 'px-6 py-3', cellClass: 'px-6 py-4' }
];

// Helper to format date string cleanly
const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return '—';
  }
};

// Helper for customer avatar initials
const getCustomerInitials = (customer: CustomerItem): string => {
  const name = (customer.full_name || customer.email || '').trim();
  if (!name) return 'C';
  const parts = name.split(' ').filter(Boolean);
  const p0 = parts[0];
  const p1 = parts[1];
  if (p0 && p1 && p0[0] && p1[0]) {
    return (p0[0] + p1[0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

// Helper for customer type badge color scheme
const getCustomerTypeBadgeClass = (type: CustomerType): string => {
  switch (type) {
    case 'WEBSITE':
      return 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-900';
    case 'POS':
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900';
    case 'FACEBOOK':
      return 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200 dark:border-sky-900';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
};

// Headline figures (the card above the filters); independent of the list filters.
const overview = ref<CustomerOverview | null>(null);
const isLoadingOverview = ref(false);
const overviewError = ref<string | null>(null);

const fetchOverview = async () => {
  if (!canViewOverview.value) return;
  isLoadingOverview.value = true;
  overviewError.value = null;
  try {
    overview.value = await customerService.getCustomersOverview();
  } catch (err) {
    overviewError.value = extractErrorMessage(err, 'The customers overview could not be loaded.');
  } finally {
    isLoadingOverview.value = false;
  }
};

const refresh = () => {
  fetchCustomers();
  fetchOverview();
};

// Fetch customer accounts from API
const fetchCustomers = async () => {
  if (!canViewCustomers.value) return;
  isLoading.value = true;
  fetchError.value = null;

  try {
    const res = await customerService.getCustomers({
      page: currentPage.value,
      page_size: itemsPerPage.value,
      customer_type: customerTypeFilter.value || undefined,
      is_active: activeStatusFilter.value || undefined,
      search: debouncedSearchQuery.value || undefined,
      duplicate_phone: duplicatePhoneParam.value,
      duplicate_email: duplicateEmailParam.value,
      has_phone: hasPhoneParam.value,
      has_email: hasEmailParam.value,
      phone_valid: phoneValidParam.value,
      has_ordered: orderedParam.value,
      repeat_customer: repeatParam.value,
      reachable: reachableParam.value,
      has_shipping_address: shippingAddressParam.value
    });

    customers.value = res.results || [];
    totalCount.value = res.count || 0;
  } catch (err: any) {
    fetchError.value = extractErrorMessage(err, 'Failed to retrieve customer records.');
    toastError(fetchError.value);
  } finally {
    isLoading.value = false;
  }
};

// Update route query parameters to preserve shareable state
const updateUrlQuery = () => {
  const query: Record<string, any> = { ...route.query };

  if (debouncedSearchQuery.value) query.search = debouncedSearchQuery.value;
  else delete query.search;

  if (customerTypeFilter.value) query.customer_type = customerTypeFilter.value;
  else delete query.customer_type;

  if (activeStatusFilter.value) query.is_active = activeStatusFilter.value;
  else delete query.is_active;

  if (duplicatePhoneFilter.value) query.duplicate_phone = 'true';
  else delete query.duplicate_phone;

  if (duplicateEmailFilter.value) query.duplicate_email = 'true';
  else delete query.duplicate_email;

  if (phoneFilter.value) query.has_phone = phoneFilter.value;
  else delete query.has_phone;

  if (emailFilter.value) query.has_email = emailFilter.value;
  else delete query.has_email;

  if (phoneValidFilter.value) query.phone_valid = phoneValidFilter.value;
  else delete query.phone_valid;

  if (orderedFilter.value) query.has_ordered = 'true';
  else delete query.has_ordered;

  if (repeatFilter.value) query.repeat_customer = 'true';
  else delete query.repeat_customer;

  if (reachableFilter.value) query.reachable = 'true';
  else delete query.reachable;

  if (shippingAddressFilter.value) query.has_shipping_address = 'true';
  else delete query.has_shipping_address;

  if (currentPage.value > 1) query.page = String(currentPage.value);
  else delete query.page;

  if (itemsPerPage.value !== 10) query.pageSize = String(itemsPerPage.value);
  else delete query.pageSize;

  router.replace({ query });
};

// Filter/Search change watcher resets pagination to page 1
watch([debouncedSearchQuery, customerTypeFilter, activeStatusFilter, duplicatePhoneFilter, duplicateEmailFilter, phoneFilter, emailFilter, phoneValidFilter, orderedFilter, repeatFilter, reachableFilter, shippingAddressFilter, itemsPerPage], () => {
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  } else {
    fetchCustomers();
  }
  updateUrlQuery();
});

// Page navigation watcher
watch(currentPage, () => {
  fetchCustomers();
  updateUrlQuery();
});

onMounted(() => {
  fetchCustomers();
  fetchOverview();
});
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-xl font-display font-extrabold tracking-tight text-foreground">
          Customers
        </h1>
      </div>
    </template>

    <template #header-actions>
      <button
        @click="refresh"
        :disabled="isLoading"
        class="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground transition-all disabled:opacity-50 cursor-pointer shadow-xs"
        title="Refresh customers list"
        aria-label="Refresh customers list"
      >
        <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isLoading }" />
        <span>Refresh</span>
      </button>
    </template>

    <div class="space-y-4">
      <!-- Overview: total, ordering, repeat and reachable customers -->
      <AdminCustomersOverviewCard
        v-if="canViewOverview"
        :overview="overview"
        :is-loading="isLoadingOverview"
        :error="overviewError"
        :active="activeOverviewCard"
        @select="selectOverviewCard"
        @retry="fetchOverview"
      />

      <!-- Filters Container -->
      <div class="bg-card border border-border rounded-xl p-3.5 space-y-3 shadow-xs">
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <!-- Search Bar -->
          <div class="flex-1 min-w-[240px]">
            <UiSearchInput
              v-model="searchQuery"
              placeholder="Search customers by name, email, or phone..."
              class="w-full"
            />
          </div>

          <!-- Filters & Select Controls -->
          <div class="flex flex-wrap items-center gap-2.5">
            <!-- Customer Type Filter -->
            <select
              v-model="customerTypeFilter"
              class="h-9 px-3 bg-card border border-border rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
              aria-label="Filter by customer type"
            >
              <option value="">All Customer Types</option>
              <option value="WEBSITE">WEBSITE</option>
              <option value="POS">POS</option>
              <option value="FACEBOOK">FACEBOOK</option>
            </select>

            <!-- Active Status Filter -->
            <select
              v-model="activeStatusFilter"
              class="h-9 px-3 bg-card border border-border rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
              aria-label="Filter by active status"
            >
              <option value="">All Statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>

            <!-- Boolean Status Toggle Filter: DUPLICATE phone -->
            <button
              id="customers-duplicate-phone-filter"
              type="button"
              @click="duplicatePhoneFilter = !duplicatePhoneFilter"
              :class="[
                'h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer select-none',
                duplicatePhoneFilter
                  ? 'bg-primary/10 border-primary text-primary font-extrabold shadow-2xs'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
              ]"
              :aria-pressed="duplicatePhoneFilter"
              title="Filter to customers with a duplicate phone number only"
            >
              <span class="w-1.5 h-1.5 rounded-full transition-colors" :class="duplicatePhoneFilter ? 'bg-primary' : 'bg-muted-foreground/40'"></span>
              <span>DUPLICATE phone</span>
            </button>

            <!-- Boolean Status Toggle Filter: DUPLICATE email -->
            <button
              id="customers-duplicate-email-filter"
              type="button"
              @click="duplicateEmailFilter = !duplicateEmailFilter"
              :class="[
                'h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer select-none',
                duplicateEmailFilter
                  ? 'bg-primary/10 border-primary text-primary font-extrabold shadow-2xs'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
              ]"
              :aria-pressed="duplicateEmailFilter"
              title="Filter to customers with a duplicate email only"
            >
              <span class="w-1.5 h-1.5 rounded-full transition-colors" :class="duplicateEmailFilter ? 'bg-primary' : 'bg-muted-foreground/40'"></span>
              <span>DUPLICATE email</span>
            </button>

            <!-- Toggle filters on the user account's phone: HAS phone / NO phone (opposites) -->
            <button
              id="customers-has-phone-filter"
              type="button"
              @click="togglePhoneFilter('true')"
              :class="[
                'h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer select-none',
                phoneFilter === 'true'
                  ? 'bg-primary/10 border-primary text-primary font-extrabold shadow-2xs'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
              ]"
              :aria-pressed="phoneFilter === 'true'"
              title="Show only customers whose account has a phone number"
            >
              <span class="w-1.5 h-1.5 rounded-full transition-colors" :class="phoneFilter === 'true' ? 'bg-primary' : 'bg-muted-foreground/40'"></span>
              <span>HAS phone</span>
            </button>

            <button
              id="customers-no-phone-filter"
              type="button"
              @click="togglePhoneFilter('false')"
              :class="[
                'h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer select-none',
                phoneFilter === 'false'
                  ? 'bg-primary/10 border-primary text-primary font-extrabold shadow-2xs'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
              ]"
              :aria-pressed="phoneFilter === 'false'"
              title="Show only customers whose account has no phone number"
            >
              <span class="w-1.5 h-1.5 rounded-full transition-colors" :class="phoneFilter === 'false' ? 'bg-primary' : 'bg-muted-foreground/40'"></span>
              <span>NO phone</span>
            </button>

            <!-- Same for the user account's email: HAS email / NO email (opposites) -->
            <button
              id="customers-has-email-filter"
              type="button"
              @click="toggleEmailFilter('true')"
              :class="[
                'h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer select-none',
                emailFilter === 'true'
                  ? 'bg-primary/10 border-primary text-primary font-extrabold shadow-2xs'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
              ]"
              :aria-pressed="emailFilter === 'true'"
              title="Show only customers whose account has an email address"
            >
              <span class="w-1.5 h-1.5 rounded-full transition-colors" :class="emailFilter === 'true' ? 'bg-primary' : 'bg-muted-foreground/40'"></span>
              <span>HAS email</span>
            </button>

            <button
              id="customers-no-email-filter"
              type="button"
              @click="toggleEmailFilter('false')"
              :class="[
                'h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer select-none',
                emailFilter === 'false'
                  ? 'bg-primary/10 border-primary text-primary font-extrabold shadow-2xs'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
              ]"
              :aria-pressed="emailFilter === 'false'"
              title="Show only customers whose account has no email address"
            >
              <span class="w-1.5 h-1.5 rounded-full transition-colors" :class="emailFilter === 'false' ? 'bg-primary' : 'bg-muted-foreground/40'"></span>
              <span>NO email</span>
            </button>

            <!-- Validity of the phone the list shows: VALID phone / INVALID phone (opposites) -->
            <button
              id="customers-valid-phone-filter"
              type="button"
              @click="togglePhoneValidFilter('true')"
              :class="[
                'h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer select-none',
                phoneValidFilter === 'true'
                  ? 'bg-primary/10 border-primary text-primary font-extrabold shadow-2xs'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
              ]"
              :aria-pressed="phoneValidFilter === 'true'"
              title="Show only customers whose phone number is valid"
            >
              <span class="w-1.5 h-1.5 rounded-full transition-colors" :class="phoneValidFilter === 'true' ? 'bg-primary' : 'bg-muted-foreground/40'"></span>
              <span>VALID phone</span>
            </button>

            <button
              id="customers-invalid-phone-filter"
              type="button"
              @click="togglePhoneValidFilter('false')"
              :class="[
                'h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer select-none',
                phoneValidFilter === 'false'
                  ? 'bg-primary/10 border-primary text-primary font-extrabold shadow-2xs'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
              ]"
              :aria-pressed="phoneValidFilter === 'false'"
              title="Show only customers who have a phone number that is not valid"
            >
              <span class="w-1.5 h-1.5 rounded-full transition-colors" :class="phoneValidFilter === 'false' ? 'bg-primary' : 'bg-muted-foreground/40'"></span>
              <span>INVALID phone</span>
            </button>

            <!-- Boolean Toggle Filter: customers who have ordered -->
            <button
              id="customers-ordered-filter"
              type="button"
              @click="orderedFilter = !orderedFilter"
              :class="[
                'h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer select-none',
                orderedFilter
                  ? 'bg-primary/10 border-primary text-primary font-extrabold shadow-2xs'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
              ]"
              :aria-pressed="orderedFilter"
              title="Show only customers who have ordered (orders that are not cancelled or returned)"
            >
              <span class="w-1.5 h-1.5 rounded-full transition-colors" :class="orderedFilter ? 'bg-primary' : 'bg-muted-foreground/40'"></span>
              <span>ORDERED</span>
            </button>

            <!-- Boolean Toggle Filter: customers who have a shipping address -->
            <button
              id="customers-shipping-address-filter"
              type="button"
              @click="shippingAddressFilter = !shippingAddressFilter"
              :class="[
                'h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer select-none',
                shippingAddressFilter
                  ? 'bg-primary/10 border-primary text-primary font-extrabold shadow-2xs'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
              ]"
              :aria-pressed="shippingAddressFilter"
              title="Show only customers who have a saved shipping address"
            >
              <span class="w-1.5 h-1.5 rounded-full transition-colors" :class="shippingAddressFilter ? 'bg-primary' : 'bg-muted-foreground/40'"></span>
              <span>SHIPPING address</span>
            </button>

            <!-- Page Size Selector -->
            <select
              v-model="itemsPerPage"
              class="h-9 px-3 bg-card border border-border rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
              aria-label="Select items per page"
            >
              <option :value="5">5 / page</option>
              <option :value="10">10 / page</option>
              <option :value="25">25 / page</option>
              <option :value="50">50 / page</option>
              <option :value="100">100 / page</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Customers Table -->
      <UiTable
        :columns="columns"
        :data="customers"
        :is-loading="isLoading"
        key-field="id"
        row-class="cursor-pointer hover:bg-muted/40"
        empty-message="No customer accounts match your search or filter criteria."
        @row-click="(customer) => navigateTo(`/admin/customers/${customer.id}`)"
      >
        <!-- Customer Name & Avatar Column -->
        <template #cell-full_name="{ item: customer }">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-lg bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
              {{ getCustomerInitials(customer) }}
            </div>
            <div class="flex flex-col min-w-0">
              <NuxtLink
                :to="`/admin/customers/${customer.id}`"
                class="text-sm font-semibold text-primary truncate hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                @click.stop
              >
                {{ customer.full_name || customer.email }}
              </NuxtLink>
              <span class="text-[11px] text-muted-foreground font-mono">
                ID: #{{ customer.id }}
              </span>
            </div>
          </div>
        </template>

        <!-- Email Column -->
        <template #cell-email="{ item: customer }">
          <div class="flex items-center gap-1.5 text-sm text-foreground font-medium">
            <Mail class="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span class="truncate">{{ customer.email }}</span>
          </div>
        </template>

        <!-- Phone Column -->
        <template #cell-phone="{ item: customer }">
          <div v-if="customer.phone" class="flex items-center gap-1.5 text-xs text-foreground font-medium">
            <Phone class="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span>{{ customer.phone }}</span>
            <AlertCircle
              v-if="!isValidPhone(customer.phone)"
              class="w-3.5 h-3.5 text-amber-500 shrink-0 cursor-help"
              title="This is not a valid phone number. Use digits only, with an optional leading + (7 to 15 digits)."
              aria-label="Not a valid phone number"
            />
          </div>
          <span v-else class="text-xs text-muted-foreground font-mono">—</span>
        </template>

        <!-- Customer Type Column -->
        <template #cell-customer_type="{ item: customer }">
          <span :class="cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border inline-flex items-center gap-1', getCustomerTypeBadgeClass(customer.customer_type))">
            {{ customer.customer_type }}
          </span>
        </template>

        <!-- Facebook Profile Link Column -->
        <template #cell-facebook_profile_url="{ item: customer }">
          <a
            v-if="customer.facebook_profile_url"
            :href="customer.facebook_profile_url"
            @click.stop
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 text-xs text-primary font-medium hover:underline"
            title="View Facebook Profile"
            aria-label="View Facebook Profile"
          >
            <span>View Profile</span>
            <ExternalLink class="w-3.5 h-3.5" />
          </a>
          <span v-else class="text-xs text-muted-foreground font-mono">—</span>
        </template>

        <!-- Registration Date Column -->
        <template #cell-created_at="{ item: customer }">
          <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar class="w-3.5 h-3.5 shrink-0" />
            <span>{{ formatDate(customer.created_at) }}</span>
          </div>
        </template>

        <!-- Status Column (Displayed only if is_active is present) -->
        <template #cell-is_active="{ item: customer }">
          <span
            v-if="customer.is_active !== undefined && customer.is_active !== null"
            :class="cn(
              'px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border inline-block',
              customer.is_active
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-900'
            )"
          >
            {{ customer.is_active ? 'Active' : 'Inactive' }}
          </span>
          <span v-else class="text-xs text-muted-foreground font-mono">—</span>
        </template>

        <!-- Footer Pagination -->
        <template #footer>
          <UiPagination
            v-model:current-page="currentPage"
            :total-pages="totalPages"
            :total-count="totalCount"
            :items-per-page="itemsPerPage"
            item-label="customers"
          />
        </template>
      </UiTable>
    </div>
  </NuxtLayout>
</template>
