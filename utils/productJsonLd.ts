// File: /utils/productJsonLd.ts
import type { Product } from '@/types';
import { toPlainText } from '@/utils/seoText';

export interface ProductJsonLdOptions {
  /** Absolute URL of the product page. */
  url: string;
  /** Absolute image URLs, the default image first. */
  images: string[];
}

/**
 * schema.org `Product` for search engines (rich results). Only fields with a
 * real value are included: an `Offer` needs a positive price, and
 * `aggregateRating` only appears when the product has reviews. An upcoming
 * product advertises no price, so it gets no `Offer` at all; otherwise
 * availability mirrors `is_out_of_stock`: `OutOfStock` when flagged,
 * `InStock` otherwise.
 */
export const buildProductJsonLd = (product: Product, options: ProductJsonLdOptions): Record<string, unknown> => {
  const brandName = typeof product.brand === 'string' ? product.brand : product.brand?.name;
  const price = Number(product.current_selling_price || product.price);
  const description = toPlainText(product.short_description) || toPlainText(product.description);
  const reviewCount = Number(product.total_reviews ?? product.reviewCount ?? 0);
  const rating = Number(product.average_rating ?? product.rating ?? 0);

  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: decodeHtmlEntities(product.name),
    url: options.url
  };
  if (description) data.description = description;
  if (options.images.length) data.image = options.images;
  if (product.sku) data.sku = product.sku;
  if (brandName) data.brand = { '@type': 'Brand', name: decodeHtmlEntities(brandName) };
  if (!product.is_upcoming && Number.isFinite(price) && price > 0) {
    data.offers = {
      '@type': 'Offer',
      url: options.url,
      priceCurrency: 'BDT',
      price: price.toFixed(2),
      availability: product.is_out_of_stock ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition'
    };
  }
  if (reviewCount > 0 && rating > 0) {
    data.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(rating.toFixed(1)),
      reviewCount
    };
  }
  return data;
};
