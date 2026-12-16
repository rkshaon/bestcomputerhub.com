<!-- File: /components/admin/customers/AdminCustomerInfoPanel.vue -->
<script setup lang="ts">
import { Pencil, Mail, Phone, UserRound, Facebook, CalendarDays, Clock, StickyNote, CheckCircle2, MessageSquare } from 'lucide-vue-next';
import UiCopyButton from '@/components/ui/UiCopyButton.vue';
import type { CustomerDetail } from '@/types';

/** Left panel of the admin customer details page: basic profile info. */
defineProps<{
  customer: CustomerDetail;
  /** Staff with customer_api.change_customerprofile can opt the customer out or back in. */
  canChangeSmsOptOut?: boolean;
  isChangingSmsOptOut?: boolean;
  /** Staff with customer_api.change_customer_phone, for a customer account. */
  canEditPhone?: boolean;
  /** From the verification endpoint; the mark shows only when true. */
  emailVerified?: boolean;
}>();

defineEmits<{ (e: 'toggle-sms-opt-out'): void; (e: 'edit-phone'): void }>();

const TYPE_LABELS: Record<string, string> = { WEBSITE: 'Website', POS: 'POS', FACEBOOK: 'Facebook' };

const formatDate = (value: string | null | undefined): string => {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? '—'
    : parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const rowClass = 'flex items-start gap-3 text-sm';
const iconClass = 'w-4 h-4 text-muted-foreground shrink-0 mt-0.5';
const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-muted-foreground';
</script>

<template>
  <aside class="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4" aria-labelledby="customer-info-heading">
    <h2 id="customer-info-heading" class="text-base font-bold">Customer Information</h2>
    <dl class="space-y-4">
      <div :class="rowClass">
        <Mail :class="iconClass" aria-hidden="true" />
        <div class="min-w-0">
          <dt :class="labelClass">Email</dt>
          <dd class="break-all">
            <a v-if="customer.email" :href="`mailto:${customer.email}`" class="text-primary hover:underline">{{ customer.email }}</a>
            <span v-else class="text-muted-foreground">—</span>
            <UiCopyButton :value="customer.email" label="email address" class="ml-1" />
            <span
              v-if="customer.email && emailVerified === true"
              class="ml-1.5 inline-flex items-center gap-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400"
              title="Email verified"
            ><CheckCircle2 class="w-3 h-3" aria-hidden="true" /> Verified</span>
          </dd>
        </div>
      </div>
      <div :class="rowClass">
        <Phone :class="iconClass" aria-hidden="true" />
        <div class="min-w-0">
          <dt :class="labelClass">Phone</dt>
          <dd class="break-all">
            <a v-if="customer.phone" :href="`tel:${customer.phone}`" class="text-primary hover:underline">{{ customer.phone }}</a>
            <span v-else class="text-muted-foreground">—</span>
            <UiCopyButton :value="customer.phone" label="phone number" class="ml-1" />
            <button
              v-if="canEditPhone"
              id="customer-edit-phone"
              type="button"
              class="ml-1 inline-flex items-center gap-1 h-6 px-1.5 rounded-md text-xs font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer align-middle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              :aria-label="customer.phone ? 'Edit phone number' : 'Add phone number'"
              @click="$emit('edit-phone')"
            >
              <Pencil class="w-3 h-3" aria-hidden="true" />{{ customer.phone ? 'Edit' : 'Add' }}
            </button>
            <span
              v-if="customer.phone && customer.phone_verified === true"
              class="ml-1.5 inline-flex items-center gap-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400"
              title="Phone verified"
            ><CheckCircle2 class="w-3 h-3" aria-hidden="true" /> Verified</span>
            <span
              v-else-if="customer.phone && customer.phone_verified === false"
              class="ml-1.5 text-xs font-bold text-amber-600 dark:text-amber-400"
              title="The account phone is not verified"
            >Not verified</span>
          </dd>
        </div>
      </div>
      <div :class="rowClass">
        <UserRound :class="iconClass" aria-hidden="true" />
        <div>
          <dt :class="labelClass">Type · Status</dt>
          <dd>{{ TYPE_LABELS[customer.customer_type] ?? customer.customer_type }} · {{ customer.is_active ? 'Active' : 'Inactive' }}</dd>
        </div>
      </div>
      <div :class="rowClass">
        <Facebook :class="iconClass" aria-hidden="true" />
        <div class="min-w-0">
          <dt :class="labelClass">Facebook</dt>
          <dd class="break-all">
            <a v-if="customer.facebook_profile_url" :href="customer.facebook_profile_url" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline">View profile</a>
            <span v-else class="text-muted-foreground">—</span>
          </dd>
        </div>
      </div>
      <div :class="rowClass">
        <CalendarDays :class="iconClass" aria-hidden="true" />
        <div>
          <dt :class="labelClass">Member since</dt>
          <dd>{{ formatDate(customer.created_at) }}</dd>
        </div>
      </div>
      <div :class="rowClass">
        <Clock :class="iconClass" aria-hidden="true" />
        <div>
          <dt :class="labelClass">Last updated</dt>
          <dd>{{ formatDate(customer.updated_at) }}</dd>
        </div>
      </div>
      <div :class="rowClass">
        <MessageSquare :class="iconClass" aria-hidden="true" />
        <div class="min-w-0">
          <dt :class="labelClass">Promotional SMS</dt>
          <dd>
            <span v-if="customer.sms_marketing_opt_out" class="font-semibold text-amber-600 dark:text-amber-400">Opted out</span>
            <span v-else class="font-semibold text-emerald-600 dark:text-emerald-400">Subscribed</span>
            <span v-if="customer.sms_marketing_changed_at" class="block text-xs text-muted-foreground">
              Changed {{ formatDate(customer.sms_marketing_changed_at) }}{{ customer.sms_marketing_changed_by === 'CUSTOMER' ? ' by the customer' : customer.sms_marketing_changed_by === 'STAFF' ? ' by staff' : '' }}
            </span>
            <button
              v-if="canChangeSmsOptOut"
              type="button"
              class="mt-1 text-xs font-bold text-primary hover:underline disabled:opacity-50"
              :disabled="isChangingSmsOptOut"
              @click="$emit('toggle-sms-opt-out')"
            >
              {{ isChangingSmsOptOut ? 'Saving...' : customer.sms_marketing_opt_out ? 'Opt back in' : 'Opt out' }}
            </button>
          </dd>
        </div>
      </div>
      <div :class="rowClass">
        <StickyNote :class="iconClass" aria-hidden="true" />
        <div class="min-w-0">
          <dt :class="labelClass">Staff note</dt>
          <dd class="whitespace-pre-line break-words" :class="customer.notes ? '' : 'text-muted-foreground'">{{ customer.notes || 'No note.' }}</dd>
        </div>
      </div>
    </dl>
  </aside>
</template>
