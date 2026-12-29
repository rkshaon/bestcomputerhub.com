<!-- File: /features/admin/campaigns/components/CampaignSelectionPicker.vue -->
<script setup lang="ts">
import { X } from 'lucide-vue-next';
import CampaignEntitySearch, { type CampaignPickOption } from './CampaignEntitySearch.vue';
import { useProductService } from '@/composables/useProductService';
import { useCategoryService } from '@/composables/useCategoryService';
import { useBrandService } from '@/composables/useBrandService';
import type { PickedCategory, PickedNamed, PickedProduct } from '@/utils/campaign';

/**
 * What a campaign covers: hand-picked products (each may carry its own
 * rule), whole categories (with their sub-categories), brands, and products
 * to leave out. Which of them are actually discounted is decided by the
 * backend and shown by the preview.
 */
defineProps<{ disabled?: boolean }>();

const products = defineModel<PickedProduct[]>('products', { required: true });
const categories = defineModel<PickedCategory[]>('categories', { required: true });
const brands = defineModel<PickedNamed[]>('brands', { required: true });
const excludes = defineModel<PickedNamed[]>('excludes', { required: true });

const productService = useProductService();
const categoryService = useCategoryService();
const brandService = useBrandService();

const searchProducts = async (query: string): Promise<CampaignPickOption[]> => {
  const response = await productService.getProductsList({ search: query, page_size: 10 });
  return (response.results ?? []).map((p) => ({ id: Number(p.id), name: p.name }));
};
const searchCategories = async (query: string): Promise<CampaignPickOption[]> => {
  const response = await categoryService.getCategoriesList({ search: query, page_size: 10 });
  return (response.results ?? []).map((c) => ({ id: Number(c.id), name: c.name }));
};
const searchBrands = async (query: string): Promise<CampaignPickOption[]> => {
  const list = await brandService.getBrandsList({ search: query });
  return list.slice(0, 10).map((b) => ({ id: Number(b.id), name: b.name }));
};

const addProduct = (option: CampaignPickOption) => {
  if (products.value.some((p) => p.id === option.id)) return;
  products.value = [...products.value, { ...option, overrideType: '', overrideValue: null }];
};
const addCategory = (option: CampaignPickOption) => {
  if (categories.value.some((c) => c.id === option.id)) return;
  categories.value = [...categories.value, { ...option, includeDescendants: true }];
};
const addBrand = (option: CampaignPickOption) => {
  if (brands.value.some((b) => b.id === option.id)) return;
  brands.value = [...brands.value, { ...option }];
};
const addExclude = (option: CampaignPickOption) => {
  if (excludes.value.some((p) => p.id === option.id)) return;
  excludes.value = [...excludes.value, { ...option }];
};

const setProduct = (id: number, patch: Partial<PickedProduct>) => {
  products.value = products.value.map((p) => (p.id === id ? { ...p, ...patch } : p));
};
const setCategory = (id: number, patch: Partial<PickedCategory>) => {
  categories.value = categories.value.map((c) => (c.id === id ? { ...c, ...patch } : c));
};

const chip = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted text-xs font-semibold text-foreground';
const inputClass = 'h-8 px-2 text-xs font-semibold bg-muted/50 border border-input rounded-lg text-foreground outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50';
const heading = 'text-[10px] font-bold uppercase tracking-wider text-muted-foreground';
</script>

<template>
  <div class="space-y-6">
    <section class="space-y-2" aria-labelledby="campaign-products-heading">
      <h3 id="campaign-products-heading" :class="heading">Products</h3>
      <CampaignEntitySearch
        label="Search products to add"
        placeholder="Search products by name…"
        :search="searchProducts"
        :disabled="disabled"
        @pick="addProduct"
      />
      <ul v-if="products.length" class="space-y-1.5" data-testid="picked-products">
        <li v-for="p in products" :key="p.id" class="flex flex-wrap items-center gap-2 rounded-lg border border-border px-3 py-2">
          <span class="text-xs font-bold text-foreground flex-1 min-w-[10rem]">{{ p.name }}</span>
          <select
            :value="p.overrideType"
            :class="inputClass"
            :disabled="disabled"
            :aria-label="`Own rule for ${p.name}`"
            @change="setProduct(p.id, { overrideType: ($event.target as HTMLSelectElement).value as PickedProduct['overrideType'] })"
          >
            <option value="">Campaign rule</option>
            <option value="PERCENTAGE">Own % off</option>
            <option value="FLAT">Own amount off</option>
          </select>
          <input
            v-if="p.overrideType"
            :value="p.overrideValue ?? ''"
            type="number"
            min="0"
            step="0.01"
            :class="[inputClass, 'w-24']"
            :disabled="disabled"
            :aria-label="`Own value for ${p.name}`"
            @input="setProduct(p.id, { overrideValue: ($event.target as HTMLInputElement).value })"
          />
          <button
            type="button"
            class="text-muted-foreground hover:text-destructive disabled:opacity-40"
            :disabled="disabled"
            :aria-label="`Remove ${p.name}`"
            @click="products = products.filter((x) => x.id !== p.id)"
          >
            <X class="w-4 h-4" />
          </button>
        </li>
      </ul>
    </section>

    <section class="space-y-2" aria-labelledby="campaign-categories-heading">
      <h3 id="campaign-categories-heading" :class="heading">Categories</h3>
      <CampaignEntitySearch
        label="Search categories to add"
        placeholder="Search categories…"
        :search="searchCategories"
        :disabled="disabled"
        @pick="addCategory"
      />
      <ul v-if="categories.length" class="space-y-1.5" data-testid="picked-categories">
        <li v-for="c in categories" :key="c.id" class="flex flex-wrap items-center gap-3 rounded-lg border border-border px-3 py-2">
          <span class="text-xs font-bold text-foreground flex-1 min-w-[10rem]">{{ c.name }}</span>
          <label class="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <input
              type="checkbox"
              class="rounded border-input"
              :checked="c.includeDescendants"
              :disabled="disabled"
              @change="setCategory(c.id, { includeDescendants: ($event.target as HTMLInputElement).checked })"
            />
            Include sub-categories
          </label>
          <button
            type="button"
            class="text-muted-foreground hover:text-destructive disabled:opacity-40"
            :disabled="disabled"
            :aria-label="`Remove ${c.name}`"
            @click="categories = categories.filter((x) => x.id !== c.id)"
          >
            <X class="w-4 h-4" />
          </button>
        </li>
      </ul>
    </section>

    <section class="space-y-2" aria-labelledby="campaign-brands-heading">
      <h3 id="campaign-brands-heading" :class="heading">Brands</h3>
      <CampaignEntitySearch
        label="Search brands to add"
        placeholder="Search brands…"
        :search="searchBrands"
        :disabled="disabled"
        @pick="addBrand"
      />
      <div v-if="brands.length" class="flex flex-wrap gap-2" data-testid="picked-brands">
        <span v-for="b in brands" :key="b.id" :class="chip">
          {{ b.name }}
          <button type="button" :disabled="disabled" :aria-label="`Remove ${b.name}`" @click="brands = brands.filter((x) => x.id !== b.id)">
            <X class="w-3.5 h-3.5" />
          </button>
        </span>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="campaign-excludes-heading">
      <h3 id="campaign-excludes-heading" :class="heading">Leave these products out</h3>
      <CampaignEntitySearch
        label="Search products to leave out"
        placeholder="Search products to exclude…"
        :search="searchProducts"
        :disabled="disabled"
        @pick="addExclude"
      />
      <div v-if="excludes.length" class="flex flex-wrap gap-2" data-testid="picked-excludes">
        <span v-for="p in excludes" :key="p.id" :class="chip">
          {{ p.name }}
          <button type="button" :disabled="disabled" :aria-label="`Remove ${p.name}`" @click="excludes = excludes.filter((x) => x.id !== p.id)">
            <X class="w-3.5 h-3.5" />
          </button>
        </span>
      </div>
    </section>
  </div>
</template>
