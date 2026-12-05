<!-- File: /components/admin/BuilderStepGroupsPanel.vue -->
<script setup lang="ts">
import { ref, computed, nextTick } from 'vue';
import { FolderTree, Plus, Pencil, Trash2, Check, X, Loader2 } from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { decodeHtmlEntities } from '@/utils';
import type { BuilderStepGroup } from '@/types';
import UiButton from '@/components/ui/Button.vue';

/**
 * Step groups of one builder (e.g. "Core Components", "Peripherals & Others").
 * The parent owns the list (it also feeds the step forms' Group select) and refetches on `changed`.
 */
const props = defineProps<{
  builderId: number;
  groups: BuilderStepGroup[];
  isLoading: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const PERM_ADD = 'system_builder_api.add_builderstepgroup';
const PERM_CHANGE = 'system_builder_api.change_builderstepgroup';
const PERM_DELETE = 'system_builder_api.delete_builderstepgroup';

const builderService = useSystemBuilderService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();

const canAdd = computed(() => hasPermission(PERM_ADD));
const canChange = computed(() => hasPermission(PERM_CHANGE));
const canDelete = computed(() => hasPermission(PERM_DELETE));

const busyGroupId = ref<number | 'new' | null>(null);

// Add
const isAdding = ref(false);
const newName = ref('');
const addError = ref<string | null>(null);
const newNameInputRef = ref<HTMLInputElement | null>(null);

const openAdd = async () => {
  newName.value = '';
  addError.value = null;
  isAdding.value = true;
  await nextTick();
  newNameInputRef.value?.focus();
};

const submitAdd = async () => {
  const name = newName.value.trim();
  if (!name) {
    addError.value = 'Group name is required.';
    return;
  }
  if (busyGroupId.value !== null) return;
  busyGroupId.value = 'new';
  addError.value = null;
  try {
    await builderService.createBuilderStepGroup({ builder: props.builderId, name });
    toastSuccess('Step group created.');
    isAdding.value = false;
    emit('changed');
  } catch (err: unknown) {
    addError.value = extractErrorMessage(err, 'Failed to create step group.');
  } finally {
    busyGroupId.value = null;
  }
};

// Edit (name + display order, inline)
const editingGroupId = ref<number | null>(null);
const editName = ref('');
const editOrder = ref('');
const editError = ref<string | null>(null);
const editNameInputRef = ref<HTMLInputElement[]>([]);

const openEdit = async (group: BuilderStepGroup) => {
  editingGroupId.value = group.id;
  editName.value = decodeHtmlEntities(group.name);
  editOrder.value = String(group.display_order);
  editError.value = null;
  confirmDeleteGroupId.value = null;
  await nextTick();
  editNameInputRef.value[0]?.focus();
};

const submitEdit = async (group: BuilderStepGroup) => {
  const name = editName.value.trim();
  const orderRaw = editOrder.value.trim();
  if (!name) {
    editError.value = 'Group name is required.';
    return;
  }
  if (!/^\d+$/.test(orderRaw)) {
    editError.value = 'Order must be a whole number (0 or greater).';
    return;
  }
  if (busyGroupId.value !== null) return;
  busyGroupId.value = group.id;
  editError.value = null;
  try {
    await builderService.updateBuilderStepGroup(group.id, { name, display_order: Number(orderRaw) });
    toastSuccess('Step group updated.');
    editingGroupId.value = null;
    emit('changed');
  } catch (err: unknown) {
    editError.value = extractErrorMessage(err, 'Failed to update step group.');
  } finally {
    busyGroupId.value = null;
  }
};

// Delete (inline confirmation; the backend moves the group's steps to "no group")
const confirmDeleteGroupId = ref<number | null>(null);

const submitDelete = async (group: BuilderStepGroup) => {
  if (busyGroupId.value !== null) return;
  busyGroupId.value = group.id;
  try {
    await builderService.deleteBuilderStepGroup(group.id);
    toastSuccess('Step group deleted. Its steps are now ungrouped.');
    confirmDeleteGroupId.value = null;
    emit('changed');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to delete step group.');
  } finally {
    busyGroupId.value = null;
  }
};
</script>

<template>
  <div class="space-y-2">
    <div class="flex items-center justify-between gap-2">
      <h3 class="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
        <FolderTree class="w-3.5 h-3.5" />
        Step Groups
      </h3>
      <UiButton
        v-if="canAdd && !isAdding"
        type="button"
        variant="outline"
        class="h-8 px-3 rounded-lg text-[11px] font-bold gap-1.5"
        @click="openAdd"
      >
        <Plus class="w-3.5 h-3.5" />
        Add Group
      </UiButton>
    </div>

    <form v-if="isAdding" class="p-3 border border-border rounded-xl bg-muted/20 space-y-2" @submit.prevent="submitAdd">
      <div class="flex items-center gap-2">
        <input
          ref="newNameInputRef"
          v-model="newName"
          type="text"
          placeholder="e.g. Core Components"
          class="flex-1 h-9 px-3 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20"
          :disabled="busyGroupId === 'new'"
          @input="addError = null"
        />
        <UiButton type="button" variant="outline" class="h-9 px-3 rounded-lg text-[11px] font-bold" :disabled="busyGroupId === 'new'" @click="isAdding = false">Cancel</UiButton>
        <UiButton type="submit" variant="primary" class="h-9 px-3 rounded-lg text-[11px] font-bold gap-1.5" :disabled="busyGroupId === 'new' || !newName.trim()">
          <Loader2 v-if="busyGroupId === 'new'" class="w-3.5 h-3.5 animate-spin" />
          <span>Add</span>
        </UiButton>
      </div>
      <p v-if="addError" class="text-[11px] font-medium text-destructive">{{ addError }}</p>
    </form>

    <div v-if="isLoading && groups.length === 0" class="flex items-center gap-2 text-xs text-muted-foreground p-3">
      <Loader2 class="w-3.5 h-3.5 animate-spin" />
      <span>Loading step groups...</span>
    </div>

    <p v-else-if="groups.length === 0" class="text-xs text-muted-foreground p-3 border border-dashed border-border rounded-xl">
      No groups yet. Steps are shown ungrouped until you add a group (e.g. "Core Components") and pick it on the steps.
    </p>

    <ul v-else class="rounded-xl border border-border/70 divide-y divide-border/70 bg-card overflow-hidden">
      <li v-for="group in groups" :key="group.id" class="px-3 py-2">
        <form v-if="editingGroupId === group.id" class="space-y-1.5" @submit.prevent="submitEdit(group)">
          <div class="flex items-center gap-2">
            <input
              ref="editNameInputRef"
              v-model="editName"
              type="text"
              aria-label="Group name"
              class="flex-1 h-8 px-2.5 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20"
              :disabled="busyGroupId === group.id"
            />
            <input
              v-model="editOrder"
              type="number"
              min="0"
              step="1"
              aria-label="Group order"
              title="Order"
              class="w-16 h-8 px-2 bg-background border border-input rounded-lg text-xs font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20"
              :disabled="busyGroupId === group.id"
            />
            <button type="submit" class="p-1.5 rounded-lg text-primary hover:bg-primary/10 cursor-pointer disabled:opacity-50" title="Save" aria-label="Save group" :disabled="busyGroupId === group.id">
              <Loader2 v-if="busyGroupId === group.id" class="w-3.5 h-3.5 animate-spin" />
              <Check v-else class="w-3.5 h-3.5" />
            </button>
            <button type="button" class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer" title="Cancel" aria-label="Cancel editing group" :disabled="busyGroupId === group.id" @click="editingGroupId = null">
              <X class="w-3.5 h-3.5" />
            </button>
          </div>
          <p v-if="editError" class="text-[11px] font-medium text-destructive">{{ editError }}</p>
        </form>

        <div v-else class="flex items-center gap-2">
          <span class="w-6 text-[10px] font-mono text-muted-foreground shrink-0" title="Order">#{{ group.display_order }}</span>
          <span class="flex-1 min-w-0 text-xs font-bold text-foreground truncate">{{ decodeHtmlEntities(group.name) }}</span>

          <template v-if="confirmDeleteGroupId === group.id">
            <span class="text-[11px] text-muted-foreground">Delete? Its steps become ungrouped.</span>
            <UiButton type="button" variant="destructive" class="h-7 px-2.5 rounded-lg text-[11px] font-bold gap-1" :disabled="busyGroupId === group.id" @click="submitDelete(group)">
              <Loader2 v-if="busyGroupId === group.id" class="w-3 h-3 animate-spin" />
              <span>Delete</span>
            </UiButton>
            <UiButton type="button" variant="outline" class="h-7 px-2.5 rounded-lg text-[11px] font-bold" :disabled="busyGroupId === group.id" @click="confirmDeleteGroupId = null">Cancel</UiButton>
          </template>
          <template v-else>
            <button v-if="canChange" type="button" class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer" title="Edit group" :aria-label="`Edit group ${decodeHtmlEntities(group.name)}`" @click="openEdit(group)">
              <Pencil class="w-3.5 h-3.5" />
            </button>
            <button v-if="canDelete" type="button" class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer" title="Delete group" :aria-label="`Delete group ${decodeHtmlEntities(group.name)}`" @click="confirmDeleteGroupId = group.id; editingGroupId = null">
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </template>
        </div>
      </li>
    </ul>
  </div>
</template>
