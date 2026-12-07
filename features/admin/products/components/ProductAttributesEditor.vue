<!-- File: /features/admin/products/components/ProductAttributesEditor.vue -->
<!--
  Structured product attributes inside the product form.
  v-model holds the product's attributes grouped per attribute (same shape as
  product detail `attributes`); the parent derives `attribute_value_ids` from it.
-->
<script setup lang="ts">
import { ref, computed, nextTick } from 'vue';
import { Plus, X, Loader2, Search, SlidersHorizontal } from 'lucide-vue-next';
import { useAttributeService } from '@/composables/useAttributeService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { handleApiError } from '@/composables/useToast';
import type { Attribute, AttributeValue, ProductAttribute } from '@/types';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';

interface Props {
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), { disabled: false });
const rows = defineModel<ProductAttribute[]>({ required: true });

const attributeService = useAttributeService();
const { hasPermission } = useAdminPermissions();

const canBrowseAttributes = computed(() => hasPermission('product_api.view_attribute'));
const canCreateAttribute = computed(() => hasPermission('product_api.add_attribute'));
const canBrowseValues = computed(() => hasPermission('product_api.view_attributevalue'));
const canCreateValue = computed(() => hasPermission('product_api.add_attributevalue'));

// ── Attribute picker ────────────────────────────────────────────────────────
const isAttributePickerOpen = ref(false);
const attributeSearch = ref('');
const attributeSearchInputRef = ref<HTMLInputElement | null>(null);
const isCreatingAttribute = ref(false);

const attributePagination = useInfinitePagination<Attribute>({
  fetcher: (params) =>
    attributeService.getAttributesPage({ page: params.page, page_size: 20, search: params.search || undefined }),
  search: attributeSearch,
  pageSize: 20,
  dedupeKey: (a) => a.id,
  autoFetch: false
});

const usedAttributeIds = computed(() => new Set(rows.value.map((row) => row.id)));
const attributeOptions = computed(() =>
  attributePagination.items.value.filter((attribute) => !usedAttributeIds.value.has(attribute.id))
);
const typedAttributeName = computed(() => attributeSearch.value.trim());
const showCreateAttribute = computed(
  () =>
    canCreateAttribute.value &&
    typedAttributeName.value.length > 0 &&
    !attributePagination.isLoading.value &&
    !attributePagination.items.value.some((a) => a.name.toLowerCase() === typedAttributeName.value.toLowerCase())
);

const openAttributePicker = async () => {
  if (props.disabled || !canBrowseAttributes.value) return;
  closeValuePicker();
  isAttributePickerOpen.value = true;
  attributeSearch.value = '';
  if (attributePagination.items.value.length === 0) attributePagination.refresh();
  await nextTick();
  attributeSearchInputRef.value?.focus();
};

const closeAttributePicker = () => {
  isAttributePickerOpen.value = false;
};

const addAttributeRow = async (attribute: Attribute) => {
  if (usedAttributeIds.value.has(attribute.id)) return;
  rows.value = [
    ...rows.value,
    {
      id: attribute.id,
      name: attribute.name,
      slug: attribute.slug,
      group: attribute.group,
      unit: attribute.unit,
      is_filterable: attribute.is_filterable,
      values: []
    }
  ];
  closeAttributePicker();
  await openValuePicker(attribute.id);
};

const createAndAddAttribute = async () => {
  const name = typedAttributeName.value;
  if (!name || isCreatingAttribute.value || !canCreateAttribute.value) return;
  isCreatingAttribute.value = true;
  try {
    const created = await attributeService.createAttribute({ name });
    attributePagination.items.value = [created, ...attributePagination.items.value];
    await addAttributeRow(created);
  } catch (err: unknown) {
    handleApiError(err, 'Failed to create attribute.');
  } finally {
    isCreatingAttribute.value = false;
  }
};

const removeAttributeRow = (attributeId: number) => {
  if (props.disabled) return;
  rows.value = rows.value.filter((row) => row.id !== attributeId);
  if (activeValueAttributeId.value === attributeId) closeValuePicker();
};

// ── Value picker (one attribute at a time) ──────────────────────────────────
const activeValueAttributeId = ref<number | null>(null);
const valueSearch = ref('');
const valueSearchInputRef = ref<HTMLInputElement[] | HTMLInputElement | null>(null);
const isCreatingValue = ref(false);

const valuePagination = useInfinitePagination<AttributeValue>({
  fetcher: async (params) => {
    if (!params.attribute) return [];
    return await attributeService.getAttributeValuesPage({
      page: params.page,
      page_size: 20,
      search: params.search || undefined,
      attribute: Number(params.attribute)
    });
  },
  search: valueSearch,
  extraParams: computed(() => ({ attribute: activeValueAttributeId.value })),
  pageSize: 20,
  dedupeKey: (v) => v.id,
  autoFetch: false
});

const activeRow = computed(() => rows.value.find((row) => row.id === activeValueAttributeId.value) ?? null);
const selectedValueIds = computed(() => new Set(activeRow.value?.values.map((v) => v.id) ?? []));
const valueOptions = computed(() =>
  valuePagination.items.value.filter((value) => !selectedValueIds.value.has(value.id))
);
const typedValue = computed(() => valueSearch.value.trim());
const showCreateValue = computed(
  () =>
    canCreateValue.value &&
    typedValue.value.length > 0 &&
    !valuePagination.isLoading.value &&
    !valuePagination.items.value.some((v) => v.value.toLowerCase() === typedValue.value.toLowerCase())
);

const focusValueSearch = () => {
  const el = valueSearchInputRef.value;
  (Array.isArray(el) ? el[0] : el)?.focus();
};

const openValuePicker = async (attributeId: number) => {
  if (props.disabled || (!canBrowseValues.value && !canCreateValue.value)) return;
  closeAttributePicker();
  valueSearch.value = '';
  activeValueAttributeId.value = attributeId;
  await nextTick();
  focusValueSearch();
};

function closeValuePicker() {
  activeValueAttributeId.value = null;
  valueSearch.value = '';
}

const addValueToActiveRow = (value: Pick<AttributeValue, 'id' | 'value' | 'slug'>) => {
  const attributeId = activeValueAttributeId.value;
  if (attributeId === null) return;
  rows.value = rows.value.map((row) =>
    row.id === attributeId && !row.values.some((v) => v.id === value.id)
      ? { ...row, values: [...row.values, { id: value.id, value: value.value, slug: value.slug }] }
      : row
  );
  valueSearch.value = '';
  focusValueSearch();
};

const createAndAddValue = async () => {
  const attributeId = activeValueAttributeId.value;
  const text = typedValue.value;
  if (attributeId === null || !text || isCreatingValue.value || !canCreateValue.value) return;
  isCreatingValue.value = true;
  try {
    // Get-or-create: an equivalent existing value ("16 gb" vs "16GB") is returned instead of a duplicate.
    const saved = await attributeService.getOrCreateAttributeValue({ attribute: attributeId, value: text });
    addValueToActiveRow(saved);
  } catch (err: unknown) {
    handleApiError(err, 'Failed to add value.');
  } finally {
    isCreatingValue.value = false;
  }
};

const handleValueEnter = () => {
  const exact = valueOptions.value.find((v) => v.value.toLowerCase() === typedValue.value.toLowerCase());
  if (exact) addValueToActiveRow(exact);
  else if (showCreateValue.value) createAndAddValue();
};

const removeValue = (attributeId: number, valueId: number) => {
  if (props.disabled) return;
  rows.value = rows.value.map((row) =>
    row.id === attributeId ? { ...row, values: row.values.filter((v) => v.id !== valueId) } : row
  );
};

const emptyRowCount = computed(() => rows.value.filter((row) => row.values.length === 0).length);
</script>

<template>
  <div class="space-y-2">
    <div class="flex items-center justify-between gap-2">
      <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
        <SlidersHorizontal class="w-3.5 h-3.5" />
        Attributes
      </span>
      <button
        v-if="canBrowseAttributes"
        type="button"
        class="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-border text-[11px] font-bold text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="disabled"
        :aria-expanded="isAttributePickerOpen"
        @click="isAttributePickerOpen ? closeAttributePicker() : openAttributePicker()"
      >
        <Plus class="w-3.5 h-3.5" />
        Add Attribute
      </button>
    </div>

    <!-- Attribute picker -->
    <div v-if="isAttributePickerOpen" class="rounded-xl border border-border bg-card shadow-sm" @keydown.esc.stop.prevent="closeAttributePicker">
      <div class="p-2 border-b border-border relative">
        <Search class="w-3.5 h-3.5 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <input
          ref="attributeSearchInputRef"
          v-model="attributeSearch"
          type="search"
          placeholder="Search attributes, e.g. RAM Type"
          aria-label="Search attributes"
          class="w-full h-9 pl-8 pr-2.5 bg-muted/40 border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
          @keydown.enter.prevent="showCreateAttribute ? createAndAddAttribute() : (attributeOptions[0] && addAttributeRow(attributeOptions[0]))"
        />
      </div>
      <ul class="max-h-56 overflow-y-auto py-1" role="listbox" aria-label="Attributes">
        <li v-if="showCreateAttribute">
          <button
            type="button"
            class="w-full px-3 py-2 text-left text-xs font-semibold text-primary hover:bg-primary/10 flex items-center gap-2 cursor-pointer disabled:opacity-60"
            :disabled="isCreatingAttribute"
            @click="createAndAddAttribute"
          >
            <Loader2 v-if="isCreatingAttribute" class="w-3.5 h-3.5 animate-spin" />
            <Plus v-else class="w-3.5 h-3.5" />
            Create attribute "{{ typedAttributeName }}"
          </button>
        </li>
        <li v-for="attribute in attributeOptions" :key="attribute.id">
          <button
            type="button"
            role="option"
            :aria-selected="false"
            class="w-full px-3 py-2 text-left text-xs hover:bg-muted flex items-center justify-between gap-2 cursor-pointer"
            @click="addAttributeRow(attribute)"
          >
            <span class="font-semibold text-foreground truncate">
              {{ attribute.name }}<span v-if="attribute.unit" class="font-normal text-muted-foreground"> ({{ attribute.unit }})</span>
            </span>
            <span class="text-[10px] text-muted-foreground shrink-0">{{ attribute.group || 'General' }}</span>
          </button>
        </li>
        <li v-if="attributePagination.isLoading.value && attributePagination.items.value.length === 0" class="px-3 py-3 text-xs text-muted-foreground flex items-center gap-2">
          <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" /> Loading attributes...
        </li>
        <li v-else-if="attributeOptions.length === 0 && !showCreateAttribute" class="px-3 py-3 text-xs text-muted-foreground">
          {{ typedAttributeName ? 'No matching attributes.' : 'No more attributes to add.' }}
        </li>
      </ul>
      <UiInfiniteScroll
        :has-more="attributePagination.hasMore.value"
        :is-loading="attributePagination.isFetchingNextPage.value"
        :error="attributePagination.error.value"
        :show-end-text="false"
        @load-more="attributePagination.loadNextPage"
        @retry="attributePagination.loadNextPage"
      />
    </div>

    <!-- Selected attributes -->
    <p v-if="rows.length === 0 && !isAttributePickerOpen" class="text-[11px] text-muted-foreground p-3 border border-dashed border-border rounded-xl">
      No attributes yet. Add properties such as RAM Type or Capacity so this product appears in category filters.
    </p>

    <ul v-else class="space-y-2">
      <li v-for="row in rows" :key="row.id" class="rounded-xl border border-border bg-muted/20 p-2.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs font-bold text-foreground mr-1">
            {{ row.name }}<span v-if="row.unit" class="font-normal text-muted-foreground"> ({{ row.unit }})</span>
          </span>
          <span
            v-for="value in row.values"
            :key="value.id"
            class="inline-flex items-center gap-1 h-6 pl-2 pr-1 rounded-md bg-primary/10 text-primary border border-primary/20 text-[11px] font-semibold"
          >
            {{ value.value }}
            <button
              type="button"
              class="p-0.5 rounded hover:bg-primary/20 cursor-pointer disabled:cursor-not-allowed"
              :disabled="disabled"
              :title="`Remove ${value.value}`"
              :aria-label="`Remove ${value.value} from ${row.name}`"
              @click="removeValue(row.id, value.id)"
            >
              <X class="w-3 h-3" />
            </button>
          </span>
          <button
            v-if="activeValueAttributeId !== row.id && (canBrowseValues || canCreateValue)"
            type="button"
            class="inline-flex items-center gap-1 h-6 px-2 rounded-md border border-dashed border-border text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:border-foreground/40 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="disabled"
            :aria-label="`Add value to ${row.name}`"
            @click="openValuePicker(row.id)"
          >
            <Plus class="w-3 h-3" /> Value
          </button>
          <button
            type="button"
            class="ml-auto p-1 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="disabled"
            :title="`Remove ${row.name}`"
            :aria-label="`Remove attribute ${row.name}`"
            @click="removeAttributeRow(row.id)"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Value picker for this row -->
        <div
          v-if="activeValueAttributeId === row.id"
          class="mt-2 rounded-lg border border-border bg-card"
          @keydown.esc.stop.prevent="closeValuePicker"
        >
          <div class="p-2 border-b border-border flex items-center gap-2">
            <input
              ref="valueSearchInputRef"
              v-model="valueSearch"
              type="search"
              :placeholder="canCreateValue ? `Search or type a new ${row.name} value` : `Search ${row.name} values`"
              :aria-label="`Search ${row.name} values`"
              class="flex-1 h-8 px-2.5 bg-muted/40 border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
              @keydown.enter.prevent="handleValueEnter"
            />
            <button
              type="button"
              class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              title="Done"
              aria-label="Close value picker"
              @click="closeValuePicker"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          </div>
          <ul class="max-h-44 overflow-y-auto py-1" role="listbox" :aria-label="`${row.name} values`">
            <li v-if="showCreateValue">
              <button
                type="button"
                class="w-full px-3 py-1.5 text-left text-xs font-semibold text-primary hover:bg-primary/10 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                :disabled="isCreatingValue"
                @click="createAndAddValue"
              >
                <Loader2 v-if="isCreatingValue" class="w-3.5 h-3.5 animate-spin" />
                <Plus v-else class="w-3.5 h-3.5" />
                Add "{{ typedValue }}"
              </button>
            </li>
            <li v-for="value in valueOptions" :key="value.id">
              <button
                type="button"
                role="option"
                :aria-selected="false"
                class="w-full px-3 py-1.5 text-left text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                @click="addValueToActiveRow(value)"
              >
                {{ value.value }}
              </button>
            </li>
            <li v-if="valuePagination.isLoading.value && valuePagination.items.value.length === 0" class="px-3 py-2.5 text-xs text-muted-foreground flex items-center gap-2">
              <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" /> Loading values...
            </li>
            <li v-else-if="valueOptions.length === 0 && !showCreateValue" class="px-3 py-2.5 text-xs text-muted-foreground">
              {{ typedValue ? 'No matching values.' : 'No other values yet. Type one to add it.' }}
            </li>
          </ul>
          <UiInfiniteScroll
            :has-more="valuePagination.hasMore.value"
            :is-loading="valuePagination.isFetchingNextPage.value"
            :error="valuePagination.error.value"
            :show-end-text="false"
            @load-more="valuePagination.loadNextPage"
            @retry="valuePagination.loadNextPage"
          />
        </div>
      </li>
    </ul>

    <p v-if="emptyRowCount > 0" class="text-[11px] text-muted-foreground">
      Attributes without a value are not saved.
    </p>
  </div>
</template>
