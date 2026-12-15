<!-- File: /components/admin/sms/AdminSmsCampaignForm.vue -->
<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { Loader2, X } from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useSmsService } from '@/composables/useSmsService';
import { useCustomerService } from '@/composables/useCustomerService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import type { CustomerItem, SmsAudienceType, SmsCampaign, SmsContactList, SmsSenderType, SmsTemplate } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import AdminSmsMessageField from '@/components/admin/sms/AdminSmsMessageField.vue';
import { SENDER_TYPE_HINTS, SENDER_TYPE_LABELS } from '@/utils/smsCampaign';

/** Create or edit a draft campaign: name, message (or a template), audience. */
const props = defineProps<{ isOpen: boolean; campaign?: SmsCampaign | null }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'saved', campaign: SmsCampaign): void }>();

const smsService = useSmsService();
const customerService = useCustomerService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError } = useToast();

const name = ref('');
const message = ref('');
const templateId = ref<number | null>(null);
const audience = ref<SmsAudienceType>('ALL');
const senderType = ref<SmsSenderType>('MASKED');
const selected = ref<CustomerItem[]>([]);
const errors = ref<Record<string, string>>({});
const isSaving = ref(false);

const templates = ref<SmsTemplate[]>([]);
const contactLists = ref<SmsContactList[]>([]);
const selectedLists = ref<number[]>([]);
const canUseLists = computed(() => hasPermission('sms_api.view_smscontactlist'));
const canUseTemplates = computed(() => hasPermission('sms_api.view_smstemplate'));

// Customer search
const customerQuery = ref('');
const debouncedCustomerQuery = refDebounced(customerQuery, 300);
const customerResults = ref<CustomerItem[]>([]);
const isSearching = ref(false);

const isEdit = computed(() => !!props.campaign);

watch(
  () => props.isOpen,
  async (open) => {
    if (!open) return;
    errors.value = {};
    customerQuery.value = '';
    customerResults.value = [];
    const c = props.campaign;
    name.value = c?.name ?? '';
    message.value = c?.message ?? '';
    templateId.value = c?.template ?? null;
    audience.value = c?.audience_type ?? 'ALL';
    senderType.value = c?.sender_type ?? 'MASKED';
    selected.value = [];
    selectedLists.value = c?.contact_lists ? [...c.contact_lists] : [];
    if (canUseLists.value) {
      try {
        contactLists.value = (await smsService.getSmsContactLists({ page_size: 100 })).results ?? [];
      } catch {
        contactLists.value = [];
      }
    }
    if (canUseTemplates.value && !templates.value.length) {
      try {
        templates.value = (await smsService.getSmsTemplates({ page_size: 100 })).results ?? [];
      } catch {
        templates.value = [];
      }
    }
    if (c && c.audience_type === 'SELECTED' && c.customers.length) {
      const rows = await Promise.all(c.customers.map((id) => customerService.getCustomer(id).catch(() => null)));
      selected.value = rows.filter((row): row is NonNullable<typeof row> => !!row);
    }
  },
  { immediate: true }
);

watch(debouncedCustomerQuery, async (term) => {
  const text = term.trim();
  if (!text) {
    customerResults.value = [];
    return;
  }
  isSearching.value = true;
  try {
    const res = await customerService.getCustomers({ search: text, page_size: 8, is_active: true });
    const chosen = new Set(selected.value.map((row) => row.id));
    customerResults.value = res.results.filter((row) => !chosen.has(row.id));
  } catch {
    customerResults.value = [];
  } finally {
    isSearching.value = false;
  }
});

const addCustomer = (row: CustomerItem) => {
  selected.value = [...selected.value, row];
  customerResults.value = customerResults.value.filter((r) => r.id !== row.id);
};
const removeCustomer = (id: number) => {
  selected.value = selected.value.filter((row) => row.id !== id);
};

const onTemplateChange = () => {
  const template = templates.value.find((t) => t.id === templateId.value);
  if (template) message.value = template.body;
};

const firstError = (value: unknown): string => (Array.isArray(value) ? String(value[0]) : String(value ?? ''));

const save = async () => {
  if (isSaving.value) return;
  errors.value = {};
  if (!name.value.trim()) errors.value.name = 'Enter a name.';
  if (!message.value.trim()) errors.value.message = 'Write the message or choose a template.';
  if (audience.value === 'SELECTED' && !selected.value.length) errors.value.customers = 'Choose at least one customer.';
  if (audience.value === 'NONE' && !selectedLists.value.length) errors.value.contact_lists = 'Choose at least one imported list.';
  if (Object.keys(errors.value).length) return;
  isSaving.value = true;
  try {
    const payload = {
      name: name.value.trim(),
      template: templateId.value,
      message: message.value,
      sender_type: senderType.value,
      audience_type: audience.value,
      customers: audience.value === 'SELECTED' ? selected.value.map((row) => row.id) : [],
      contact_lists: selectedLists.value
    };
    const saved = props.campaign
      ? await smsService.updateSmsCampaign(props.campaign.id, payload)
      : await smsService.createSmsCampaign(payload);
    toastSuccess(props.campaign ? 'Campaign updated.' : 'Campaign created as a draft. Nothing has been sent.');
    emit('saved', saved);
  } catch (err: unknown) {
    const data = (err as { data?: Record<string, unknown> })?.data;
    const fields = ['name', 'message', 'sender_type', 'customers', 'contact_lists', 'audience_type', 'template', 'non_field_errors'] as const;
    if (data && typeof data === 'object' && fields.some((f) => data[f])) {
      for (const f of fields) if (data[f]) errors.value[f === 'non_field_errors' ? 'message' : f] = firstError(data[f]);
    } else {
      handleApiError(err, 'Failed to save the campaign.');
    }
  } finally {
    isSaving.value = false;
  }
};
</script>

<template>
  <UiAdminModal :is-open="isOpen" max-width="max-w-2xl" :show-close-button="false" @close="emit('close')">
    <form class="w-full flex flex-col max-h-[85vh]" novalidate @submit.prevent="save">
      <div class="p-6 border-b border-border">
        <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">SMS campaign</span>
        <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">{{ isEdit ? 'Edit campaign' : 'New campaign' }}</h2>
        <p class="text-xs text-muted-foreground mt-1">
          <template v-if="campaign?.status === 'SCHEDULED'">Saving keeps this campaign scheduled at its time. You can change the time from the campaign page.</template>
          <template v-else>Saving creates a draft. Nothing is sent until you send it from the campaign page.</template>
        </p>
      </div>

      <div class="p-6 space-y-5 overflow-y-auto">
        <div class="space-y-1.5">
          <label for="camp-name" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Campaign name</label>
          <input
            id="camp-name"
            v-model="name"
            type="text"
            maxlength="120"
            placeholder="Victory Day greeting"
            class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
          />
          <p v-if="errors.name" class="text-xs font-semibold text-destructive" role="alert">{{ errors.name }}</p>
        </div>

        <div v-if="canUseTemplates && templates.length" class="space-y-1.5">
          <label for="camp-template" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Start from a template (optional)</label>
          <select
            id="camp-template"
            v-model="templateId"
            class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            @change="onTemplateChange"
          >
            <option :value="null">No template (write the message)</option>
            <option v-for="template in templates" :key="template.id" :value="template.id">{{ template.name }}</option>
          </select>
        </div>

        <div>
          <AdminSmsMessageField id="camp-message" v-model="message" :rows="6" />
          <p v-if="errors.message" class="text-xs font-semibold text-destructive mt-1" role="alert">{{ errors.message }}</p>
        </div>

        <fieldset class="space-y-1.5">
          <legend class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Sender</legend>
          <div class="flex flex-wrap items-center gap-x-6 gap-y-1.5">
            <label v-for="(label, value) in SENDER_TYPE_LABELS" :key="value" class="flex items-center gap-2 text-sm text-foreground">
              <input v-model="senderType" type="radio" name="camp-sender" :value="value" class="accent-primary" />
              {{ label }}
            </label>
          </div>
          <p class="text-[11px] text-muted-foreground">{{ SENDER_TYPE_HINTS[senderType] }}</p>
          <p v-if="errors.sender_type" class="text-xs font-semibold text-destructive" role="alert">{{ errors.sender_type }}</p>
        </fieldset>

        <fieldset class="space-y-2">
          <legend class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Who gets it</legend>
          <label class="flex items-center gap-2 text-sm text-foreground">
            <input v-model="audience" type="radio" value="ALL" class="accent-primary" />
            All customers
          </label>
          <label class="flex items-center gap-2 text-sm text-foreground">
            <input v-model="audience" type="radio" value="SELECTED" class="accent-primary" />
            Selected customers
          </label>
          <label v-if="canUseLists" class="flex items-center gap-2 text-sm text-foreground">
            <input v-model="audience" type="radio" value="NONE" class="accent-primary" />
            Imported lists only (no customers)
          </label>
          <p class="text-[11px] text-muted-foreground">
            Numbers that are invalid, opted out of promotional SMS, on the do-not-message list, or shared with someone already in the audience are skipped. You can check this before sending.
          </p>

          <div v-if="audience === 'SELECTED'" class="space-y-2 pt-1">
            <input
              v-model="customerQuery"
              type="search"
              placeholder="Search customers by name, email or phone..."
              aria-label="Search customers"
              class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            <ul v-if="customerResults.length" class="border border-border rounded-lg divide-y divide-border bg-card max-h-48 overflow-y-auto">
              <li v-for="row in customerResults" :key="row.id">
                <button type="button" class="w-full text-left px-3 py-2 hover:bg-muted/50 text-sm" @click="addCustomer(row)">
                  <span class="font-semibold text-foreground">{{ row.full_name || 'No name' }}</span>
                  <span class="text-xs text-muted-foreground"> · {{ row.phone || 'no phone' }} · {{ row.email }}</span>
                </button>
              </li>
            </ul>
            <p v-else-if="isSearching" class="text-xs text-muted-foreground">Searching...</p>
            <div v-if="selected.length" class="flex flex-wrap gap-1.5">
              <span
                v-for="row in selected"
                :key="row.id"
                class="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold"
              >
                {{ row.full_name || row.email }}
                <button type="button" class="p-0.5 rounded-full hover:bg-primary/20" :aria-label="`Remove ${row.full_name || row.email}`" @click="removeCustomer(row.id)">
                  <X class="w-3 h-3" />
                </button>
              </span>
            </div>
            <p v-else class="text-xs text-muted-foreground">No customers chosen yet.</p>
            <p v-if="errors.customers" class="text-xs font-semibold text-destructive" role="alert">{{ errors.customers }}</p>
          </div>
        </fieldset>

        <fieldset v-if="canUseLists" class="space-y-2">
          <legend class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
            Imported lists{{ audience === 'NONE' ? '' : ' (optional, added to the customers above)' }}
          </legend>
          <p v-if="!contactLists.length" class="text-xs text-muted-foreground">
            No lists yet. <NuxtLink to="/admin/sms/lists/" class="font-semibold text-primary hover:underline">Import one</NuxtLink> first.
          </p>
          <label v-for="item in contactLists" :key="item.id" class="flex items-center gap-2 text-sm text-foreground">
            <input v-model="selectedLists" type="checkbox" :value="item.id" class="accent-primary" />
            <span>{{ item.name }} <span class="text-xs text-muted-foreground">· {{ item.contact_count }} numbers</span></span>
          </label>
          <p v-if="errors.contact_lists" class="text-xs font-semibold text-destructive" role="alert">{{ errors.contact_lists }}</p>
        </fieldset>
      </div>

      <div class="p-6 pt-4 border-t border-border flex items-center justify-end gap-2">
        <UiButton type="button" variant="outline" class="rounded-xl h-10 px-4 font-bold text-xs" @click="emit('close')">Cancel</UiButton>
        <UiButton type="submit" variant="primary" class="rounded-xl h-10 px-5 gap-1.5 font-bold text-xs" :disabled="isSaving">
          <Loader2 v-if="isSaving" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ isEdit ? 'Save changes' : 'Create draft' }}</span>
        </UiButton>
      </div>
    </form>
  </UiAdminModal>
</template>
