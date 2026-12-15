<!-- File: /components/admin/customers/AdminCustomerAddressesTab.vue -->
<script setup lang="ts">
import AdminLoadingState from '@/components/admin/ui/AdminLoadingState.vue';
import AdminErrorState from '@/components/admin/ui/AdminErrorState.vue';
import AdminEmptyState from '@/components/admin/ui/AdminEmptyState.vue';
import { ref, onMounted } from 'vue';
import { MapPin, Phone } from 'lucide-vue-next';
import { cn } from '@/utils';
import { useCustomerService } from '@/composables/useCustomerService';
import { extractErrorMessage } from '@/composables/useToast';
import UiCopyButton from '@/components/ui/UiCopyButton.vue';
import type { CustomerAddress } from '@/types';

/** Addresses tab: the customer's saved shipping and billing addresses, read-only. */
const props = defineProps<{ customerId: number | string }>();

const customerService = useCustomerService();
const addresses = ref<CustomerAddress[]>([]);
const isLoading = ref(false);
const error = ref<string | null>(null);

const load = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    addresses.value = await customerService.getCustomerAddresses(props.customerId);
  } catch (err) {
    error.value = extractErrorMessage(err, "This customer's addresses could not be loaded.");
  } finally {
    isLoading.value = false;
  }
};

const fullName = (address: CustomerAddress): string =>
  [address.first_name, address.last_name].filter(Boolean).join(' ').trim() || 'No name';

/** The address as it would be written on a parcel, one part per line. */
const lines = (address: CustomerAddress): string[] =>
  [
    address.company,
    address.address_1,
    address.address_2,
    [address.city, address.state, address.postcode].filter(Boolean).join(', '),
    address.country
  ].filter((line): line is string => Boolean(line && line.trim()));

onMounted(load);
</script>

<template>
  <div>
    <AdminLoadingState v-if="isLoading && addresses.length === 0" text="Loading addresses..." />
    <AdminErrorState v-else-if="error" :message="error" @retry="load" />
    <AdminEmptyState v-else-if="addresses.length === 0" text="This customer has no saved addresses." />
    <ul v-else class="grid gap-4 p-5 sm:grid-cols-2">
      <li v-for="address in addresses" :key="address.id" class="rounded-xl border border-border bg-card p-4 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <p class="flex items-center gap-1.5 text-sm font-semibold text-foreground min-w-0">
            <MapPin class="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
            <span class="truncate">{{ fullName(address) }}</span>
          </p>
          <span
            :class="cn(
              'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border shrink-0',
              address.address_type === 'SHIPPING'
                ? 'bg-primary/10 border-primary/30 text-primary'
                : 'bg-muted border-border text-muted-foreground'
            )"
          >
            {{ address.address_type === 'SHIPPING' ? 'Shipping' : 'Billing' }}
          </span>
        </div>
        <p v-for="(line, index) in lines(address)" :key="index" class="text-sm text-foreground leading-snug">{{ line }}</p>
        <p v-if="address.phone" class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Phone class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />{{ address.phone }}
          <UiCopyButton :value="address.phone" label="phone number" />
        </p>
        <p v-if="address.shipping_zone_name" class="text-xs text-muted-foreground">Delivery area: {{ address.shipping_zone_name }}</p>
      </li>
    </ul>
  </div>
</template>
