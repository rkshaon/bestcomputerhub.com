// File: /features/admin/cms/pages/types.ts
import type { SectionTypeKey } from '@/types/cms';

export interface VisualCreateSection {
  id: string;
  name: string;
  section_type: SectionTypeKey;
  value: Record<string, any>;
}

export interface CreateSectionDraft {
  name: string;
  section_type: SectionTypeKey;
  value: Record<string, any>;
}

export interface SectionFormState {
  section_type: SectionTypeKey;
  title: string;
  is_active: boolean;
  value: Record<string, any>;
}
