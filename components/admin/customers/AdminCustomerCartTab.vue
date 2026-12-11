<!-- File: /components/admin/customers/AdminCustomerCartTab.vue -->
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { Loader2, ImageOff } from 'lucide-vue-next';
import { formatCurrency } from '@/utils';
import { useCustomerService } from '@/composables/useCustomerService';
import { extractErrorMessage } from '@/composables/useToast';
import type { CustomerCart } from '@/types';

/** Cart tab: the customer's current cart, read-only. */
const props = defineProps<{ customerId: number | string }>();

const customerService = useCustomerService();
const cart = ref<CustomerCart | null>(null);
const isLoading = ref(false);
// Images that failed to load show the placeholder instead.
const brokenImages = reactive(new Set<number>());
const error = ref<string | null>(null);

const load = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    cart.value = await customerService.getCustomerCart(props.customerId);
  } catch (err) {
    error.value = extractErrorMessage(err, "This customer's cart could not be loaded.");
  } finally {
    isLoading.value = false;
  }
};

const formatDateTime = (value: string | null): string => {
  if (!value) return '';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
};

onMounted(load);
</script>

<template>
  <div>
    <div v-if="isLoading && !cart" class="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
      <Loader2 class="w-4 h-4 animate-spin text-primary" aria-hidden="true" /> Loading cart...
    </div>
    <div v-else-if="error" class="m-5 p-4 rounded-xl border border-destructive/30 bg-destructive/5 text-sm" role="alert">
      <p class="font-medium">{{ error }}</p>
      <button type="button" class="mt-2 text-xs font-bold text-primary hover:underline" @click="load">Try again</button>
    </div>
    <p v-else-if="!cart || cart.items.length === 0" class="py-12 text-center text-sm text-muted-foreground">The cart is empty.</p>
    <template v-else>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
              <th scope="col" class="px-5 py-3">Product</th>
              <th scope="col" class="px-5 py-3 text-right">Price</th>
              <th scope="col" class="px-5 py-3 text-right">Qty</th>
              <th scope="col" class="px-5 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-for="item in cart.items" :key="item.id">
              <td class="px-5 py-3">
                <div class="flex items-center gap-3 min-w-0">
                  <img
                    v-if="item.product.default_image?.image && !brokenImages.has(item.id)"
                    :src="item.product.default_image.image"
                    :alt="item.product.default_image.alt_text || item.product.name"
                    class="w-10 h-10 rounded-lg object-cover border border-border shrink-0"
                    loading="lazy"
                    @error="brokenImages.add(item.id)"
                  />
                  <span v-else class="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0" aria-hidden="true">
                    <ImageOff class="w-4 h-4 text-muted-foreground" />
                  </span>
                  <NuxtLink :to="`/product/${item.product.slug}/`" target="_blank" class="font-semibold hover:text-primary hover:underline line-clamp-2">{{ item.product.name }}</NuxtLink>
                </div>
              </td>
              <td class="px-5 py-3 text-right whitespace-nowrap">{{ formatCurrency(Number(item.product.current_selling_price)) }}</td>
              <td class="px-5 py-3 text-right">{{ item.quantity }}</td>
              <td class="px-5 py-3 text-right font-semibold whitespace-nowrap">{{ formatCurrency(Number(item.line_total)) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="border-t border-border">
              <td class="px-5 py-3 text-xs text-muted-foreground">Updated {{ formatDateTime(cart.updated_at) }}</td>
              <td class="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-muted-foreground">Subtotal</td>
              <td class="px-5 py-3 text-right font-semibold">{{ cart.total_quantity }}</td>
              <td class="px-5 py-3 text-right font-extrabold whitespace-nowrap">{{ formatCurrency(Number(cart.subtotal)) }}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p class="px-5 pb-4 text-xs text-muted-foreground">Prices are the products' current prices.</p>
    </template>
  </div>
</template>
