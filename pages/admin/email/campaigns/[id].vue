<!-- File: /pages/admin/email/campaigns/[id].vue -->
<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { ChevronLeft, Loader2, Send, Ban, Pencil, Eye, AlertTriangle } from 'lucide-vue-next';
import { useEmailService } from '@/composables/useEmailService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { EMAIL_SKIP_REASON_LABELS } from '@/utils/emailCampaign';
import { CAMPAIGN_STATUS_LABELS, audienceLabel, campaignStatusVariant, formatCampaignTime } from '@/utils/smsCampaign';
import type { EmailCampaign, EmailCampaignPreview } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiButton from '@/components/ui/Button.vue';
import AdminEmailCampaignForm from '@/components/admin/email/AdminEmailCampaignForm.vue';
import AdminEmailCampaignProgressCards from '@/components/admin/email/AdminEmailCampaignProgressCards.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';

definePageMeta({ layout: false });
useSeoMeta({ title: 'Email Campaign', robots: 'noindex, nofollow' });

const route = useRoute();
const campaignId = String(route.params.id);
const emailService = useEmailService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();

const canChange = computed(() => hasPermission('email_api.change_emailcampaign'));
const canSend = computed(() => hasPermission('email_api.send_email_campaign'));

const campaign = ref<EmailCampaign | null>(null);
const isLoading = ref(true);
const errorMsg = ref<string | null>(null);

const isDraft = computed(() => campaign.value?.status === 'DRAFT');
const isScheduled = computed(() => campaign.value?.status === 'SCHEDULED');
const isSending = computed(() => campaign.value?.status === 'SENDING');
const canCancel = computed(() => !!campaign.value && ['DRAFT', 'SCHEDULED', 'SENDING'].includes(campaign.value.status));

const load = async (silent = false) => {
  if (!silent) isLoading.value = true;
  try {
    campaign.value = await emailService.getEmailCampaign(campaignId);
    errorMsg.value = null;
  } catch (err: unknown) {
    if (!silent) errorMsg.value = extractErrorMessage(err, 'Failed to load the campaign.');
  } finally {
    isLoading.value = false;
  }
};

// Progress moves on its own while a campaign is sending (or about to start).
let timer: ReturnType<typeof setInterval> | null = null;
onMounted(() => {
  load();
  timer = setInterval(() => {
    if (isSending.value || isScheduled.value) load(true);
  }, 8000);
});
onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});

const p = computed(() => campaign.value?.progress);
const total = computed(() => campaign.value?.total_recipients ?? 0);
const segments = computed(() => {
  if (!p.value || !total.value) return [];
  const rows = [
    { key: 'sent', label: 'Sent', value: p.value.sent, cls: 'bg-success' },
    { key: 'in_progress', label: 'In progress', value: p.value.in_progress, cls: 'bg-info' },
    { key: 'failed', label: 'Failed', value: p.value.failed, cls: 'bg-destructive' },
    { key: 'skipped', label: 'Skipped', value: p.value.skipped, cls: 'bg-warning' },
    { key: 'cancelled', label: 'Cancelled', value: p.value.cancelled, cls: 'bg-muted-foreground/40' },
    { key: 'pending', label: 'Waiting', value: p.value.pending, cls: 'bg-muted' }
  ];
  return rows.map((row) => ({ ...row, pct: (row.value / total.value) * 100 }));
});

// Sent / Failed cards: this campaign's messages in the email log, filtered by status.
const openMessages = (statuses: number[]) => {
  if (!campaign.value) return;
  navigateTo({ path: '/admin/email/', query: { campaign: String(campaign.value.id), status: statuses.join(',') } });
};

// Edit
const isEditOpen = ref(false);
const onSaved = (saved: EmailCampaign) => {
  campaign.value = saved;
  isEditOpen.value = false;
  preview.value = null;
};

// Preview of the audience (draft or scheduled)
const preview = ref<EmailCampaignPreview | null>(null);
const isPreviewing = ref(false);
const previewError = ref<string | null>(null);
const loadPreview = async () => {
  isPreviewing.value = true;
  previewError.value = null;
  try {
    preview.value = await emailService.previewEmailCampaign(Number(campaignId));
  } catch (err: unknown) {
    preview.value = null;
    previewError.value = extractErrorMessage(err, 'Failed to check the audience.');
  } finally {
    isPreviewing.value = false;
  }
};

// Test send
const testEmail = ref('');
const testError = ref<string | null>(null);
const isTesting = ref(false);
const sendTest = async () => {
  testError.value = null;
  isTesting.value = true;
  try {
    await emailService.testSendEmailCampaign(Number(campaignId), testEmail.value);
    toastSuccess('Test email queued. It is filled in with your own name; check the email log for the result.');
  } catch (err: unknown) {
    const data = (err as { data?: Record<string, unknown> })?.data;
    const emailErr = data?.email;
    testError.value = emailErr ? String(Array.isArray(emailErr) ? emailErr[0] : emailErr) : extractErrorMessage(err, 'Failed to send the test email.');
  } finally {
    isTesting.value = false;
  }
};

// Send now / schedule
const isSendOpen = ref(false);
const sendMode = ref<'now' | 'schedule'>('now');
const scheduleAt = ref('');
const sendError = ref<string | null>(null);
const isSendingNow = ref(false);

const openSend = async () => {
  // A scheduled campaign is usually moved to another time.
  sendMode.value = isScheduled.value ? 'schedule' : 'now';
  scheduleAt.value = '';
  sendError.value = null;
  isSendOpen.value = true;
  await loadPreview();
};

const confirmSend = async () => {
  if (isSendingNow.value) return;
  sendError.value = null;
  if (sendMode.value === 'schedule' && !scheduleAt.value) {
    sendError.value = 'Choose the date and time to send.';
    return;
  }
  isSendingNow.value = true;
  try {
    const at = sendMode.value === 'schedule' ? `${scheduleAt.value}:00` : null;
    campaign.value = await emailService.sendEmailCampaign(Number(campaignId), at);
    isSendOpen.value = false;
    preview.value = null;
    toastSuccess(at ? 'Campaign scheduled.' : 'Campaign started. Messages go out batch by batch.');
  } catch (err: unknown) {
    const data = (err as { data?: Record<string, unknown> })?.data;
    const detail = data?.scheduled_at ?? data?.detail ?? data?.non_field_errors;
    sendError.value = detail ? String(Array.isArray(detail) ? detail[0] : detail) : extractErrorMessage(err, 'Failed to send the campaign.');
  } finally {
    isSendingNow.value = false;
  }
};

// Cancel
const isCancelOpen = ref(false);
const isCancelling = ref(false);
const confirmCancel = async () => {
  if (isCancelling.value) return;
  isCancelling.value = true;
  try {
    campaign.value = await emailService.cancelEmailCampaign(Number(campaignId));
    isCancelOpen.value = false;
    toastSuccess('Campaign cancelled.');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to cancel the campaign.');
  } finally {
    isCancelling.value = false;
  }
};
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">Email campaign</h1>
      </div>
    </template>
    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton :loading="isLoading" @click="load()" />
      </AdminHeaderActions>
    </template>

    <div class="space-y-5 animate-in fade-in duration-500 max-w-4xl">
      <NuxtLink to="/admin/email/campaigns/" class="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground">
        <ChevronLeft class="w-4 h-4" /> All campaigns
      </NuxtLink>

      <div v-if="isLoading && !campaign" class="h-40 flex items-center justify-center"><Loader2 class="w-6 h-6 animate-spin text-primary" /></div>
      <div v-else-if="errorMsg" class="p-6 bg-card border border-border rounded-2xl text-sm text-destructive" role="alert">{{ errorMsg }}</div>

      <template v-else-if="campaign">
        <section class="bg-card border border-border rounded-2xl p-5 space-y-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="text-xl font-display font-extrabold text-foreground">{{ campaign.name }}</h2>
              <p class="text-xs text-muted-foreground mt-1">
                Created {{ formatCampaignTime(campaign.created_at) }}
                <template v-if="campaign.status === 'SCHEDULED'"> · sends {{ formatCampaignTime(campaign.scheduled_at) }}</template>
                <template v-if="campaign.started_at"> · started {{ formatCampaignTime(campaign.started_at) }}</template>
                <template v-if="campaign.finished_at"> · finished {{ formatCampaignTime(campaign.finished_at) }}</template>
              </p>
            </div>
            <UiBadge :variant="campaignStatusVariant(campaign.status)" size="sm">{{ CAMPAIGN_STATUS_LABELS[campaign.status] }}</UiBadge>
          </div>

          <div class="space-y-1.5">
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Subject</p>
            <p class="text-sm text-foreground break-words bg-muted/30 border border-border rounded-lg p-3">{{ campaign.subject }}</p>
          </div>

          <div class="space-y-1.5">
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Body</p>
            <div class="border border-border rounded-lg overflow-hidden">
              <iframe sandbox="" :srcdoc="campaign.body" title="Email body" class="w-full h-56 bg-white"></iframe>
            </div>
          </div>

          <p class="text-sm text-foreground">
            <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground mr-2">Audience</span>
            {{ audienceLabel(campaign) }}
          </p>

          <div class="flex flex-wrap gap-2 pt-1">
            <UiButton v-if="(isDraft || isScheduled) && canChange" variant="outline" class="rounded-xl h-9 px-3.5 gap-1.5 font-bold text-xs" @click="isEditOpen = true">
              <Pencil class="w-3.5 h-3.5" /> Edit
            </UiButton>
            <UiButton v-if="(isDraft || isScheduled)" variant="outline" class="rounded-xl h-9 px-3.5 gap-1.5 font-bold text-xs" :disabled="isPreviewing" @click="loadPreview">
              <Loader2 v-if="isPreviewing" class="w-3.5 h-3.5 animate-spin" />
              <Eye v-else class="w-3.5 h-3.5" /> Check audience
            </UiButton>
            <UiButton v-if="(isDraft || isScheduled) && canSend" variant="primary" class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs" @click="openSend">
              <Send class="w-3.5 h-3.5" /> {{ isScheduled ? 'Change time or send now' : 'Send or schedule' }}
            </UiButton>
            <UiButton v-if="canCancel && canSend" variant="outline" class="rounded-xl h-9 px-3.5 gap-1.5 font-bold text-xs text-destructive border-destructive/30" @click="isCancelOpen = true">
              <Ban class="w-3.5 h-3.5" /> Cancel campaign
            </UiButton>
            <NuxtLink
              v-if="campaign.total_recipients"
              :to="`/admin/email/?campaign=${campaign.id}`"
              class="inline-flex items-center h-9 px-3.5 rounded-xl border border-border text-xs font-bold text-foreground hover:bg-muted/50"
            >
              View messages
            </NuxtLink>
          </div>
        </section>

        <!-- Test send -->
        <section v-if="canSend && campaign.status !== 'CANCELLED'" class="bg-card border border-border rounded-2xl p-5 space-y-2">
          <h3 class="text-sm font-bold text-foreground">Send a test</h3>
          <p class="text-xs text-muted-foreground">Sends this subject and body, filled in with your own name, to one address, like the campaign would. It is a real email.</p>
          <form class="flex flex-wrap items-start gap-2" novalidate @submit.prevent="sendTest">
            <input
              v-model="testEmail"
              type="email"
              placeholder="you@example.com"
              aria-label="Test email address"
              class="h-10 px-3 w-64 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            <UiButton type="submit" variant="outline" class="rounded-xl h-10 px-4 gap-1.5 font-bold text-xs" :disabled="isTesting">
              <Loader2 v-if="isTesting" class="w-3.5 h-3.5 animate-spin" />
              <span>Send test</span>
            </UiButton>
          </form>
          <p v-if="testError" class="text-xs font-semibold text-destructive" role="alert">{{ testError }}</p>
        </section>

        <!-- Audience preview -->
        <section v-if="previewError || preview" class="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h3 class="text-sm font-bold text-foreground">Audience right now</h3>
          <p v-if="previewError" class="text-sm text-destructive" role="alert">{{ previewError }}</p>
          <template v-if="preview">
            <p class="text-sm text-foreground">
              <strong>{{ preview.recipients }}</strong> {{ preview.recipients === 1 ? 'person' : 'people' }} would receive it.
              <span v-if="preview.from_lists" class="text-muted-foreground">({{ preview.from_customers }} customers, {{ preview.from_lists }} from imported lists)</span>
            </p>
            <ul v-if="preview.skipped_total" class="text-xs text-muted-foreground space-y-0.5">
              <li v-for="(count, reason) in preview.skipped" :key="reason">{{ count }} skipped: {{ EMAIL_SKIP_REASON_LABELS[reason] || reason }}</li>
            </ul>
            <ul v-if="preview.warnings.length" class="space-y-1">
              <li v-for="warning in preview.warnings" :key="warning" class="text-xs text-warning flex items-start gap-1.5">
                <AlertTriangle class="w-3.5 h-3.5 shrink-0 mt-px" /> <span>{{ warning }}</span>
              </li>
            </ul>
            <div v-if="preview.samples.length" class="space-y-2">
              <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Examples</p>
              <div v-for="sample in preview.samples" :key="sample.email" class="text-xs bg-muted/30 border border-border rounded-lg p-2.5">
                <span class="font-mono text-muted-foreground">{{ sample.email }}</span>
                <p class="text-foreground mt-0.5">{{ sample.subject }}</p>
              </div>
            </div>
          </template>
        </section>

        <!-- Summary cards: recipients, sent, failed, waiting, skipped -->
        <AdminEmailCampaignProgressCards v-if="campaign.total_recipients" :campaign="campaign" @open-log="openMessages" />

        <!-- Progress -->
        <section v-if="campaign.total_recipients" class="bg-card border border-border rounded-2xl p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-foreground">Progress</h3>
            <span class="text-xs text-muted-foreground tabular-nums">{{ campaign.total_recipients }} {{ campaign.total_recipients === 1 ? 'recipient' : 'recipients' }}</span>
          </div>
          <div class="flex h-3 w-full rounded-full overflow-hidden bg-muted" role="img" :aria-label="`${p?.sent ?? 0} sent of ${total}`">
            <div v-for="seg in segments" :key="seg.key" :class="seg.cls" :style="{ width: seg.pct + '%' }"></div>
          </div>
          <dl class="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-xs">
            <div v-for="seg in segments" :key="seg.key" class="flex items-center gap-2">
              <span :class="['w-2.5 h-2.5 rounded-sm', seg.cls]"></span>
              <dt class="text-muted-foreground">{{ seg.label }}</dt>
              <dd class="font-bold text-foreground tabular-nums">{{ seg.value }}</dd>
            </div>
          </dl>
          <p v-if="isSending" class="text-[11px] text-muted-foreground">Messages go out in batches, so this takes a few minutes. It updates by itself.</p>
          <ul v-if="Object.keys(campaign.skipped).length" class="text-[11px] text-muted-foreground space-y-0.5">
            <li v-for="(count, reason) in campaign.skipped" :key="reason">Left out at the start: {{ count }} {{ EMAIL_SKIP_REASON_LABELS[reason] || reason }}</li>
          </ul>
        </section>
      </template>
    </div>

    <AdminEmailCampaignForm :is-open="isEditOpen" :campaign="campaign" @close="isEditOpen = false" @saved="onSaved" />

    <!-- Send or schedule -->
    <UiAdminModal :is-open="isSendOpen" max-width="max-w-lg" :show-close-button="false" @close="isSendOpen = false">
      <div class="p-6 space-y-4">
        <h2 class="text-lg font-display font-black text-foreground">{{ isScheduled ? 'Change the time or send now?' : 'Send this campaign?' }}</h2>
        <p v-if="isScheduled" class="text-xs text-muted-foreground">Now scheduled for {{ formatCampaignTime(campaign?.scheduled_at) }}.</p>
        <div v-if="isPreviewing" class="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 class="w-4 h-4 animate-spin" /> Checking the audience...</div>
        <template v-else-if="preview">
          <p class="text-sm text-foreground">
            <strong>{{ preview.recipients }}</strong> {{ preview.recipients === 1 ? 'person' : 'people' }} will receive it.
            <span v-if="preview.skipped_total" class="text-muted-foreground"> {{ preview.skipped_total }} are skipped.</span>
          </p>
          <ul v-if="preview.warnings.length" class="space-y-1">
            <li v-for="warning in preview.warnings" :key="warning" class="text-xs text-warning flex items-start gap-1.5">
              <AlertTriangle class="w-3.5 h-3.5 shrink-0 mt-px" /> <span>{{ warning }}</span>
            </li>
          </ul>
        </template>
        <p v-else-if="previewError" class="text-sm text-destructive" role="alert">{{ previewError }}</p>

        <fieldset class="space-y-2">
          <label class="flex items-center gap-2 text-sm text-foreground">
            <input v-model="sendMode" type="radio" value="now" class="accent-primary" /> Send now (in batches)
          </label>
          <label class="flex items-center gap-2 text-sm text-foreground">
            <input v-model="sendMode" type="radio" value="schedule" class="accent-primary" /> Schedule
          </label>
          <div v-if="sendMode === 'schedule'" class="pl-6 space-y-1">
            <input
              v-model="scheduleAt"
              type="datetime-local"
              aria-label="Send at"
              class="h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            <p class="text-[11px] text-muted-foreground">Dhaka time. The audience is decided at that moment, so later changes are included.</p>
          </div>
        </fieldset>
        <p class="text-[11px] text-muted-foreground">Sending cannot be undone for messages already sent. You can cancel the rest at any time.</p>
        <p v-if="sendError" class="text-xs font-semibold text-destructive" role="alert">{{ sendError }}</p>

        <div class="flex items-center justify-end gap-2">
          <UiButton variant="outline" class="rounded-xl h-10 px-4 font-bold text-xs" @click="isSendOpen = false">Not yet</UiButton>
          <UiButton
            variant="primary"
            class="rounded-xl h-10 px-5 gap-1.5 font-bold text-xs"
            :disabled="isSendingNow || isPreviewing || !preview || !preview.recipients"
            @click="confirmSend"
          >
            <Loader2 v-if="isSendingNow" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ sendMode === 'schedule' ? 'Schedule' : 'Send now' }}</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>

    <!-- Cancel -->
    <UiAdminModal :is-open="isCancelOpen" max-width="max-w-md" :show-close-button="false" @close="isCancelOpen = false">
      <div class="p-6 space-y-4">
        <h2 class="text-lg font-display font-black text-foreground">Cancel this campaign?</h2>
        <p class="text-sm text-muted-foreground">
          Customers who have not been messaged yet will not receive it. Messages already handed to the mail server cannot be recalled. This cannot be undone.
        </p>
        <div class="flex items-center justify-end gap-2">
          <UiButton variant="outline" class="rounded-xl h-10 px-4 font-bold text-xs" @click="isCancelOpen = false">Keep it</UiButton>
          <UiButton variant="primary" class="rounded-xl h-10 px-4 gap-1.5 font-bold text-xs bg-destructive hover:bg-destructive/90" :disabled="isCancelling" @click="confirmCancel">
            <Loader2 v-if="isCancelling" class="w-3.5 h-3.5 animate-spin" />
            <span>Cancel campaign</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </NuxtLayout>
</template>
