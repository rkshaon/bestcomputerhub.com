// File: /features/admin/cms/pages/helpers.ts
import { normalizeCmsPath } from '@/utils/cms';
import type { CmsPage, SectionTypeKey } from '@/types/cms';

export const getSectionType = (sec: any): SectionTypeKey => {
  if (Array.isArray(sec?.content) && sec.content.length > 0 && sec.content[0]?.type) {
    return (sec.content[0].type as SectionTypeKey);
  }
  if (sec?.section_type) {
    return (sec.section_type as SectionTypeKey);
  }
  if (sec?.type) {
    return (sec.type as SectionTypeKey);
  }
  return 'hero_banner';
};

export const getSectionBlockValue = (sec: any): Record<string, any> => {
  if (sec?.value && typeof sec.value === 'object') {
    return sec.value;
  }
  if (Array.isArray(sec?.content) && sec.content.length > 0) {
    return sec.content[0]?.value || sec.content[0] || {};
  }
  if (sec?.content && typeof sec.content === 'object') {
    return sec.content;
  }
  return {};
};

export const getSectionTypeLabel = (type: SectionTypeKey | string): string => {
  const map: Record<string, string> = {
    hero_banner: 'Hero Banner',
    rich_text: 'Rich Text',
    product_collection: 'Product Collection',
    brand_collection: 'Brand Collection',
    faq: 'FAQ',
    image_gallery: 'Image Gallery',
    cta: 'Call To Action',
    features: 'Features',
    announcement_marquee: 'Announcement Marquee'
  };
  return map[type] || type;
};

export const getPageStatusKey = (page: Pick<CmsPage, 'live' | 'archived_at'>): 'draft' | 'published' | 'archived' => {
  if (page.archived_at) return 'archived';
  if (page.live) return 'published';
  return 'draft';
};

export const getPageStatusLabel = (page: Pick<CmsPage, 'live' | 'archived_at' | 'has_unpublished_changes'>): string => {
  const key = getPageStatusKey(page);
  if (key === 'published' && page.has_unpublished_changes) return 'Published (edited)';
  return key.charAt(0).toUpperCase() + key.slice(1);
};

export const formatPageSlugPath = (slug: string | null | undefined): string => {
  return slug?.trim() ? normalizeCmsPath(slug) : '';
};

export const getDefaultValueForType = (type: SectionTypeKey) => {
  switch (type) {
    case 'hero_banner':
      return { title: 'Upgrade Your Tech Experience', subtitle: 'Discover the latest technology.', button_text: 'Explore Products', button_url: '/products/', image: '', mobile_image: '', text_alignment: 'left' };
    case 'rich_text':
      return { body: '<p>Enter rich text content here...</p>', alignment: 'left' };
    case 'product_collection':
      return { title: 'Featured Products', mode: 'ALL', limit: 8 };
    case 'brand_collection':
      return { mode: 'ALL', limit: 8 };
    case 'faq':
      return { items: [{ question: 'Sample Question?', answer: 'Sample answer...' }] };
    case 'image_gallery':
      return { images: [], columns: 3 };
    case 'cta':
      return { headline: 'Ready to upgrade?', description: 'Discover our collection.', button_text: 'Shop Now', button_url: '/shop-now/' };
    case 'features':
      return { heading: '', items: [{ icon: '', title: 'Sample Item', description: '', badge: '', url: '' }] };
    case 'announcement_marquee':
      return { messages: ['Sample announcement'] };
    default:
      return {};
  }
};
