// File: /utils/homeCmsContent.ts
// Pulls the storefront homepage's admin-editable content out of its
// dedicated CMS page (reserved slug, see pages/index.vue), falling back
// per-piece to the homepage's own built-in defaults when a section is
// missing or the page itself isn't there.
import type { PublicCmsPage, PublicPageSection } from '@/types/cms';
import { getRichTextBlockValue } from '@/utils/cms';

export interface HomeQuickLinkItem {
  icon: string;
  title: string;
  description: string;
  badge: string;
  url: string;
}

export interface HomeCmsContent {
  overviewHtml: string | null;
  overviewAlignment: string | null;
  quickLinksHeading: string | null;
  quickLinks: HomeQuickLinkItem[] | null;
  marqueeMessages: string[] | null;
}

function isSectionVisible(sec: PublicPageSection | null | undefined): sec is PublicPageSection {
  if (!sec) return false;
  const record = sec as unknown as Record<string, any>;
  if (record.archived === true || Boolean(record.archived_at) || record.is_active === false) {
    return false;
  }
  return Array.isArray(sec.content);
}

export function extractHomeCmsContent(page: PublicCmsPage | null | undefined): HomeCmsContent {
  const result: HomeCmsContent = {
    overviewHtml: null,
    overviewAlignment: null,
    quickLinksHeading: null,
    quickLinks: null,
    marqueeMessages: null
  };

  const sections = page?.sections;
  if (!Array.isArray(sections)) return result;

  for (const sec of sections) {
    if (!isSectionVisible(sec)) continue;

    for (const block of sec.content) {
      if (!block) continue;
      const value = (block.value || {}) as Record<string, any>;

      if (block.type === 'rich_text' && result.overviewHtml === null) {
        const { body, alignment } = getRichTextBlockValue(value);
        const trimmedBody = body.trim();
        if (trimmedBody) {
          result.overviewHtml = trimmedBody;
          result.overviewAlignment = alignment || null;
        }
        continue;
      }

      if (block.type === 'features' && result.quickLinks === null) {
        const items = Array.isArray(value.items) ? value.items : [];
        const mapped: HomeQuickLinkItem[] = items
          .map((item: Record<string, any>) => ({
            icon: typeof item?.icon === 'string' ? item.icon.trim() : '',
            title: typeof item?.title === 'string' ? item.title.trim() : '',
            description: typeof item?.description === 'string' ? item.description.trim() : '',
            badge: typeof item?.badge === 'string' ? item.badge.trim() : '',
            url: typeof item?.url === 'string' ? item.url.trim() : ''
          }))
          .filter((item: HomeQuickLinkItem) => item.title);
        if (mapped.length > 0) {
          result.quickLinks = mapped;
          const heading = typeof value.heading === 'string' ? value.heading.trim() : '';
          result.quickLinksHeading = heading || null;
        }
        continue;
      }

      if (block.type === 'announcement_marquee' && result.marqueeMessages === null) {
        const messages = Array.isArray(value.messages)
          ? value.messages.filter((m: unknown): m is string => typeof m === 'string' && m.trim().length > 0)
          : [];
        if (messages.length > 0) result.marqueeMessages = messages;
      }
    }
  }

  return result;
}
