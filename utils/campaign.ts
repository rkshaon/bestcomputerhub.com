// File: /utils/campaign.ts
//
// Sales campaigns (see the backend "Sales campaigns" rules). Pure helpers:
// no Vue and no API client, so they are testable alone.
//
// The backend owns the phase, the skip reasons and every price. Nothing here
// works out a phase from the clock or a discounted price; it only maps what
// the API returns to labels, builds request bodies and counts down to the end
// time the API gave.

import type {
  CampaignDetail,
  CampaignDiscountType,
  CampaignPayload,
  CampaignPhase,
  CampaignSelection,
  CampaignSelectionPayload,
  CampaignSkipReason
} from '@/types';

export const CAMPAIGN_PERMISSIONS = {
  view: 'campaign_api.view_campaign',
  add: 'campaign_api.add_campaign',
  change: 'campaign_api.change_campaign',
  delete: 'campaign_api.delete_campaign',
  publish: 'campaign_api.publish_campaign',
  cancel: 'campaign_api.cancel_campaign'
} as const;

const PHASE_LABELS: Record<CampaignPhase, string> = {
  DRAFT: 'Draft',
  SCHEDULED: 'Scheduled',
  LIVE: 'Live',
  ENDED: 'Ended',
  CANCELLED: 'Cancelled'
};

const PHASE_BADGE_CLASSES: Record<CampaignPhase, string> = {
  DRAFT: 'bg-muted text-muted-foreground border-border',
  SCHEDULED: 'bg-amber-500/10 text-amber-700 border-amber-500/30',
  LIVE: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30',
  ENDED: 'bg-slate-500/10 text-slate-600 border-slate-500/30',
  CANCELLED: 'bg-destructive/10 text-destructive border-destructive/30'
};

export const CAMPAIGN_PHASE_OPTIONS: Array<{ value: CampaignPhase; label: string }> =
  (Object.keys(PHASE_LABELS) as CampaignPhase[]).map((value) => ({
    value,
    label: PHASE_LABELS[value]
  }));

export const campaignPhaseLabel = (phase: CampaignPhase | string | null | undefined): string =>
  PHASE_LABELS[phase as CampaignPhase] ?? String(phase ?? '');

export const campaignPhaseBadgeClass = (phase: CampaignPhase | string | null | undefined): string =>
  PHASE_BADGE_CLASSES[phase as CampaignPhase] ?? PHASE_BADGE_CLASSES.DRAFT;

const SKIP_REASON_LABELS: Record<CampaignSkipReason, string> = {
  UPCOMING: 'Upcoming product (never discounted)',
  OUT_OF_STOCK: 'Out of stock (never discounted)',
  AMOUNT_NOT_BELOW_PRICE: 'The rule would not lower the price',
  IN_OTHER_CAMPAIGN: 'Already in another campaign at the same time'
};

export const skipReasonLabel = (reason: CampaignSkipReason | string): string =>
  SKIP_REASON_LABELS[reason as CampaignSkipReason] ?? String(reason);

/** "20% off" or "500 off" for a rule; formatting only. */
export const campaignRuleLabel = (
  type: CampaignDiscountType | string | null | undefined,
  value: string | number | null | undefined
): string => {
  if (value === null || value === undefined || value === '') return '';
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '';
  const text = String(amount);
  return type === 'PERCENTAGE' ? `${text}% off` : `${text} off`;
};

/**
 * The badge text next to a discount: the campaign name with the saving
 * ("Eid Sale -20%"), just the name when there is no percent, or the plain
 * percent when no campaign applies.
 */
export const campaignBadgeText = (
  campaignName: string | null | undefined,
  percent: number | null | undefined
): string => {
  const name = (campaignName ?? '').trim();
  const pct = percent ? `-${percent}%` : '';
  if (name && pct) return `${name} ${pct}`;
  return name || pct || 'Sale';
};

// --- Actions by phase ---------------------------------------------------

export interface CampaignActionPermissions {
  change: boolean;
  add: boolean;
  delete: boolean;
  publish: boolean;
  cancel: boolean;
}

export interface CampaignActions {
  edit: boolean;
  /** Remove banner and page links from an ended or cancelled campaign. */
  unlink: boolean;
  publish: boolean;
  refresh: boolean;
  cancel: boolean;
  clone: boolean;
  delete: boolean;
}

/**
 * Which row/page actions to show. Buttons are a convenience: the API
 * enforces the same rules (a live campaign locks its rule, only a draft can
 * be deleted, ended and cancelled campaigns are read-only, except that their
 * banner and page links can be removed).
 */
export const getCampaignActions = (
  phase: CampaignPhase | string,
  can: CampaignActionPermissions
): CampaignActions => {
  const editable = phase === 'DRAFT' || phase === 'SCHEDULED' || phase === 'LIVE';
  const running = phase === 'SCHEDULED' || phase === 'LIVE';
  return {
    edit: can.change && editable,
    unlink: can.change && (phase === 'ENDED' || phase === 'CANCELLED'),
    publish: can.publish && phase === 'DRAFT',
    refresh: can.publish && running,
    cancel: can.cancel && running,
    clone: can.add,
    delete: can.delete && phase === 'DRAFT'
  };
};

// --- Form state and payload ---------------------------------------------

export interface PickedProduct {
  id: number;
  name: string;
  overrideType: CampaignDiscountType | '';
  overrideValue: string | number | null;
}
export interface PickedCategory {
  id: number;
  name: string;
  includeDescendants: boolean;
}
export interface PickedNamed {
  id: number;
  name: string;
}

export interface CampaignFormState {
  name: string;
  slug: string;
  description: string;
  note: string;
  discountType: CampaignDiscountType;
  discountValue: string | number | null;
  /** `datetime-local` text in the browser's time zone. */
  startAt: string;
  endAt: string;
  bannerIds: number[];
  cmsPageId: number | null;
  products: PickedProduct[];
  categories: PickedCategory[];
  brands: PickedNamed[];
  excludes: PickedNamed[];
}

export const emptyCampaignForm = (): CampaignFormState => ({
  name: '',
  slug: '',
  description: '',
  note: '',
  discountType: 'PERCENTAGE',
  discountValue: '',
  startAt: '',
  endAt: '',
  bannerIds: [],
  cmsPageId: null,
  products: [],
  categories: [],
  brands: [],
  excludes: []
});

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO time -> `datetime-local` text in the browser's time zone. */
export const toLocalInput = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
};

/** `datetime-local` text -> ISO with the browser's offset, or null when empty. */
export const fromLocalInput = (local: string | null | undefined): string | null => {
  if (!local) return null;
  const date = new Date(local);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const pickedFromSelections = (selections: CampaignSelection[]) => {
  const form = emptyCampaignForm();
  for (const s of selections) {
    if (s.kind === 'PRODUCT' && s.product != null) {
      form.products.push({
        id: s.product,
        name: s.product_name ?? `Product #${s.product}`,
        overrideType: s.override_type,
        overrideValue: s.override_value
      });
    } else if (s.kind === 'CATEGORY' && s.category != null) {
      form.categories.push({
        id: s.category,
        name: s.category_name ?? `Category #${s.category}`,
        includeDescendants: s.include_descendants
      });
    } else if (s.kind === 'BRAND' && s.brand != null) {
      form.brands.push({ id: s.brand, name: s.brand_name ?? `Brand #${s.brand}` });
    } else if (s.kind === 'EXCLUDE_PRODUCT' && s.product != null) {
      form.excludes.push({ id: s.product, name: s.product_name ?? `Product #${s.product}` });
    }
  }
  return form;
};

export const formFromCampaign = (campaign: CampaignDetail): CampaignFormState => {
  const picks = pickedFromSelections(campaign.selections ?? []);
  return {
    ...picks,
    name: campaign.name,
    slug: campaign.slug,
    description: campaign.description ?? '',
    note: campaign.note ?? '',
    discountType: campaign.discount_type,
    discountValue: campaign.discount_value,
    startAt: toLocalInput(campaign.start_at),
    endAt: toLocalInput(campaign.end_at),
    bannerIds: (campaign.banners ?? []).map((b) => b.id),
    cmsPageId: campaign.cms_page?.id ?? null
  };
};

export interface CampaignFormErrors {
  name?: string;
  discountValue?: string;
  endAt?: string;
  products?: string;
}

const toNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/** Cheap checks before sending; the API validates again and decides. */
export const validateCampaignForm = (form: CampaignFormState): CampaignFormErrors => {
  const errors: CampaignFormErrors = {};
  if (!form.name.trim()) errors.name = 'Enter a campaign name.';
  const value = toNumber(form.discountValue);
  if (value === null || value <= 0) {
    errors.discountValue = 'Enter an amount greater than 0.';
  } else if (form.discountType === 'PERCENTAGE' && value >= 100) {
    errors.discountValue = 'A percentage must be below 100.';
  }
  const start = fromLocalInput(form.startAt);
  const end = fromLocalInput(form.endAt);
  if (start && end && new Date(end).getTime() <= new Date(start).getTime()) {
    errors.endAt = 'The end must be after the start.';
  }
  for (const product of form.products) {
    if (product.overrideType || toNumber(product.overrideValue) !== null) {
      const v = toNumber(product.overrideValue);
      if (!product.overrideType || v === null || v <= 0
        || (product.overrideType === 'PERCENTAGE' && v >= 100)) {
        errors.products = `Fix the override on "${product.name}".`;
        break;
      }
    }
  }
  return errors;
};

export const buildSelectionPayloads = (form: CampaignFormState): CampaignSelectionPayload[] => [
  ...form.products.map((p): CampaignSelectionPayload => {
    const value = toNumber(p.overrideValue);
    const hasOverride = Boolean(p.overrideType) && value !== null;
    return {
      kind: 'PRODUCT',
      product: p.id,
      ...(hasOverride
        ? { override_type: p.overrideType, override_value: String(value) }
        : {})
    };
  }),
  ...form.categories.map((c): CampaignSelectionPayload => ({
    kind: 'CATEGORY',
    category: c.id,
    include_descendants: c.includeDescendants
  })),
  ...form.brands.map((b): CampaignSelectionPayload => ({ kind: 'BRAND', brand: b.id })),
  ...form.excludes.map((p): CampaignSelectionPayload => ({
    kind: 'EXCLUDE_PRODUCT',
    product: p.id
  }))
];

/**
 * The request body for a save. A live campaign accepts only its name, text,
 * banners, page and end (the API refuses anything else with a 400), so a
 * live save sends just those. Other phases send everything.
 */
export const buildCampaignPayload = (
  form: CampaignFormState,
  phase: CampaignPhase | 'NEW' = 'NEW'
): CampaignPayload => {
  const editable: CampaignPayload = {
    name: form.name.trim(),
    description: form.description,
    note: form.note,
    banners: [...form.bannerIds],
    cms_page: form.cmsPageId,
    end_at: fromLocalInput(form.endAt)
  };
  if (phase === 'ENDED' || phase === 'CANCELLED') {
    // A finished campaign takes only removed links; nothing else is sent.
    return { banners: editable.banners, cms_page: editable.cms_page };
  }
  if (phase === 'LIVE') return editable;
  const payload: CampaignPayload = {
    ...editable,
    discount_type: form.discountType,
    discount_value: String(form.discountValue ?? '').trim(),
    start_at: fromLocalInput(form.startAt),
    selections: buildSelectionPayloads(form)
  };
  const slug = form.slug.trim();
  if (slug) payload.slug = slug;
  return payload;
};

// --- API error details --------------------------------------------------

export interface CampaignConflict {
  product_id: number | string;
  product_name: string;
  campaign_id: number | string;
  campaign_name: string;
}

/** Products that clash with another campaign, from a refused date change (HTTP 400). */
export const extractCampaignConflicts = (error: unknown): CampaignConflict[] => {
  const data = (error as { data?: { errors?: { conflicts?: unknown } } } | null)?.data;
  const conflicts = data?.errors?.conflicts;
  return Array.isArray(conflicts) ? (conflicts as CampaignConflict[]) : [];
};

// --- Countdown ---------------------------------------------------------

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** True once the end time has been reached. */
  ended: boolean;
}

/** Time left until `endsAt`, from the clock the caller passes (server time when known). */
export const getCountdown = (endsAt: string | null | undefined, now: Date = new Date()): Countdown => {
  const end = endsAt ? new Date(endsAt).getTime() : Number.NaN;
  const left = end - now.getTime();
  if (!Number.isFinite(left) || left <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, ended: true };
  }
  const total = Math.floor(left / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    ended: false
  };
};

/**
 * A readable name for a banner in a picker: its title, else its subtitle or
 * button text, with the placement when the API gives one. A banner with no
 * text at all (common) falls back to its image file name, which every banner
 * has, so banners can still be told apart.
 */
export const bannerPickerLabel = (banner: {
  id: number;
  title?: string | null;
  subtitle?: string | null;
  cta_text?: string | null;
  placement_name?: string | null;
  image?: string | null;
}): string => {
  const text = [banner.title, banner.subtitle, banner.cta_text]
    .map((part) => (part ?? '').trim())
    .find((part) => part !== '');
  const where = (banner.placement_name ?? '').trim();
  if (text) return where ? `${text} (${where})` : text;
  const path = (banner.image ?? '').split('?')[0] ?? '';
  let file = path.split('/').pop() ?? '';
  try {
    file = decodeURIComponent(file);
  } catch {
    // keep the raw name
  }
  const base = `${where ? `${where} banner` : 'Banner'} #${banner.id}`;
  return file ? `${base} (${file})` : base;
};
