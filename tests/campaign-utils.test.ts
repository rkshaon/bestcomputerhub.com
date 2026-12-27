// File: /tests/campaign-utils.test.ts
// #751: sales campaign helpers (labels, actions by phase, form payloads, countdown).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bannerPickerLabel,
  buildCampaignPayload,
  buildSelectionPayloads,
  campaignBadgeText,
  campaignPhaseBadgeClass,
  campaignPhaseLabel,
  campaignRuleLabel,
  emptyCampaignForm,
  extractCampaignConflicts,
  formFromCampaign,
  fromLocalInput,
  getCampaignActions,
  getCountdown,
  skipReasonLabel,
  toLocalInput,
  validateCampaignForm
} from '../utils/campaign.ts';
import type { CampaignDetail } from '../types/campaign.ts';

const everything = { change: true, add: true, delete: true, publish: true, cancel: true };
const nothing = { change: false, add: false, delete: false, publish: false, cancel: false };

test('phases have labels and distinct badge classes', () => {
  assert.equal(campaignPhaseLabel('LIVE'), 'Live');
  assert.equal(campaignPhaseLabel('CANCELLED'), 'Cancelled');
  assert.notEqual(campaignPhaseBadgeClass('LIVE'), campaignPhaseBadgeClass('ENDED'));
  assert.equal(campaignPhaseBadgeClass('nonsense'), campaignPhaseBadgeClass('DRAFT'));
});

test('skip reasons are explained in words', () => {
  assert.match(skipReasonLabel('IN_OTHER_CAMPAIGN'), /another campaign/i);
  assert.match(skipReasonLabel('UPCOMING'), /upcoming/i);
  assert.equal(skipReasonLabel('SOMETHING_NEW'), 'SOMETHING_NEW');
});

test('the badge shows the campaign name with the saving', () => {
  assert.equal(campaignBadgeText('Eid Sale', 20), 'Eid Sale -20%');
  assert.equal(campaignBadgeText('Eid Sale', null), 'Eid Sale');
  assert.equal(campaignBadgeText(null, 15), '-15%');
  assert.equal(campaignBadgeText('', null), 'Sale');
});

test('rule labels', () => {
  assert.equal(campaignRuleLabel('PERCENTAGE', '20.00'), '20% off');
  assert.equal(campaignRuleLabel('FLAT', '500'), '500 off');
  assert.equal(campaignRuleLabel('FLAT', ''), '');
});

test('actions follow the phase and the permissions', () => {
  const draft = getCampaignActions('DRAFT', everything);
  assert.deepEqual(
    [draft.edit, draft.publish, draft.refresh, draft.cancel, draft.delete],
    [true, true, false, false, true]
  );
  const live = getCampaignActions('LIVE', everything);
  assert.deepEqual(
    [live.edit, live.publish, live.refresh, live.cancel, live.delete],
    [true, false, true, true, false]
  );
  const scheduled = getCampaignActions('SCHEDULED', everything);
  assert.equal(scheduled.refresh, true);
  assert.equal(scheduled.cancel, true);
  for (const phase of ['ENDED', 'CANCELLED']) {
    const done = getCampaignActions(phase, everything);
    assert.deepEqual(
      [done.edit, done.publish, done.refresh, done.cancel, done.delete, done.clone],
      [false, false, false, false, false, true],
      phase
    );
    // Only the links can still be removed, and only with the change permission.
    assert.equal(done.unlink, true, phase);
    assert.equal(getCampaignActions(phase, nothing).unlink, false, phase);
  }
  assert.equal(getCampaignActions('LIVE', everything).unlink, false);
  assert.equal(getCampaignActions('DRAFT', everything).unlink, false);
  const none = getCampaignActions('DRAFT', nothing);
  assert.deepEqual(Object.values(none), [false, false, false, false, false, false, false]);
});

test('publish and cancel permissions are independent', () => {
  const onlyCancel = getCampaignActions('LIVE', { ...nothing, cancel: true });
  assert.equal(onlyCancel.cancel, true);
  assert.equal(onlyCancel.publish, false);
  assert.equal(onlyCancel.refresh, false);
  const onlyPublish = getCampaignActions('LIVE', { ...nothing, publish: true });
  assert.equal(onlyPublish.refresh, true);
  assert.equal(onlyPublish.cancel, false);
});

test('local date input round-trips through ISO', () => {
  const iso = fromLocalInput('2026-12-31T10:30');
  assert.ok(iso && iso.endsWith('Z'));
  assert.equal(toLocalInput(iso), '2026-12-31T10:30');
  assert.equal(fromLocalInput(''), null);
  assert.equal(toLocalInput(null), '');
  assert.equal(fromLocalInput('not a date'), null);
});

const filled = () => {
  const form = emptyCampaignForm();
  form.name = '  Eid Sale ';
  form.discountValue = 20;
  form.startAt = '2026-12-30T09:00';
  form.endAt = '2026-12-31T09:00';
  form.products = [
    { id: 1, name: 'A', overrideType: '', overrideValue: null },
    { id: 2, name: 'B', overrideType: 'FLAT', overrideValue: 50 }
  ];
  form.categories = [{ id: 3, name: 'Phones', includeDescendants: false }];
  form.brands = [{ id: 4, name: 'Acme' }];
  form.excludes = [{ id: 9, name: 'Nope' }];
  form.bannerIds = [7];
  form.cmsPageId = 11;
  return form;
};

test('the form validates the name, rule, window and overrides', () => {
  assert.deepEqual(validateCampaignForm(filled()), {});
  const bad = filled();
  bad.name = ' ';
  bad.discountValue = 100;
  bad.endAt = '2026-12-29T09:00';
  bad.products[1]!.overrideValue = '';
  const errors = validateCampaignForm(bad);
  assert.ok(errors.name);
  assert.match(errors.discountValue ?? '', /below 100/);
  assert.ok(errors.endAt);
  assert.match(errors.products ?? '', /"B"/);
  const flat = filled();
  flat.discountType = 'FLAT';
  flat.discountValue = 500;
  assert.equal(validateCampaignForm(flat).discountValue, undefined);
  flat.discountValue = 0;
  assert.ok(validateCampaignForm(flat).discountValue);
});

test('selections are built as plain picks with overrides only where set', () => {
  const picks = buildSelectionPayloads(filled());
  assert.deepEqual(picks[0], { kind: 'PRODUCT', product: 1 });
  assert.deepEqual(picks[1], {
    kind: 'PRODUCT', product: 2, override_type: 'FLAT', override_value: '50'
  });
  assert.deepEqual(picks[2], { kind: 'CATEGORY', category: 3, include_descendants: false });
  assert.deepEqual(picks[3], { kind: 'BRAND', brand: 4 });
  assert.deepEqual(picks[4], { kind: 'EXCLUDE_PRODUCT', product: 9 });
});

test('a new or draft campaign sends everything; a live one only its editable fields', () => {
  const full = buildCampaignPayload(filled(), 'NEW');
  assert.equal(full.name, 'Eid Sale');
  assert.equal(full.discount_type, 'PERCENTAGE');
  assert.equal(full.discount_value, '20');
  assert.ok(full.selections && full.selections.length === 5);
  assert.deepEqual(full.banners, [7]);
  assert.equal(full.cms_page, 11);
  assert.equal(buildCampaignPayload(filled(), 'DRAFT').selections?.length, 5);

  for (const phase of ['ENDED', 'CANCELLED'] as const) {
    assert.deepEqual(buildCampaignPayload(filled(), phase), { banners: [7], cms_page: 11 }, phase);
  }

  const live = buildCampaignPayload(filled(), 'LIVE');
  assert.deepEqual(
    Object.keys(live).sort(),
    ['banners', 'cms_page', 'description', 'end_at', 'name', 'note'].sort()
  );
  assert.equal('discount_value' in live, false);
  assert.equal('selections' in live, false);
  assert.equal('start_at' in live, false);
});

test('a blank slug is not sent so the backend generates it', () => {
  assert.equal('slug' in buildCampaignPayload(filled(), 'NEW'), false);
  const form = filled();
  form.slug = ' eid ';
  assert.equal(buildCampaignPayload(form, 'NEW').slug, 'eid');
});

test('the edit form is rebuilt from the API detail', () => {
  const detail = {
    id: 5, name: 'Eid', slug: 'eid', state: 'PUBLISHED', phase: 'SCHEDULED',
    start_at: '2026-12-30T03:00:00Z', end_at: '2026-12-31T03:00:00Z',
    discount_type: 'FLAT', discount_value: '100.00', product_count: 2,
    created_at: '', updated_at: '', description: 'd', note: 'n',
    banners: [{ id: 2, title: 'b', placement: 1 }],
    cms_page: { id: 8, title: 'Eid', slug: 'eid' },
    selections: [
      { id: 1, kind: 'PRODUCT', product: 10, product_name: 'Phone', category: null,
        category_name: null, brand: null, brand_name: null, include_descendants: true,
        override_type: 'PERCENTAGE', override_value: '5.00' },
      { id: 2, kind: 'CATEGORY', product: null, product_name: null, category: 3,
        category_name: 'Phones', brand: null, brand_name: null, include_descendants: true,
        override_type: '', override_value: null },
      { id: 3, kind: 'EXCLUDE_PRODUCT', product: 11, product_name: 'Skip', category: null,
        category_name: null, brand: null, brand_name: null, include_descendants: true,
        override_type: '', override_value: null }
    ],
    published_at: null, published_by: null, cancelled_at: null, cancelled_by: null
  } as unknown as CampaignDetail;
  const form = formFromCampaign(detail);
  assert.equal(form.discountType, 'FLAT');
  assert.equal(form.cmsPageId, 8);
  assert.deepEqual(form.bannerIds, [2]);
  assert.equal(form.products[0]?.overrideType, 'PERCENTAGE');
  assert.equal(form.categories[0]?.name, 'Phones');
  assert.equal(form.excludes[0]?.id, 11);
  assert.equal(buildSelectionPayloads(form).length, 3);
});

test('clash details are read from a refused date change', () => {
  const error = {
    data: { errors: { conflicts: [{ product_id: '1', product_name: 'P', campaign_id: '2', campaign_name: 'Other' }] } }
  };
  assert.equal(extractCampaignConflicts(error)[0]?.campaign_name, 'Other');
  assert.deepEqual(extractCampaignConflicts(new Error('x')), []);
  assert.deepEqual(extractCampaignConflicts(null), []);
});

test('the countdown counts to the end time from the given clock', () => {
  const end = '2026-12-31T10:00:00Z';
  const c = getCountdown(end, new Date('2026-12-29T08:58:57Z'));
  assert.deepEqual(
    [c.days, c.hours, c.minutes, c.seconds, c.ended],
    [2, 1, 1, 3, false]
  );
  assert.equal(getCountdown(end, new Date('2026-12-31T10:00:00Z')).ended, true);
  assert.equal(getCountdown(end, new Date('2027-01-01T00:00:00Z')).ended, true);
  assert.equal(getCountdown(null).ended, true);
});

test('bannerPickerLabel tells untitled banners apart', () => {
  assert.equal(bannerPickerLabel({ id: 4, title: 'Eid Sale', placement_name: 'Home hero' }), 'Eid Sale (Home hero)');
  assert.equal(bannerPickerLabel({ id: 4, title: '', subtitle: 'Up to 20% off' }), 'Up to 20% off');
  assert.equal(bannerPickerLabel({ id: 4, title: ' ', subtitle: '', cta_text: 'Shop now', placement_name: 'Home' }), 'Shop now (Home)');
  assert.equal(bannerPickerLabel({ id: 4, title: '', placement_name: 'Home' }), 'Home banner #4');
  assert.equal(bannerPickerLabel({ id: 4 }), 'Banner #4');
  assert.equal(
    bannerPickerLabel({ id: 7, title: '', image: 'https://api.example.com/media/banners/zJ90C.jpg?x=1' }),
    'Banner #7 (zJ90C.jpg)'
  );
  assert.equal(
    bannerPickerLabel({ id: 8, image: '/media/AI%20Laptop.png', placement_name: 'Home' }),
    'Home banner #8 (AI Laptop.png)'
  );
});
