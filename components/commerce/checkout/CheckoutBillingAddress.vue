<!-- File: /components/commerce/checkout/CheckoutBillingAddress.vue -->
<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue';
import { Plus, Check, Loader2, ChevronLeft, Receipt } from 'lucide-vue-next';
import { cn } from '@/utils';
import { normalizePhone, isBangladeshMobile, PHONE_FORMAT_MESSAGE } from '@/utils/phone';
import { useCustomerAddressService } from '@/composables/useCustomerAddressService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { toastSuccess, toastError, handleApiError } from '@/composables/useToast';
import UiButton from '@/components/ui/Button.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import type { CustomerAddress, CreateCustomerAddressPayload } from '@/types';

/**
 * Pick or create the order's billing address (a saved BILLING address).
 * Shown at checkout review when "same as shipping" is unticked.
 */
interface Props {
  modelValue: CustomerAddress | null;
  defaultFirstName?: string;
  defaultLastName?: string;
}

const props = withDefaults(defineProps<Props>(), {
  defaultFirstName: '',
  defaultLastName: ''
});

const emit = defineEmits<{
  (e: 'update:modelValue', address: CustomerAddress): void;
}>();

const addressService = useCustomerAddressService();

const ADDRESS_PAGE_SIZE = 10;

const {
  items: addresses,
  hasMore,
  isLoading,
  isFetchingNextPage,
  error: addressesError,
  loadNextPage,
  fetchFirstPage
} = useInfinitePagination<CustomerAddress>({
  fetcher: ({ page }) => addressService.getCustomerAddresses({ page, page_size: ADDRESS_PAGE_SIZE }),
  pageSize: ADDRESS_PAGE_SIZE,
  dedupeKey: (address) => address.id
});

const billingAddresses = computed(() => addresses.value.filter((address) => address.address_type === 'BILLING'));

const mode = ref<'list' | 'new'>('list');

// Open the form straight away when the customer has no billing address yet.
watch(isLoading, (loading, wasLoading) => {
  if (wasLoading && !loading && billingAddresses.value.length === 0 && !addressesError.value) {
    mode.value = 'new';
  }
});

const newAddress = reactive<Omit<CreateCustomerAddressPayload, 'address_type' | 'shipping_zone'>>({
  first_name: props.defaultFirstName,
  last_name: props.defaultLastName,
  company: '',
  phone: '',
  address_1: '',
  address_2: '',
  city: '',
  state: '',
  postcode: '',
  country: 'Bangladesh'
});

const firstInputRef = ref<HTMLInputElement | null>(null);

watch(mode, (value) => {
  if (value === 'new') requestAnimationFrame(() => firstInputRef.value?.focus());
});

const handleCreate = async () => {
  if (
    !newAddress.first_name.trim() ||
    !newAddress.last_name.trim() ||
    !newAddress.phone.trim() ||
    !newAddress.address_1.trim() ||
    !newAddress.city.trim() ||
    !newAddress.country.trim()
  ) {
    toastError('Please fill in all required billing address fields.');
    return;
  }
  if (!isBangladeshMobile(newAddress.phone)) {
    toastError(PHONE_FORMAT_MESSAGE);
    return;
  }

  try {
    const created = await addressService.createCustomerAddress({
      address_type: 'BILLING',
      first_name: newAddress.first_name.trim(),
      last_name: newAddress.last_name.trim(),
      company: (newAddress.company ?? '').trim(),
      phone: normalizePhone(newAddress.phone),
      address_1: newAddress.address_1.trim(),
      address_2: (newAddress.address_2 ?? '').trim(),
      city: newAddress.city.trim(),
      state: newAddress.state.trim(),
      postcode: newAddress.postcode.trim(),
      country: newAddress.country.trim()
    });
    if (!created) {
      toastError('The billing address could not be saved. Please try again.');
      return;
    }
    toastSuccess('Billing address saved.');
    addresses.value.unshift(created);
    mode.value = 'list';
    emit('update:modelValue', created);
  } catch (err) {
    handleApiError(err, 'Failed to save the billing address.');
  }
};

const inputClass =
  'w-full h-11 bg-background border border-input rounded-xl px-3.5 text-sm text-foreground outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60';
const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1';
</script>

<template>
  <div class="space-y-4">
    <!-- Saved billing addresses -->
    <div v-if="mode === 'list'" class="space-y-3">
      <div class="flex items-center justify-between gap-3">
        <p class="text-sm font-bold flex items-center gap-2">
          <Receipt class="w-4 h-4 text-primary" aria-hidden="true" />
          Saved billing addresses
        </p>
        <UiButton type="button" size="sm" variant="outline" class="rounded-xl gap-1.5" @click="mode = 'new'">
          <Plus class="w-3.5 h-3.5" aria-hidden="true" />
          New billing address
        </UiButton>
      </div>

      <div v-if="isLoading" class="py-6 flex items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
        <Loader2 class="w-4 h-4 animate-spin text-primary" aria-hidden="true" />
        Loading billing addresses...
      </div>

      <div v-else-if="addressesError" class="p-4 rounded-2xl border border-destructive/30 bg-destructive/5 text-sm" role="alert">
        <p class="font-medium">{{ addressesError }}</p>
        <button type="button" class="mt-2 text-xs font-bold text-primary hover:underline" @click="fetchFirstPage()">Try again</button>
      </div>

      <div v-else-if="billingAddresses.length === 0" class="p-5 rounded-2xl border border-dashed bg-muted/30 text-sm text-muted-foreground text-center">
        No saved billing address yet.
      </div>

      <div v-else class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[18rem] overflow-y-auto pr-1" role="radiogroup" aria-label="Billing address">
          <button
            v-for="address in billingAddresses"
            :key="address.id"
            type="button"
            role="radio"
            :aria-checked="modelValue?.id === address.id"
            :class="cn(
              'text-left p-4 rounded-2xl border-2 transition-all flex flex-col gap-2 bg-card',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              modelValue?.id === address.id ? 'border-primary bg-primary/5 shadow-sm' : 'border-border hover:border-primary/40'
            )"
            @click="emit('update:modelValue', address)"
          >
            <span class="flex items-start justify-between gap-2">
              <span class="font-bold text-sm text-card-foreground">{{ address.first_name }} {{ address.last_name }}</span>
              <span
                :class="cn(
                  'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0',
                  modelValue?.id === address.id ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/30'
                )"
                aria-hidden="true"
              >
                <Check v-if="modelValue?.id === address.id" class="w-3 h-3" />
              </span>
            </span>
            <span class="block text-xs text-muted-foreground leading-relaxed">
              <span v-if="address.company" class="block">{{ address.company }}</span>
              <span v-if="address.address_1" class="block">{{ address.address_1 }}</span>
              <span v-if="address.address_2" class="block">{{ address.address_2 }}</span>
              <span class="block">
                {{ [address.city, address.state].filter(Boolean).join(', ') }}{{ address.postcode ? ` ${address.postcode}` : '' }}
              </span>
              <span class="block">{{ address.country }}</span>
              <span v-if="address.phone" class="block">Phone: {{ address.phone }}</span>
            </span>
          </button>
        </div>

        <UiInfiniteScroll
          :has-more="hasMore"
          :is-loading="isFetchingNextPage"
          :show-end-text="false"
          @load-more="loadNextPage"
          @retry="loadNextPage"
        />
      </div>
    </div>

    <!-- New billing address form -->
    <form v-else class="space-y-4" novalidate @submit.prevent="handleCreate">
      <div class="flex items-center justify-between gap-3">
        <p class="text-sm font-bold flex items-center gap-2">
          <Plus class="w-4 h-4 text-primary" aria-hidden="true" />
          New billing address
        </p>
        <button
          v-if="billingAddresses.length > 0"
          type="button"
          class="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          @click="mode = 'list'"
        >
          <ChevronLeft class="w-3.5 h-3.5" aria-hidden="true" />
          Use a saved address
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="billing-first-name" :class="labelClass">First name <span aria-hidden="true">*</span></label>
          <input id="billing-first-name" ref="firstInputRef" v-model="newAddress.first_name" type="text" autocomplete="billing given-name" required :class="inputClass" />
        </div>
        <div>
          <label for="billing-last-name" :class="labelClass">Last name <span aria-hidden="true">*</span></label>
          <input id="billing-last-name" v-model="newAddress.last_name" type="text" autocomplete="billing family-name" required :class="inputClass" />
        </div>
        <div class="sm:col-span-2">
          <label for="billing-company" :class="labelClass">Company</label>
          <input id="billing-company" v-model="newAddress.company" type="text" autocomplete="billing organization" :class="inputClass" />
        </div>
        <div class="sm:col-span-2">
          <label for="billing-phone" :class="labelClass">Phone <span aria-hidden="true">*</span></label>
          <input id="billing-phone" v-model="newAddress.phone" type="tel" autocomplete="billing tel" inputmode="tel" placeholder="01XXXXXXXXX" required :class="inputClass" />
        </div>
        <div class="sm:col-span-2">
          <label for="billing-address-1" :class="labelClass">Street address <span aria-hidden="true">*</span></label>
          <input id="billing-address-1" v-model="newAddress.address_1" type="text" autocomplete="billing address-line1" placeholder="House, road, block" required :class="inputClass" />
        </div>
        <div class="sm:col-span-2">
          <label for="billing-address-2" :class="labelClass">Apartment, floor, landmark</label>
          <input id="billing-address-2" v-model="newAddress.address_2" type="text" autocomplete="billing address-line2" :class="inputClass" />
        </div>
        <div>
          <label for="billing-city" :class="labelClass">City / Area <span aria-hidden="true">*</span></label>
          <input id="billing-city" v-model="newAddress.city" type="text" autocomplete="billing address-level2" required :class="inputClass" />
        </div>
        <div>
          <label for="billing-state" :class="labelClass">District / Division</label>
          <input id="billing-state" v-model="newAddress.state" type="text" autocomplete="billing address-level1" :class="inputClass" />
        </div>
        <div>
          <label for="billing-postcode" :class="labelClass">Postal code</label>
          <input id="billing-postcode" v-model="newAddress.postcode" type="text" autocomplete="billing postal-code" inputmode="numeric" :class="inputClass" />
        </div>
        <div>
          <label for="billing-country" :class="labelClass">Country <span aria-hidden="true">*</span></label>
          <input id="billing-country" v-model="newAddress.country" type="text" autocomplete="billing country-name" required :class="inputClass" />
        </div>
      </div>

      <UiButton type="submit" class="w-full h-11 rounded-xl font-bold gap-2" :disabled="addressService.isCreating.value">
        <Loader2 v-if="addressService.isCreating.value" class="w-4 h-4 animate-spin" aria-hidden="true" />
        {{ addressService.isCreating.value ? 'Saving address...' : 'Save and use as billing address' }}
      </UiButton>
    </form>
  </div>
</template>
