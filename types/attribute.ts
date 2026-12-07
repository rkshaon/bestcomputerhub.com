// File: /types/attribute.ts
// Structured product attributes (DRF `product_api`): Attribute → AttributeValue → product link.

/** A product property such as "RAM Type". `slug` never changes after create. */
export interface Attribute {
  id: number;
  name: string;
  slug: string;
  /** Specification section on the product page, e.g. "Memory". Empty = general. */
  group: string;
  unit: string;
  is_filterable: boolean;
  display_order: number;
  values_count?: number;
  created_at?: string;
  updated_at?: string;
}

/** One value of an attribute, e.g. "DDR5". Matching ignores case, spaces, hyphens and underscores. */
export interface AttributeValue {
  id: number;
  attribute: number;
  value: string;
  slug: string;
  /** Leading number of the value as a decimal string ("3200MHz" → "3200.0000"), else null. */
  numeric_value: string | null;
  display_order: number;
  /** Number of active products using this value. */
  product_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProductAttributeValueRef {
  id: number;
  value: string;
  slug: string;
}

/** One attribute of a product with the product's values for it (product detail `attributes`). */
export interface ProductAttribute {
  id: number;
  name: string;
  slug: string;
  group: string;
  unit: string;
  is_filterable: boolean;
  values: ProductAttributeValueRef[];
}

export interface AttributeFacetValue {
  id: number;
  value: string;
  slug: string;
  /** Products this value would match given every other attribute's selection. */
  count: number;
  selected: boolean;
}

/** A filter group returned by `GET /api/v1/products/attribute-facets/`. */
export interface AttributeFacet {
  id: number;
  name: string;
  slug: string;
  group: string;
  unit: string;
  values: AttributeFacetValue[];
}

/** Selected filter values: attribute slug → value slugs (sent as `attr_<slug>=a,b`). */
export type AttributeSelections = Record<string, string[]>;

export interface AttributeQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  is_filterable?: boolean;
  group?: string;
  ordering?: string;
}

export interface AttributeValueQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  attribute?: number;
  ordering?: string;
}

export interface CreateAttributePayload {
  name: string;
  group?: string;
  unit?: string;
  is_filterable?: boolean;
  display_order?: number;
}

export type UpdateAttributePayload = Partial<CreateAttributePayload>;

export interface CreateAttributeValuePayload {
  attribute: number;
  value: string;
}

export interface UpdateAttributeValuePayload {
  value?: string;
  display_order?: number;
}

export interface AttributeFacetQueryParams {
  categories?: string | number;
  brands?: string | number;
  search?: string;
  attributes?: AttributeSelections;
}

export interface PaginatedAttributesResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Attribute[];
}

export interface PaginatedAttributeValuesResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AttributeValue[];
}
