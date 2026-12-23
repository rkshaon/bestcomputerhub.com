// File: /tests/home-cms-content.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { extractHomeCmsContent } from '../utils/homeCmsContent';
import type { PublicCmsPage } from '../types/cms';

function makePage(sections: PublicCmsPage['sections']): PublicCmsPage {
  return {
    title: 'Home Content',
    slug: 'home-content',
    sections
  };
}

test('returns every field null for a page with no sections', () => {
  const result = extractHomeCmsContent(makePage([]));
  assert.equal(result.overviewHtml, null);
  assert.equal(result.quickLinks, null);
  assert.equal(result.marqueeMessages, null);
});

test('returns every field null for a missing page', () => {
  const result = extractHomeCmsContent(null);
  assert.equal(result.overviewHtml, null);
  assert.equal(result.quickLinks, null);
  assert.equal(result.marqueeMessages, null);
});

test('extracts the rich_text overview body and alignment', () => {
  const page = makePage([
    { name: 'Overview', source: 'page', content: [{ type: 'rich_text', value: { body: '<p>Hello</p>', alignment: 'center' } }] }
  ]);
  const result = extractHomeCmsContent(page);
  assert.equal(result.overviewHtml, '<p>Hello</p>');
  assert.equal(result.overviewAlignment, 'center');
});

test('extracts features items with badge and url, dropping items with no title', () => {
  const page = makePage([
    {
      name: 'Quick Links',
      source: 'page',
      content: [{
        type: 'features',
        value: {
          heading: 'Quick Links',
          items: [
            { icon: 'sparkles', title: 'AI Mode', description: 'Smart picks', badge: 'New', url: '/ai-mode/' },
            { icon: 'wrench', title: '', description: 'No title, dropped' }
          ]
        }
      }]
    }
  ]);
  const result = extractHomeCmsContent(page);
  assert.equal(result.quickLinksHeading, 'Quick Links');
  assert.equal(result.quickLinks?.length, 1);
  assert.deepEqual(result.quickLinks?.[0], {
    icon: 'sparkles',
    title: 'AI Mode',
    description: 'Smart picks',
    badge: 'New',
    url: '/ai-mode/'
  });
});

test('extracts announcement_marquee messages, dropping blank ones', () => {
  const page = makePage([
    { name: 'Marquee', source: 'page', content: [{ type: 'announcement_marquee', value: { messages: ['Free shipping', '  ', 'EMI available'] } }] }
  ]);
  const result = extractHomeCmsContent(page);
  assert.deepEqual(result.marqueeMessages, ['Free shipping', 'EMI available']);
});

test('ignores an archived section', () => {
  const page = makePage([
    { name: 'Old marquee', source: 'page', archived_at: '2026-01-01T00:00:00Z', content: [{ type: 'announcement_marquee', value: { messages: ['Stale'] } }] } as any
  ]);
  const result = extractHomeCmsContent(page);
  assert.equal(result.marqueeMessages, null);
});

test('ignores an inactive section', () => {
  const page = makePage([
    { name: 'Disabled features', source: 'page', is_active: false, content: [{ type: 'features', value: { items: [{ title: 'Hidden' }] } }] } as any
  ]);
  const result = extractHomeCmsContent(page);
  assert.equal(result.quickLinks, null);
});

test('takes only the first matching section per type when several are present', () => {
  const page = makePage([
    { name: 'First marquee', source: 'page', content: [{ type: 'announcement_marquee', value: { messages: ['First'] } }] },
    { name: 'Second marquee', source: 'page', content: [{ type: 'announcement_marquee', value: { messages: ['Second'] } }] }
  ]);
  const result = extractHomeCmsContent(page);
  assert.deepEqual(result.marqueeMessages, ['First']);
});

test('an empty features items list leaves quickLinks null rather than an empty array', () => {
  const page = makePage([
    { name: 'Quick Links', source: 'page', content: [{ type: 'features', value: { items: [] } }] }
  ]);
  const result = extractHomeCmsContent(page);
  assert.equal(result.quickLinks, null);
});
