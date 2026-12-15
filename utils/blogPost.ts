// File: /utils/blogPost.ts
import type { BlogPostItem } from '@/types';

/** The public storefront URL of a blog post (the blog index when it has no slug). */
export const getStorefrontBlogUrl = (post?: BlogPostItem | null): string => {
  const slug = post?.slug ? String(post.slug).trim().replace(/^\/+|\/+$/g, '') : '';
  if (!slug) return '/blog/';
  return `/blog/${encodeURIComponent(slug)}/`;
};

/** A date like "Jan 5, 2026", or an em dash when missing or invalid. */
export const formatBlogDate = (dateString: string | null) => {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return '—';
  }
};
