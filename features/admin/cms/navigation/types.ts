// File: /features/admin/cms/navigation/types.ts
import type { CmsPage, NavigationLinkType } from '@/types/cms';

export type NavigationMenuStatusFilter = 'all' | 'active' | 'inactive';

export type PageSummary = Pick<CmsPage, 'id' | 'title' | 'slug'>;

export interface ItemFormState {
  label: string;
  parent: number | null;
  link_type: NavigationLinkType;
  page: number | null;
  external_url: string;
  is_visible: boolean;
  open_in_new_tab: boolean;
}

export interface ParentSelectOption {
  id: number;
  label: string;
  depth: number;
}
