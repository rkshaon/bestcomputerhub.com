// File: /features/admin/cms/navigation/composables/useNavigationPageResolver.ts
import { ref, computed, watch } from 'vue';
import { useCmsService } from '@/composables/useCmsService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { normalizeCmsPath } from '@/utils/cms';
import type { CmsNavigationItem, CmsPage } from '@/types/cms';
import type { PageSummary } from '@/features/admin/cms/navigation/types';

export const formatPageSlugPath = (slug: string | null | undefined): string => {
  return slug?.trim() ? normalizeCmsPath(slug) : '';
};

/**
 * CMS page picker pagination plus a cache of resolved page summaries
 * (id -> title/slug) used by the navigation tree, item form and delete modal.
 */
export function useNavigationPageResolver() {
  const cmsService = useCmsService();

  const pageSearchQuery = ref('');
  const hasLoadedPagesOnce = ref(false);
  const resolvedPageCache = ref<Record<number, PageSummary>>({});
  const inFlightPageResolutions = new Set<number>();

  const pagePagination = useInfinitePagination<CmsPage>({
    fetcher: async (params) => {
      return await cmsService.getPagesList({
        page: params.page,
        page_size: 10,
        search: params.search?.trim() || undefined,
        archived: false
      });
    },
    search: pageSearchQuery,
    pageSize: 10,
    autoFetch: false
  });

  watch(() => pagePagination.items.value, (list) => {
    if (!list || list.length === 0) return;
    const nextCache = { ...resolvedPageCache.value };
    for (const p of list) {
      const numId = Number(p.id);
      if (!Number.isNaN(numId)) {
        nextCache[numId] = {
          id: numId,
          title: p.title,
          slug: p.slug
        };
      }
    }
    resolvedPageCache.value = nextCache;
  }, { deep: true });

  const pageLookup = computed(() => resolvedPageCache.value);

  const ensurePagesLoaded = async () => {
    if (!hasLoadedPagesOnce.value && !pagePagination.isLoading.value) {
      hasLoadedPagesOnce.value = true;
      await pagePagination.fetchFirstPage();
    }
  };

  const resolveAssignedPageSummary = async (pageId: number) => {
    if (resolvedPageCache.value[pageId] || inFlightPageResolutions.has(pageId)) return;
    inFlightPageResolutions.add(pageId);
    try {
      const detail = await cmsService.getPageDetail(pageId);
      const numId = Number(detail.id);
      if (!Number.isNaN(numId)) {
        resolvedPageCache.value = {
          ...resolvedPageCache.value,
          [numId]: {
            id: numId,
            title: detail.title,
            slug: detail.slug
          }
        };
      }
    } catch {
      // Non-fatal fallback: tree/form renders "CMS Page #{pageId}"
    } finally {
      inFlightPageResolutions.delete(pageId);
    }
  };

  const resolveMenuAssignedPages = async (items: CmsNavigationItem[]) => {
    const missingPageIds = Array.from(
      new Set(
        items
          .filter((item): item is CmsNavigationItem & { page: number } =>
            item.link_type === 'PAGE' && typeof item.page === 'number' && !Number.isNaN(item.page)
          )
          .map(item => item.page)
          .filter(pageId => !resolvedPageCache.value[pageId] && !inFlightPageResolutions.has(pageId))
      )
    );
    if (missingPageIds.length === 0) return;

    missingPageIds.forEach(id => inFlightPageResolutions.add(id));
    try {
      const nextCache = { ...resolvedPageCache.value };
      let hasUpdates = false;
      const batchSize = 8;

      for (let i = 0; i < missingPageIds.length; i += batchSize) {
        const batch = missingPageIds.slice(i, i + batchSize);
        const results = await Promise.allSettled(batch.map(id => cmsService.getPageDetail(id)));
        for (const result of results) {
          if (result.status === 'fulfilled' && result.value) {
            const detail = result.value;
            const numId = Number(detail.id);
            if (!Number.isNaN(numId)) {
              nextCache[numId] = {
                id: numId,
                title: detail.title,
                slug: detail.slug
              };
              hasUpdates = true;
            }
          }
        }
      }

      if (hasUpdates) {
        resolvedPageCache.value = nextCache;
      }
    } finally {
      missingPageIds.forEach(id => inFlightPageResolutions.delete(id));
    }
  };

  return {
    pageSearchQuery,
    resolvedPageCache,
    pagePagination,
    pageLookup,
    ensurePagesLoaded,
    resolveAssignedPageSummary,
    resolveMenuAssignedPages
  };
}
