// File: /features/admin/attributes/composables/useAttributeValues.ts
import { ref, computed, watch } from 'vue';
import type { Ref } from 'vue';
import { useAttributeService } from '@/composables/useAttributeService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { useToast } from '@/composables/useToast';
import type { AttributeValue } from '@/types';

export const PERM_VIEW_VALUES = 'product_api.view_attributevalue';
const PERM_ADD_VALUE = 'product_api.add_attributevalue';
const PERM_CHANGE_VALUE = 'product_api.change_attributevalue';
const PERM_DELETE_VALUE = 'product_api.delete_attributevalue';

/**
 * State and actions of the values panel in the attribute view modal.
 * `viewAttributeId` is the attribute whose values are listed (null when the
 * modal is closed); `onChanged` runs after a value is added or deleted so the
 * caller can refresh its attribute list (value counts).
 */
export function useAttributeValues(viewAttributeId: Ref<number | null>, onChanged: () => Promise<void> | void) {
  const attributeService = useAttributeService();
  const { hasPermission } = useAdminPermissions();
  const { toastSuccess, handleApiError, extractErrorMessage } = useToast();

  const canViewValues = computed(() => hasPermission(PERM_VIEW_VALUES));
  const canAddValue = computed(() => hasPermission(PERM_ADD_VALUE));
  const canEditValue = computed(() => hasPermission(PERM_CHANGE_VALUE));
  const canDeleteValue = computed(() => hasPermission(PERM_DELETE_VALUE));

  const valueSearch = ref('');
  const newValue = ref('');
  const isAddingValue = ref(false);
  const valueError = ref<string | null>(null);
  const editingValueId = ref<number | null>(null);
  const editingValueText = ref('');
  const savingValueId = ref<number | null>(null);
  const deletingValueId = ref<number | null>(null);
  const confirmDeleteValueId = ref<number | null>(null);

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
    extraParams: computed(() => ({ attribute: canViewValues.value ? viewAttributeId.value : null })),
    pageSize: 20,
    dedupeKey: (v) => v.id,
    autoFetch: false
  });

  watch(viewAttributeId, (id) => {
    valueSearch.value = '';
    newValue.value = '';
    valueError.value = null;
    editingValueId.value = null;
    confirmDeleteValueId.value = null;
    if (!id) valuePagination.reset();
  });

  const refreshAfterValueChange = async () => {
    await valuePagination.refresh();
    await onChanged();
  };

  const handleAddValue = async () => {
    const attributeId = viewAttributeId.value;
    const text = newValue.value.trim();
    if (!attributeId || !text || isAddingValue.value || !canAddValue.value) return;
    isAddingValue.value = true;
    valueError.value = null;
    try {
      const saved = await attributeService.getOrCreateAttributeValue({ attribute: attributeId, value: text });
      const existed = valuePagination.items.value.some((item) => item.id === saved.id);
      toastSuccess(existed ? `"${saved.value}" already exists.` : `Value "${saved.value}" added.`);
      if (newValue.value.trim() === text) newValue.value = '';
      await refreshAfterValueChange();
    } catch (err: unknown) {
      valueError.value = extractErrorMessage(err, 'Failed to add value.');
      handleApiError(err, 'Failed to add value.');
    } finally {
      isAddingValue.value = false;
    }
  };

  const startEditValue = (value: AttributeValue) => {
    if (!canEditValue.value) return;
    confirmDeleteValueId.value = null;
    editingValueId.value = value.id;
    editingValueText.value = value.value;
  };

  const saveEditValue = async (value: AttributeValue) => {
    if (editingValueId.value !== value.id || savingValueId.value !== null) return;
    const text = editingValueText.value.trim();
    if (!text || text === value.value) {
      editingValueId.value = null;
      return;
    }
    savingValueId.value = value.id;
    valueError.value = null;
    try {
      const updated = await attributeService.updateAttributeValue(value.id, { value: text });
      const idx = valuePagination.items.value.findIndex((item) => item.id === value.id);
      const current = valuePagination.items.value[idx];
      if (current) valuePagination.items.value[idx] = { ...current, ...updated };
      editingValueId.value = null;
      toastSuccess('Value renamed.');
    } catch (err: unknown) {
      valueError.value = extractErrorMessage(err, 'Failed to rename value.');
      handleApiError(err, 'Failed to rename value.');
    } finally {
      savingValueId.value = null;
    }
  };

  const handleDeleteValue = async (value: AttributeValue) => {
    if (!canDeleteValue.value || deletingValueId.value !== null) return;
    deletingValueId.value = value.id;
    valueError.value = null;
    try {
      await attributeService.deleteAttributeValue(value.id);
      confirmDeleteValueId.value = null;
      toastSuccess(`Value "${value.value}" deleted.`);
      await refreshAfterValueChange();
    } catch (err: unknown) {
      // Blocked by the backend while active products use the value.
      valueError.value = extractErrorMessage(err, 'Failed to delete value.');
      handleApiError(err, 'Failed to delete value.');
    } finally {
      deletingValueId.value = null;
    }
  };

  return {
    canViewValues,
    canAddValue,
    canEditValue,
    canDeleteValue,
    valueSearch,
    newValue,
    isAddingValue,
    valueError,
    editingValueId,
    editingValueText,
    savingValueId,
    deletingValueId,
    confirmDeleteValueId,
    valuePagination,
    handleAddValue,
    startEditValue,
    saveEditValue,
    handleDeleteValue
  };
}
