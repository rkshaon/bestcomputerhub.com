<!-- File: /pages/admin/campaigns/[id].vue -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from '#app';
import { ArrowLeft, Copy, Eye, Loader2, RefreshCw, Rocket, Save, Trash2, XCircle } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';
import CampaignSelectionPicker from '@/features/admin/campaigns/components/CampaignSelectionPicker.vue';
import CampaignSkippedList from '@/features/admin/campaigns/components/CampaignSkippedList.vue';
import CampaignWorkflowModals from '@/features/admin/campaigns/components/CampaignWorkflowModals.vue';
import { useCampaignWorkflows } from '@/features/admin/campaigns/composables/useCampaignWorkflows';
import { useCampaignService } from '@/composables/useCampaignService';
import { useBannerService } from '@/composables/useBannerService';
import { useCmsService } from '@/composables/useCmsService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { extractErrorMessage, handleApiError, toastSuccess } from '@/composables/useToast';
import {
  CAMPAIGN_PERMISSIONS,
  buildCampaignPayload,
  campaignPhaseBadgeClass,
  bannerPickerLabel,
  campaignPhaseLabel,
  emptyCampaignForm,
  extractCampaignConflicts,
  formFromCampaign,
  getCampaignActions,
  validateCampaignForm,
  type CampaignConflict,
  type CampaignFormErrors
} from '@/utils/campaign';
import { cn } from '@/utils';
import type { Banner, CampaignDetail, CampaignPreview, CampaignSkippedProduct } from '@/types';

definePageMeta({ layout: 'admin' });

const route = useRoute();
const campaignService = useCampaignService();
const bannerService = useBannerService();
const cmsService = useCmsService();
const { hasPermission } = useAdminPermissions();

const rawId = computed(() => String(route.params.id ?? ''));
const isNew = computed(() => rawId.value === 'new');

const can = computed(() => ({
  add: hasPermission(CAMPAIGN_PERMISSIONS.add),
  change: hasPermission(CAMPAIGN_PERMISSIONS.change),
  delete: hasPermission(CAMPAIGN_PERMISSIONS.delete),
  publish: hasPermission(CAMPAIGN_PERMISSIONS.publish),
  cancel: hasPermission(CAMPAIGN_PERMISSIONS.cancel)
}));

const campaign = ref<CampaignDetail | null>(null);
const form = ref(emptyCampaignForm());
const errors = ref<CampaignFormErrors>({});
const conflicts = ref<CampaignConflict[]>([]);
const leftOut = ref<CampaignSkippedProduct[]>([]);
const preview = ref<CampaignPreview | null>(null);
const isLoading = ref(false);
const isSaving = ref(false);
const isPreviewing = ref(false);
const banners = ref<Banner[]>([]);
const pages = ref<Array<{ id: number; title: string }>>([]);

const phase = computed(() => campaign.value?.phase ?? 'DRAFT');
const actions = computed(() =>
  campaign.value ? getCampaignActions(campaign.value.phase, can.value) : null
);
// A live campaign locks its rule, start and products so prices do not move
// under customers; an ended or cancelled one is read-only.
const finished = computed(() => phase.value === 'ENDED' || phase.value === 'CANCELLED');
const isLive = computed(() => phase.value === 'LIVE');
const canSave = computed(() =>
  isNew.value ? can.value.add : !!actions.value?.edit
);
const lockEverything = computed(() => !canSave.value || finished.value);
// An ended or cancelled campaign can only lose its banner and page links.
const canUnlink = computed(() => !isNew.value && !!actions.value?.unlink);
const linkedBannerIds = computed(() => campaign.value?.banners?.map((b) => b.id) ?? []);
const linkedPageId = computed(() => campaign.value?.cms_page?.id ?? null);
const visiblePages = computed(() =>
  finished.value ? pages.value.filter((p) => p.id === linkedPageId.value) : pages.value
);
const visibleBanners = computed(() =>
  finished.value ? banners.value.filter((b) => linkedBannerIds.value.includes(b.id)) : banners.value
);
const lockRule = computed(() => lockEverything.value || isLive.value);

const load = async () => {
  if (isNew.value) {
    campaign.value = null;
    form.value = emptyCampaignForm();
    return;
  }
  isLoading.value = true;
  try {
    campaign.value = await campaignService.getCampaign(rawId.value);
    form.value = formFromCampaign(campaign.value);
    preview.value = null;
  } catch (err: unknown) {
    handleApiError(err, 'Failed to load the campaign.');
    await navigateTo('/admin/campaigns');
  } finally {
    isLoading.value = false;
  }
};

// After delete or cancel the record may be gone or changed.
const reload = async () => {
  if (isNew.value) return;
  try {
    campaign.value = await campaignService.getCampaign(rawId.value);
    form.value = formFromCampaign(campaign.value);
  } catch {
    await navigateTo('/admin/campaigns');
  }
};

const workflows = useCampaignWorkflows(reload);

// Pickers load only when the page is opened (not before it is needed).
const loadChoices = async () => {
  try {
    const [bannerPage, cmsPage] = await Promise.all([
      bannerService.getBannersList({ page_size: 100 }),
      cmsService.getPagesList({ page_size: 100 })
    ]);
    banners.value = bannerPage.results ?? [];
    pages.value = (cmsPage.results ?? []).map((p) => ({ id: Number(p.id), title: p.title }));
  } catch (err: unknown) {
    handleApiError(err, 'Failed to load banners and pages.');
  }
};

onMounted(async () => {
  await Promise.all([load(), loadChoices()]);
});

const save = async () => {
  if (isSaving.value || (lockEverything.value && !canUnlink.value)) return;
  errors.value = finished.value ? {} : isLive.value ? {} : validateCampaignForm(form.value);
  if (isLive.value && !form.value.name.trim()) errors.value = { name: 'Enter a campaign name.' };
  if (Object.keys(errors.value).length > 0) return;
  isSaving.value = true;
  conflicts.value = [];
  leftOut.value = [];
  try {
    if (isNew.value) {
      const created = await campaignService.createCampaign(buildCampaignPayload(form.value, 'NEW'));
      toastSuccess('Campaign created as a draft.');
      await navigateTo(`/admin/campaigns/${created.id}`, { replace: true });
      return;
    }
    const saved = await campaignService.updateCampaign(
      rawId.value,
      buildCampaignPayload(form.value, phase.value)
    );
    leftOut.value = saved.left_out ?? [];
    campaign.value = saved;
    form.value = formFromCampaign(saved);
    preview.value = null;
    toastSuccess('Campaign saved.');
  } catch (err: unknown) {
    conflicts.value = extractCampaignConflicts(err);
    handleApiError(err, 'Failed to save the campaign.');
  } finally {
    isSaving.value = false;
  }
};

const runPreview = async () => {
  if (!campaign.value || isPreviewing.value) return;
  isPreviewing.value = true;
  try {
    preview.value = await campaignService.previewCampaign(campaign.value.id);
  } catch (err: unknown) {
    handleApiError(err, extractErrorMessage(err, 'Failed to preview the campaign.'));
  } finally {
    isPreviewing.value = false;
  }
};

const fieldClass = 'w-full h-10 px-3 text-sm font-semibold bg-muted/50 border border-input rounded-lg text-foreground outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60';
const labelClass = 'text-[10px] font-bold uppercase tracking-wider text-muted-foreground';
const card = 'bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-4';
</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-700 max-w-4xl">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div class="space-y-2">
        <NuxtLink to="/admin/campaigns" class="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground">
          <ArrowLeft class="w-3.5 h-3.5" /> All campaigns
        </NuxtLink>
        <div class="flex items-center gap-3">
          <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight">
            {{ isNew ? 'New campaign' : (campaign?.name ?? 'Campaign') }}
          </h1>
          <span
            v-if="campaign"
            :class="cn('inline-flex px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider', campaignPhaseBadgeClass(campaign.phase))"
            data-testid="campaign-phase"
          >
            {{ campaignPhaseLabel(campaign.phase) }}
          </span>
        </div>
      </div>

      <div v-if="campaign && actions" class="flex flex-wrap gap-2">
        <UiButton v-if="actions.publish" class="rounded-xl h-10 px-4 text-xs font-bold gap-2" @click="workflows.openPublish(campaign)">
          <Rocket class="w-4 h-4" /> Publish
        </UiButton>
        <UiButton v-if="actions.refresh" variant="outline" class="rounded-xl h-10 px-4 text-xs font-bold gap-2" @click="workflows.openConfirm('refresh', campaign)">
          <RefreshCw class="w-4 h-4" /> Refresh products
        </UiButton>
        <UiButton v-if="actions.cancel" variant="outline" class="rounded-xl h-10 px-4 text-xs font-bold gap-2" @click="workflows.openConfirm('cancel', campaign)">
          <XCircle class="w-4 h-4" /> Cancel campaign
        </UiButton>
        <UiButton v-if="actions.clone" variant="outline" class="rounded-xl h-10 px-4 text-xs font-bold gap-2" @click="workflows.openConfirm('clone', campaign)">
          <Copy class="w-4 h-4" /> Clone
        </UiButton>
        <UiButton v-if="actions.delete" variant="outline" class="rounded-xl h-10 px-4 text-xs font-bold gap-2 text-destructive" @click="workflows.openConfirm('delete', campaign)">
          <Trash2 class="w-4 h-4" /> Delete draft
        </UiButton>
      </div>
    </div>

    <p v-if="isLoading" class="text-sm text-muted-foreground flex items-center gap-2">
      <Loader2 class="w-4 h-4 animate-spin" /> Loading the campaign…
    </p>

    <form v-else class="space-y-6" @submit.prevent="save">
      <p v-if="finished" class="text-sm font-medium text-muted-foreground rounded-xl border border-border bg-muted/30 px-4 py-3">
        This campaign is {{ campaignPhaseLabel(phase).toLowerCase() }}, so it is read-only. Clone it to run it again.
        <template v-if="canUnlink">You can still unlink its banners and page below.</template>
      </p>
      <p v-else-if="isLive" class="text-sm font-medium text-amber-700 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
        This campaign is live. Its rule, start and products are locked so prices do not change under customers; you can edit the name, text, banners, page and end time.
      </p>

      <section :class="card">
        <h2 class="text-lg font-bold">Basics</h2>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5 sm:col-span-2">
            <label for="campaign-name" :class="labelClass">Name</label>
            <input id="campaign-name" v-model="form.name" type="text" maxlength="200" :class="fieldClass" :disabled="lockEverything" />
            <p v-if="errors.name" class="text-xs font-medium text-destructive">{{ errors.name }}</p>
          </div>
          <div class="space-y-1.5">
            <label for="campaign-slug" :class="labelClass">Page address</label>
            <input id="campaign-slug" v-model="form.slug" type="text" :class="fieldClass" :disabled="lockRule" placeholder="Made from the name if empty" />
            <p class="text-[11px] text-muted-foreground">Shown as /campaign/{{ form.slug || 'name-of-campaign' }}</p>
          </div>
          <div class="space-y-1.5 sm:col-span-2">
            <label for="campaign-description" :class="labelClass">Description (shown on the campaign page)</label>
            <textarea id="campaign-description" v-model="form.description" rows="3" :class="[fieldClass, 'h-auto py-2']" :disabled="lockEverything" />
          </div>
          <div class="space-y-1.5 sm:col-span-2">
            <label for="campaign-note" :class="labelClass">Internal note</label>
            <textarea id="campaign-note" v-model="form.note" rows="2" :class="[fieldClass, 'h-auto py-2']" :disabled="lockEverything" />
          </div>
        </div>
      </section>

      <section :class="card">
        <h2 class="text-lg font-bold">Discount and schedule</h2>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <label for="campaign-type" :class="labelClass">Type</label>
            <select id="campaign-type" v-model="form.discountType" :class="fieldClass" :disabled="lockRule">
              <option value="PERCENTAGE">Percentage off</option>
              <option value="FLAT">Amount off</option>
            </select>
          </div>
          <div class="space-y-1.5">
            <label for="campaign-value" :class="labelClass">{{ form.discountType === 'PERCENTAGE' ? 'Percent' : 'Amount' }}</label>
            <input id="campaign-value" v-model="form.discountValue" type="number" min="0" step="0.01" :class="fieldClass" :disabled="lockRule" />
            <p v-if="errors.discountValue" class="text-xs font-medium text-destructive">{{ errors.discountValue }}</p>
          </div>
          <div class="space-y-1.5">
            <label for="campaign-start" :class="labelClass">Starts</label>
            <input id="campaign-start" v-model="form.startAt" type="datetime-local" :class="fieldClass" :disabled="lockRule" />
          </div>
          <div class="space-y-1.5">
            <label for="campaign-end" :class="labelClass">Ends</label>
            <input id="campaign-end" v-model="form.endAt" type="datetime-local" :class="fieldClass" :disabled="lockEverything" />
            <p v-if="errors.endAt" class="text-xs font-medium text-destructive">{{ errors.endAt }}</p>
          </div>
        </div>
        <p class="text-xs text-muted-foreground">
          Times are in your browser's time zone. Both dates are needed to publish, or publish with "start now".
          Prices and the campaign page change exactly on time with nothing to switch on or off.
        </p>
      </section>

      <section :class="card">
        <h2 class="text-lg font-bold">Products</h2>
        <CampaignSelectionPicker
          v-model:products="form.products"
          v-model:categories="form.categories"
          v-model:brands="form.brands"
          v-model:excludes="form.excludes"
          :disabled="lockRule"
        />
        <p v-if="errors.products" class="text-xs font-medium text-destructive">{{ errors.products }}</p>
        <p class="text-xs text-muted-foreground">
          Upcoming and out-of-stock products are never discounted. A product already in another campaign at the same time is left out when you publish.
        </p>

        <div v-if="campaign" class="space-y-3">
          <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 text-xs font-bold gap-2" :disabled="isPreviewing" @click="runPreview">
            <Loader2 v-if="isPreviewing" class="w-4 h-4 animate-spin" />
            <Eye v-else class="w-4 h-4" />
            Preview products
          </UiButton>
          <div v-if="preview" class="space-y-3" data-testid="campaign-page-preview">
            <p class="text-sm text-foreground">
              <span class="font-bold">{{ preview.discounted_count }}</span> of
              <span class="font-bold">{{ preview.matched_count }}</span> matching products will be discounted.
            </p>
            <CampaignSkippedList :items="preview.skipped" heading="Skipped products" />
          </div>
        </div>
      </section>

      <section :class="card">
        <h2 class="text-lg font-bold">Banners and page</h2>
        <p class="text-xs text-muted-foreground">
          Linked banners and the page are shown only while the campaign is live. They are never deleted when it ends.
        </p>
        <div class="space-y-1.5">
          <label for="campaign-page" :class="labelClass">Landing page content (CMS page)</label>
          <select id="campaign-page" v-model="form.cmsPageId" :class="fieldClass" :disabled="lockEverything && !canUnlink">
            <option :value="null">No page: countdown and products only</option>
            <option v-for="page in visiblePages" :key="page.id" :value="page.id">{{ page.title }}</option>
          </select>
        </div>
        <fieldset class="space-y-2" :disabled="lockEverything && !canUnlink">
          <legend :class="labelClass">Banners</legend>
          <p v-if="visibleBanners.length === 0" class="text-xs text-muted-foreground">{{ finished ? 'No banners are linked.' : 'No banners yet.' }}</p>
          <label v-for="banner in visibleBanners" :key="banner.id" class="flex items-center gap-2 text-sm font-medium text-foreground">
            <input v-model="form.bannerIds" type="checkbox" :value="banner.id" class="rounded border-input" />
            {{ bannerPickerLabel(banner) }}
          </label>
        </fieldset>
      </section>

      <div v-if="conflicts.length" class="rounded-xl border border-destructive/30 bg-destructive/5 p-4 space-y-2" role="alert" data-testid="campaign-conflicts">
        <p class="text-sm font-bold text-destructive">These products are already in another campaign at those dates:</p>
        <ul class="text-xs space-y-1">
          <li v-for="c in conflicts" :key="`${c.product_id}-${c.campaign_id}`">
            <span class="font-semibold">{{ c.product_name }}</span> — {{ c.campaign_name }}
          </li>
        </ul>
      </div>

      <CampaignSkippedList :items="leftOut" heading="Left out of this campaign (in another campaign)" />

      <div v-if="!lockEverything || canUnlink" class="flex justify-end">
        <UiButton type="submit" class="rounded-xl h-10 px-6 text-xs font-bold gap-2" :disabled="isSaving">
          <Loader2 v-if="isSaving" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ isNew ? 'Create draft' : finished ? 'Save links' : 'Save changes' }}
        </UiButton>
      </div>
    </form>

    <CampaignWorkflowModals :workflows="workflows" />
  </div>
</template>
