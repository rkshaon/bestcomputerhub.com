// File: /composables/useStorefrontBuilders.ts
import type { Component } from 'vue';
import { useAsyncData } from '#app';
import { Cpu, Monitor, Wrench } from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import type { SystemBuilder } from '@/types';

/** Storefront base path of the System Builder; each builder lives at `/system-builder/<slug>/`. */
export const SYSTEM_BUILDER_BASE_PATH = '/system-builder/';

export const getBuilderPath = (slug: string): string => `${SYSTEM_BUILDER_BASE_PATH}${encodeURIComponent(slug)}/`;

// Builders are created in the admin, so any slug not listed here falls back to a generic icon.
const BUILDER_ICONS: Record<string, Component> = {
  'pc-builder': Cpu,
  'cc-builder': Monitor
};

export const getBuilderIcon = (slug: string): Component => BUILDER_ICONS[slug] ?? Wrench;

/**
 * Active builders for the storefront (header menu, /system-builder/ landing page).
 * Shares one useAsyncData key, so the header and the landing page make a single request.
 * The list endpoint is public and returns only active builders to customers; staff with
 * view_builder also receive inactive ones, so the list is filtered here as well.
 */
export const useStorefrontBuilders = () => {
  const systemBuilderService = useSystemBuilderService();

  return useAsyncData<SystemBuilder[]>(
    'storefront-system-builders',
    async () => {
      try {
        const res = await systemBuilderService.getBuilders({ page: 1, page_size: 100 });
        return (res.results ?? []).filter((builder) => builder.is_active);
      } catch {
        return [];
      }
    },
    { default: () => [] }
  );
};
