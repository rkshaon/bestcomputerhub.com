<!-- File: /components/admin/StepGroupQuickAdd.vue -->
<script setup lang="ts">
import { ref, computed, nextTick } from 'vue';
import { Plus, Loader2 } from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import type { BuilderStepGroup } from '@/types';

/**
 * "+ New group" under a step form's Group select: creates a group for the step's builder
 * without leaving the form. The parent adds the emitted group to its list and selects it.
 */
const props = defineProps<{
  builderId: number | null;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  created: [group: BuilderStepGroup];
}>();

const PERM_ADD = 'system_builder_api.add_builderstepgroup';

const builderService = useSystemBuilderService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, extractErrorMessage } = useToast();

const canAdd = computed(() => hasPermission(PERM_ADD));

const isAdding = ref(false);
const isSaving = ref(false);
const name = ref('');
const error = ref<string | null>(null);
const nameInputRef = ref<HTMLInputElement | null>(null);

const open = async () => {
  name.value = '';
  error.value = null;
  isAdding.value = true;
  await nextTick();
  nameInputRef.value?.focus();
};

const submit = async () => {
  const trimmed = name.value.trim();
  if (!trimmed) {
    error.value = 'Group name is required.';
    return;
  }
  if (!props.builderId || isSaving.value) return;
  isSaving.value = true;
  error.value = null;
  try {
    const group = await builderService.createBuilderStepGroup({ builder: props.builderId, name: trimmed });
    toastSuccess('Step group created.');
    isAdding.value = false;
    // The create response has no `is_active`; a new group is always active.
    emit('created', { ...group, is_active: group.is_active ?? true });
  } catch (err: unknown) {
    error.value = extractErrorMessage(err, 'Failed to create step group.');
  } finally {
    isSaving.value = false;
  }
};
</script>

<template>
  <div v-if="canAdd && builderId" class="mt-1.5">
    <button
      v-if="!isAdding"
      type="button"
      class="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer disabled:opacity-50 disabled:no-underline"
      :disabled="disabled"
      @click="open"
    >
      <Plus class="w-3 h-3" />
      New group
    </button>

    <!-- Not a nested <form>: the step form around it must not be submitted. -->
    <div v-else class="space-y-1">
      <div class="flex items-center gap-2">
        <input
          ref="nameInputRef"
          v-model="name"
          type="text"
          aria-label="New group name"
          placeholder="e.g. Core Components"
          class="flex-1 h-8 px-2.5 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20"
          :disabled="isSaving"
          @input="error = null"
          @keydown.enter.prevent="submit"
          @keydown.esc.stop.prevent="isAdding = false"
        />
        <button
          type="button"
          class="h-8 px-2.5 rounded-lg border border-input text-[11px] font-bold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer disabled:opacity-50"
          :disabled="isSaving"
          @click="isAdding = false"
        >
          Cancel
        </button>
        <button
          type="button"
          class="h-8 px-2.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          :disabled="isSaving || !name.trim()"
          @click="submit"
        >
          <Loader2 v-if="isSaving" class="w-3 h-3 animate-spin" />
          <span>Add</span>
        </button>
      </div>
      <p v-if="error" class="text-[11px] font-medium text-destructive">{{ error }}</p>
    </div>
  </div>
</template>
