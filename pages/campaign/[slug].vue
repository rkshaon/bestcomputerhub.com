<!-- File: /pages/campaign/[slug].vue -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, createError, useAsyncData, useRuntimeConfig, useSeoMeta } from '#app';
import { useCampaignService } from '@/composables/useCampaignService';
import { useCmsService } from '@/composables/useCmsService';
import { useProductService } from '@/composables/useProductService';
import { decodeHtmlEntities } from '@/utils';
import { collectRichTextBlocks, resolveOriginFromUrl } from '@/utils/cms';
import { campaignRuleLabel } from '@/utils/campaign';
import type { Product } from '@/types';
import UiBreadcrumbs from '@/components/ui/UiBreadcrumbs.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import CmsRichTextSection from '@/components/cms/CmsRichTextSection.vue';
import CampaignCountdown from '@/components/commerce/CampaignCountdown.vue';
import CommerceProductCard from '@/components/commerce/ProductCard.vue';

/**
 * Campaign landing page: the linked CMS page's text first, then the
 * countdown and the discounted products. The backend answers 404 before the
 * campaign starts and after it ends or is cancelled, and that is shown as
 * an ordinary not-found page.
 */
const route = useRoute();
const campaignService = useCampaignService();
const cmsService = useCmsService();
const productService = useProductService();
const runtimeConfig = useRuntimeConfig();

const slug = computed(() => {
  const raw = route.params.slug;
  return (Array.isArray(raw) ? raw[0] : raw) || '';
});

const getStatus = (err: unknown): number | undefined => {
  const e = err as { status?: number; statusCode?: number; response?: { status?: number } } | null;
  return e?.status ?? e?.statusCode ?? e?.response?.status;
};

const { data: campaign, error: loadError } = await useAsyncData(
  `campaign-${slug.value}`,
  () => campaignService.getPublicCampaign(slug.value)
);

if (!campaign.value) {
  const status = getStatus(loadError.value);
  throw createError({
    statusCode: status === 404 || status === undefined ? 404 : status,
    statusMessage: status === 404 || status === undefined ? 'Campaign not found' : 'Unable to load the campaign',
    fatal: true
  });
}

const mediaOrigin = computed(() => {
  const publicCfg = runtimeConfig.public as Record<string, string | undefined>;
  return resolveOriginFromUrl(publicCfg.mediaBase || publicCfg.apiBase);
});

// The linked page is optional; a page that fails to load never hides the sale.
const { data: pageBlocks } = await useAsyncData(`campaign-page-${slug.value}`, async () => {
  const path = campaign.value?.cms_page?.path;
  if (!path) return [];
  try {
    const page = await cmsService.getPublicPageByPath(path);
    return collectRichTextBlocks(page.sections, { mediaOrigin: mediaOrigin.value });
  } catch {
    return [];
  }
});

const PAGE_SIZE = 12;
const currentPage = ref(1);
const isLoadingProducts = ref(false);
const ended = ref(false);

const fetchProducts = (page: number) =>
  productService.getProductsList({ campaign: slug.value, page, page_size: PAGE_SIZE });

// The first page is the async-data result, so it is part of the server
// payload and survives hydration; plain refs filled inside the handler would
// come up empty in the browser. `null` means the request failed.
const { data: firstPage } = await useAsyncData(`campaign-products-${slug.value}`, () =>
  fetchProducts(1).catch(() => null)
);

const products = ref<Product[]>(firstPage.value?.results ?? []);
const totalCount = ref(firstPage.value?.count ?? products.value.length);
const productsError = ref(firstPage.value === null);

const loadProducts = async () => {
  isLoadingProducts.value = true;
  productsError.value = false;
  try {
    const response = await fetchProducts(currentPage.value);
    products.value = response.results ?? [];
    totalCount.value = response.count ?? products.value.length;
  } catch {
    productsError.value = true;
  } finally {
    isLoadingProducts.value = false;
  }
};

const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / PAGE_SIZE)));

const changePage = async (page: number) => {
  currentPage.value = page;
  await loadProducts();
};

const title = computed(() => decodeHtmlEntities(campaign.value?.name ?? 'Campaign'));
const ruleText = computed(() =>
  campaign.value ? campaignRuleLabel(campaign.value.discount_type, campaign.value.discount_value) : ''
);
const breadcrumbs = computed(() => [{ name: title.value, url: `/campaign/${slug.value}/` }]);

useSeoMeta({
  title: () => title.value,
  description: () => campaign.value?.description?.trim() || `${title.value}: limited-time prices on selected products.`
});
</script>

<template>
  <div v-if="campaign" class="pb-10">
    <div class="container mx-auto px-4 pt-4">
      <UiBreadcrumbs :items="breadcrumbs" />
    </div>

    <div class="container mx-auto px-4 mt-4 space-y-8">
      <header class="rounded-2xl border border-border/80 bg-card p-6 sm:p-10 space-y-5">
        <div class="space-y-2">
          <p v-if="ruleText" class="text-xs font-bold uppercase tracking-wider text-destructive">{{ ruleText }}</p>
          <h1 class="text-2xl sm:text-[26px] font-display font-bold tracking-tight leading-tight text-foreground">
            {{ title }}
          </h1>
          <p v-if="campaign.description" class="text-sm text-muted-foreground max-w-2xl">{{ campaign.description }}</p>
        </div>
        <CampaignCountdown :ends-at="campaign.ends_at" :server-time="campaign.server_time" @ended="ended = true" />
      </header>

      <article v-if="pageBlocks && pageBlocks.length > 0" class="rounded-2xl border border-border/80 bg-card p-6 sm:p-10 space-y-4" data-testid="campaign-content">
        <CmsRichTextSection v-for="item in pageBlocks" :key="item.key" :body="item.body" :alignment="item.alignment" />
      </article>

      <section class="space-y-4" aria-labelledby="campaign-products-heading">
        <h2 id="campaign-products-heading" class="text-lg font-bold text-foreground">Products in this campaign</h2>

        <p v-if="ended" class="text-sm font-medium text-muted-foreground">
          This campaign has ended. Prices on this page may already be back to normal.
        </p>
        <p v-if="productsError" class="text-sm text-destructive">The products could not be loaded. Please try again.</p>
        <p v-else-if="!isLoadingProducts && products.length === 0" class="text-sm text-muted-foreground">
          No products are in this campaign right now.
        </p>

        <div v-else class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4" data-testid="campaign-products">
          <CommerceProductCard
            v-for="(product, index) in products"
            :key="product.id"
            :product="product"
            :list-id="`campaign-${slug}`"
            :list-name="title"
            :list-index="index"
          />
        </div>

        <UiPagination
          v-if="totalCount > PAGE_SIZE"
          :current-page="currentPage"
          :total-pages="totalPages"
          :total-count="totalCount"
          :items-per-page="PAGE_SIZE"
          item-label="products"
          @update:current-page="changePage"
        />
      </section>
    </div>
  </div>
</template>
