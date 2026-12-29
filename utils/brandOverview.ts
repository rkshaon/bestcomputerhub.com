// File: /utils/brandOverview.ts
import type { BrandSummary } from '@/types';
import type { AttentionItem } from '@/utils/productOverview';

/**
 * Dashboard attention items from the brand summary. A zero (or missing, i.e.
 * backend not updated yet) count leaves the item out. The item opens the
 * brands page with the "No products" filter already on.
 */
export function buildBrandAttentionItems(summary: BrandSummary | null | undefined): AttentionItem[] {
  const count = summary?.without_products ?? 0;
  if (count <= 0) return [];
  return [
    {
      key: 'brands-no-product',
      label: 'Brands with no products',
      count,
      hint: 'No active product yet',
      to: '/admin/brands?no_product=true',
      tone: 'warning'
    }
  ];
}
