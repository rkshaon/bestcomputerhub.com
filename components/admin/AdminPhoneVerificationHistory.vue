<!-- File: /components/admin/AdminPhoneVerificationHistory.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import { usePhoneVerificationHistory, type PhoneVerificationRecord } from '@/composables/usePhoneVerificationHistory';
import { extractErrorMessage } from '@/composables/useToast';
import UiCopyButton from '@/components/ui/UiCopyButton.vue';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiPagination from '@/components/ui/UiPagination.vue';

/** Read-only phone verification history of one account (GET /api/v1/phone-verifications/?user=). */
const props = defineProps<{ userId: number | string }>();

const PAGE_SIZE = 10;
const { getHistory } = usePhoneVerificationHistory();
const records = ref<PhoneVerificationRecord[]>([]);
const count = ref(0);
const page = ref(1);
const isLoading = ref(false);
const error = ref<string | null>(null);

const STATUS: Record<PhoneVerificationRecord['status'], { label: string; variant: 'success' | 'warning' | 'error' | 'secondary' }> = {
  VERIFIED: { label: 'Verified', variant: 'success' },
  PENDING: { label: 'Waiting for code', variant: 'warning' },
  EXPIRED: { label: 'Expired', variant: 'secondary' },
  LOCKED: { label: 'Locked (too many wrong codes)', variant: 'error' }
};

const load = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    const data = await getHistory(props.userId, page.value, PAGE_SIZE);
    records.value = data.results;
    count.value = data.count;
  } catch (err) {
    error.value = extractErrorMessage(err, 'The phone verification history could not be loaded.');
  } finally {
    isLoading.value = false;
  }
};

const changePage = (value: number) => {
  page.value = value;
  load();
};

const formatDateTime = (value: string | null): string => {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

watch(() => props.userId, () => { page.value = 1; load(); }, { immediate: true });
</script>

<template>
  <div>
    <div v-if="isLoading && records.length === 0" class="py-10 flex items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
      <Loader2 class="w-4 h-4 animate-spin text-primary" aria-hidden="true" /> Loading history...
    </div>
    <div v-else-if="error" class="m-4 p-4 rounded-xl border border-destructive/30 bg-destructive/5 text-sm" role="alert">
      <p class="font-medium">{{ error }}</p>
      <button type="button" class="mt-2 text-xs font-bold text-primary hover:underline" @click="load">Try again</button>
    </div>
    <p v-else-if="records.length === 0" class="py-10 text-center text-sm text-muted-foreground">
      No verification code has been sent to this account yet.
    </p>
    <template v-else>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
              <th scope="col" class="px-4 py-3">Sent</th>
              <th scope="col" class="px-4 py-3">Phone</th>
              <th scope="col" class="px-4 py-3">Wrong codes</th>
              <th scope="col" class="px-4 py-3">Status</th>
              <th scope="col" class="px-4 py-3">Verified at</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-for="record in records" :key="record.id" class="hover:bg-muted/40">
              <td class="px-4 py-3 text-muted-foreground whitespace-nowrap">{{ formatDateTime(record.created_at) }}</td>
              <td class="px-4 py-3 font-mono text-xs whitespace-nowrap">{{ record.phone }}<UiCopyButton :value="record.phone" label="phone number" class="ml-1" /></td>
              <td class="px-4 py-3">{{ record.attempts }}</td>
              <td class="px-4 py-3">
                <UiBadge :variant="STATUS[record.status].variant" size="sm">{{ STATUS[record.status].label }}</UiBadge>
              </td>
              <td class="px-4 py-3 text-muted-foreground whitespace-nowrap">{{ formatDateTime(record.verified_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPagination
        v-if="count > PAGE_SIZE"
        :current-page="page"
        :total-pages="Math.ceil(count / PAGE_SIZE)"
        :total-count="count"
        :items-per-page="PAGE_SIZE"
        item-label="codes"
        @update:current-page="changePage"
      />
    </template>
  </div>
</template>
