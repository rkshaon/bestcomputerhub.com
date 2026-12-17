<!-- File: /components/admin/email/AdminEmailImportModal.vue -->
<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { Loader2, AlertTriangle, CheckCircle2 } from 'lucide-vue-next';
import { useEmailService } from '@/composables/useEmailService';
import { useToast } from '@/composables/useToast';
import type { EmailContactList, EmailImportReport } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

/**
 * Import email addresses into a new list (no `list`), or add them to an existing one.
 * Twin of `AdminSmsImportModal` without the leading-zero UI (no such concept for email).
 * Two steps: check the addresses (saves nothing), then confirm. Importing needs the
 * "agreed to receive promotional email" confirmation, which the backend records.
 */
const props = defineProps<{ isOpen: boolean; list?: EmailContactList | null }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'saved', listId: number): void }>();

const emailService = useEmailService();
const { toastSuccess, handleApiError } = useToast();

const name = ref('');
const source = ref('');
const text = ref('');
const file = ref<File | null>(null);
const consent = ref(false);
const report = ref<EmailImportReport | null>(null);
const errors = ref<Record<string, string>>({});
const isChecking = ref(false);
const isSaving = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const isAppend = computed(() => !!props.list);
const hasInput = computed(() => !!file.value || !!text.value.trim());

watch(
  () => props.isOpen,
  (open) => {
    if (!open) return;
    name.value = '';
    source.value = '';
    text.value = '';
    file.value = null;
    consent.value = false;
    report.value = null;
    errors.value = {};
    if (fileInput.value) fileInput.value.value = '';
  },
  { immediate: true }
);

// Any change to the addresses makes the last check stale.
watch([text, file], () => {
  report.value = null;
});

const onFile = (event: Event) => {
  const chosen = (event.target as HTMLInputElement).files?.[0] ?? null;
  file.value = chosen;
  if (chosen) text.value = '';
};
const clearFile = () => {
  file.value = null;
  if (fileInput.value) fileInput.value.value = '';
};
watch(text, (value) => {
  if (value.trim() && file.value) clearFile();
});

const firstError = (value: unknown): string => (Array.isArray(value) ? String(value[0]) : String(value ?? ''));
const applyErrors = (err: unknown, fallback: string) => {
  const data = (err as { data?: Record<string, unknown> })?.data;
  const fields = ['name', 'source', 'file', 'text', 'consent_confirmed', 'non_field_errors', 'detail'] as const;
  if (data && typeof data === 'object' && fields.some((f) => data[f])) {
    for (const f of fields) if (data[f]) errors.value[f === 'non_field_errors' || f === 'detail' ? 'file' : f] = firstError(data[f]);
  } else {
    handleApiError(err, fallback);
  }
};

const check = async () => {
  if (isChecking.value) return;
  errors.value = {};
  if (!hasInput.value) {
    errors.value.file = 'Choose a CSV file or paste some email addresses.';
    return;
  }
  isChecking.value = true;
  try {
    report.value = await emailService.previewEmailImport({ file: file.value, text: text.value }, props.list?.id);
  } catch (err: unknown) {
    applyErrors(err, 'Failed to check the addresses.');
  } finally {
    isChecking.value = false;
  }
};

const canImport = computed(() => !!report.value && report.value.to_add > 0 && consent.value && (isAppend.value || !!name.value.trim()));

const save = async () => {
  if (isSaving.value) return;
  errors.value = {};
  if (!isAppend.value && !name.value.trim()) errors.value.name = 'Enter a name for the list.';
  if (!consent.value) errors.value.consent_confirmed = 'Confirm that these people agreed to receive promotional email.';
  if (Object.keys(errors.value).length || !report.value) return;
  isSaving.value = true;
  try {
    if (props.list) {
      const done = await emailService.appendEmailContacts(props.list.id, { file: file.value, text: text.value }, true);
      toastSuccess(`${done.to_add} addresses added.`);
      emit('saved', props.list.id);
    } else {
      const made = await emailService.createEmailContactList({
        name: name.value.trim(),
        source: source.value.trim(),
        file: file.value,
        text: text.value,
        consent_confirmed: true
      });
      toastSuccess(`List created with ${made.contact_count} addresses.`);
      emit('saved', made.id);
    }
  } catch (err: unknown) {
    applyErrors(err, 'Failed to import the addresses.');
  } finally {
    isSaving.value = false;
  }
};

const sample = 'email,name\nrina@example.com,Rina Akter\nsam@example.com,Sam Roy\n';
const downloadSample = () => {
  const url = URL.createObjectURL(new Blob([sample], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'email-contacts-sample.csv';
  link.click();
  URL.revokeObjectURL(url);
};
</script>

<template>
  <UiAdminModal :is-open="isOpen" max-width="max-w-2xl" :show-close-button="false" @close="emit('close')">
    <form class="w-full flex flex-col max-h-[85vh]" novalidate @submit.prevent="save">
      <div class="p-6 border-b border-border">
        <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Email list</span>
        <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
          {{ isAppend ? `Add addresses to "${list?.name}"` : 'Import a list' }}
        </h2>
        <p class="text-xs text-muted-foreground mt-1">Check the addresses first. Nothing is saved until you import.</p>
      </div>

      <div class="p-6 space-y-5 overflow-y-auto">
        <template v-if="!isAppend">
          <div class="space-y-1.5">
            <label for="imp-name" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">List name</label>
            <input
              id="imp-name"
              v-model="name"
              type="text"
              maxlength="120"
              placeholder="Eid event visitors"
              class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            <p v-if="errors.name" class="text-xs font-semibold text-destructive" role="alert">{{ errors.name }}</p>
          </div>
          <div class="space-y-1.5">
            <label for="imp-source" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Where the addresses came from (optional)</label>
            <input
              id="imp-source"
              v-model="source"
              type="text"
              maxlength="200"
              placeholder="Event sign-up sheet, 12 Dec"
              class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            <p v-if="errors.source" class="text-xs font-semibold text-destructive" role="alert">{{ errors.source }}</p>
          </div>
        </template>

        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label for="imp-file" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">CSV file</label>
            <button type="button" class="text-[11px] font-semibold text-primary hover:underline" @click="downloadSample">Download a sample</button>
          </div>
          <input
            id="imp-file"
            ref="fileInput"
            type="file"
            accept=".csv,.txt,.xlsx,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            class="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-xs file:font-bold file:text-primary"
            @change="onFile"
          />
          <p class="text-[11px] text-muted-foreground">One address per line, or <code class="font-mono">email,name</code>. A header row is optional. Excel (.xlsx, first sheet) or UTF-8 CSV, up to 5 MB.</p>
        </div>

        <div class="space-y-1.5">
          <label for="imp-text" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Or paste addresses</label>
          <textarea
            id="imp-text"
            v-model="text"
            rows="5"
            placeholder="rina@example.com, Rina Akter&#10;sam@example.com, Sam Roy"
            class="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm font-mono outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
          />
          <p v-if="errors.file || errors.text" class="text-xs font-semibold text-destructive" role="alert">{{ errors.file || errors.text }}</p>
        </div>

        <div class="flex items-center gap-2">
          <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs" :disabled="isChecking || !hasInput" @click="check">
            <Loader2 v-if="isChecking" class="w-3.5 h-3.5 animate-spin" />
            <span>Check addresses</span>
          </UiButton>
        </div>

        <section v-if="report" class="rounded-xl border border-border bg-muted/30 p-4 space-y-2" aria-live="polite">
          <p class="text-sm text-foreground flex items-center gap-1.5">
            <CheckCircle2 v-if="report.to_add > 0" class="w-4 h-4 text-success" />
            <AlertTriangle v-else class="w-4 h-4 text-warning" />
            <span><strong>{{ report.to_add }}</strong> {{ report.to_add === 1 ? 'address' : 'addresses' }} will be {{ isAppend ? 'added' : 'imported' }} (from {{ report.total_rows }} {{ report.total_rows === 1 ? 'row' : 'rows' }}).</span>
          </p>
          <ul class="text-xs text-muted-foreground space-y-0.5">
            <li v-if="report.duplicates_in_file">{{ report.duplicates_in_file }} repeated in the file (kept once)</li>
            <li v-if="report.already_in_list">{{ report.already_in_list }} already in this list</li>
            <li v-if="report.do_not_message">{{ report.do_not_message }} on the do-not-message list (left out)</li>
            <li v-if="report.already_customers">{{ report.already_customers }} are also customers (the customer record is used when sending)</li>
            <li v-if="report.invalid" class="text-warning">{{ report.invalid }} not valid (left out)</li>
          </ul>
          <ul v-if="report.invalid_rows.length" class="text-xs space-y-0.5 max-h-32 overflow-y-auto">
            <li v-for="row in report.invalid_rows" :key="row.row" class="flex items-start gap-1.5 text-warning">
              <AlertTriangle class="w-3.5 h-3.5 shrink-0 mt-px" />
              <span>Row {{ row.row }}: <span class="font-mono">{{ row.value || '(empty)' }}</span> — {{ row.reason }}</span>
            </li>
          </ul>
          <p v-if="report.invalid > report.invalid_rows.length" class="text-[11px] text-muted-foreground">Showing the first {{ report.invalid_rows.length }} problems.</p>
          <ul v-if="report.samples.length" class="text-xs text-foreground space-y-0.5 pt-1">
            <li v-for="item in report.samples" :key="item.email"><span class="font-mono">{{ item.email }}</span> <span class="text-muted-foreground">{{ item.name || 'no name' }}</span></li>
          </ul>
          <p v-if="!report.to_add" class="text-xs font-semibold text-destructive">There are no valid new addresses to import.</p>
        </section>

        <div class="space-y-1">
          <label class="flex items-start gap-2 text-sm text-foreground">
            <input v-model="consent" type="checkbox" class="mt-0.5 accent-primary" />
            <span>These people agreed to receive promotional email from us.</span>
          </label>
          <p class="text-[11px] text-muted-foreground">Required. Who imported the list and when is recorded. Make sure this is true for your region's rules.</p>
          <p v-if="errors.consent_confirmed" class="text-xs font-semibold text-destructive" role="alert">{{ errors.consent_confirmed }}</p>
        </div>
      </div>

      <div class="p-6 pt-4 border-t border-border flex items-center justify-end gap-2">
        <UiButton type="button" variant="outline" class="rounded-xl h-10 px-4 font-bold text-xs" @click="emit('close')">Cancel</UiButton>
        <UiButton type="submit" variant="primary" class="rounded-xl h-10 px-5 gap-1.5 font-bold text-xs" :disabled="isSaving || !canImport">
          <Loader2 v-if="isSaving" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ isAppend ? 'Add addresses' : 'Import list' }}</span>
        </UiButton>
      </div>
    </form>
  </UiAdminModal>
</template>
