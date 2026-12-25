<!-- File: /pages/admin/settings/company.vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { AlertCircle, Info, Loader2, Save, Upload, Trash2, ImageIcon } from 'lucide-vue-next';
import { useCompanySettingsService } from '@/composables/useCompanySettingsService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import {
  buildCompanySettingsPatch,
  validateCompanyLogoFile,
  COMPANY_LOGO_ACCEPT,
  COMPANY_SETTINGS_FIELDS
} from '@/utils/companySettings';
import type { CompanySettings, CompanySettingsFields } from '@/types';
import UiButton from '@/components/ui/Button.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';

definePageMeta({
  layout: false
});

useSeoMeta({ title: 'Company Settings', robots: 'noindex, nofollow' });

const PERM_MANAGE = 'meta_api.manage_company_settings';

const companyService = useCompanySettingsService();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const { hasPermission } = useAdminPermissions();

const canManage = computed(() => hasPermission(PERM_MANAGE));

const settings = ref<CompanySettings | null>(null);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);

const emptyFields = (): CompanySettingsFields => ({
  name: '',
  address: '',
  phone: '',
  email: '',
  website: '',
  tax_id_label: '',
  tax_id: '',
  invoice_footer_note: ''
});

const form = ref<CompanySettingsFields>(emptyFields());
const isSaving = ref(false);
const saveError = ref<string | null>(null);

const logoInput = ref<HTMLInputElement | null>(null);
const isLogoBusy = ref(false);
const logoError = ref<string | null>(null);

const storedFields = computed<CompanySettingsFields>(() => {
  const fields = emptyFields();
  if (settings.value) {
    for (const key of COMPANY_SETTINGS_FIELDS) fields[key] = settings.value[key] ?? '';
  }
  return fields;
});

const patch = computed(() => buildCompanySettingsPatch(storedFields.value, form.value));
const isDirty = computed(() => Object.keys(patch.value).length > 0);

const applySettings = (data: CompanySettings) => {
  settings.value = data;
  const fields = emptyFields();
  for (const key of COMPANY_SETTINGS_FIELDS) fields[key] = data[key] ?? '';
  form.value = fields;
};

const fetchSettings = async () => {
  if (!canManage.value) {
    errorMsg.value = `Access denied. The ${PERM_MANAGE} permission is required to manage company settings.`;
    return;
  }
  isLoading.value = true;
  errorMsg.value = null;
  try {
    applySettings(await companyService.getSettings());
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to load company settings.');
  } finally {
    isLoading.value = false;
  }
};

const handleSave = async () => {
  if (!isDirty.value || isSaving.value) return;
  isSaving.value = true;
  saveError.value = null;
  try {
    applySettings(await companyService.updateSettings(patch.value));
    toastSuccess('Company settings saved.');
  } catch (err: unknown) {
    saveError.value = extractErrorMessage(err, 'Failed to save company settings.');
  } finally {
    isSaving.value = false;
  }
};

const handleLogoSelected = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;

  logoError.value = validateCompanyLogoFile(file);
  if (logoError.value) return;

  isLogoBusy.value = true;
  try {
    const data = await companyService.uploadLogo(file);
    // Keep unsaved text edits: only the logo and effective values change.
    if (settings.value) {
      settings.value = { ...settings.value, logo_url: data.logo_url, effective: data.effective, updated_at: data.updated_at };
    }
    toastSuccess('Logo updated.');
  } catch (err: unknown) {
    logoError.value = extractErrorMessage(err, 'Failed to upload the logo.');
  } finally {
    isLogoBusy.value = false;
  }
};

const handleLogoRemove = async () => {
  isLogoBusy.value = true;
  logoError.value = null;
  try {
    const data = await companyService.removeLogo();
    if (settings.value) {
      settings.value = { ...settings.value, logo_url: data.logo_url, effective: data.effective, updated_at: data.updated_at };
    }
    toastSuccess('Logo removed.');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to remove the logo.');
  } finally {
    isLogoBusy.value = false;
  }
};

const inputClass =
  'w-full h-10 px-3.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all';
const labelClass = 'block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5';

onMounted(fetchSettings);
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">
          Company Settings
        </h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton :loading="isLoading" @click="fetchSettings" />
        <AdminHeaderButton
          v-if="canManage"
          variant="primary"
          :icon="Save"
          :loading="isSaving"
          :disabled="!isDirty || isSaving"
          @click="handleSave"
        >
          Save changes
        </AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="max-w-4xl space-y-4 animate-in fade-in duration-500">
      <div class="flex items-start gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl text-xs text-muted-foreground leading-relaxed">
        <Info class="w-4 h-4 shrink-0 mt-0.5 text-primary" />
        <p>
          These details are printed on every order invoice and summary, and the company name appears in the email
          footer. A field left empty falls back to the server configuration, shown as the placeholder.
        </p>
      </div>

      <div
        v-if="errorMsg"
        class="flex items-center gap-2 bg-destructive/10 text-destructive border border-destructive/20 px-3.5 py-2.5 rounded-xl text-sm font-medium"
        role="alert"
      >
        <AlertCircle class="w-4 h-4 shrink-0" /> {{ errorMsg }}
      </div>

      <div v-else-if="isLoading && !settings" class="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 class="w-5 h-5 animate-spin mr-2" /> Loading company settings...
      </div>

      <template v-else-if="settings">
        <!-- Logo -->
        <section class="bg-card border border-border rounded-xl p-4 space-y-3" aria-labelledby="company-logo-heading">
          <h2 id="company-logo-heading" class="text-lg font-display font-bold text-foreground">Logo</h2>
          <div class="flex items-center gap-4">
            <div class="w-28 h-20 rounded-xl border border-border bg-muted/40 flex items-center justify-center overflow-hidden shrink-0">
              <img
                v-if="settings.logo_url"
                :src="settings.logo_url"
                alt="Current company logo"
                class="max-w-full max-h-full object-contain"
              />
              <ImageIcon v-else class="w-7 h-7 text-muted-foreground/50" aria-hidden="true" />
            </div>
            <div class="space-y-2">
              <p class="text-xs text-muted-foreground">
                PNG or JPEG, up to 2 MB. A transparent PNG works best on the white invoice.
                <span v-if="!settings.logo_url && settings.effective.has_logo">
                  No logo is uploaded; the server's configured logo file is used.
                </span>
              </p>
              <div class="flex items-center gap-2">
                <input
                  ref="logoInput"
                  type="file"
                  :accept="COMPANY_LOGO_ACCEPT"
                  class="hidden"
                  aria-label="Upload company logo"
                  @change="handleLogoSelected"
                />
                <UiButton
                  variant="outline"
                  class="rounded-xl h-9 px-3.5 gap-1.5 text-xs font-bold"
                  :disabled="isLogoBusy"
                  @click="logoInput?.click()"
                >
                  <Loader2 v-if="isLogoBusy" class="w-3.5 h-3.5 animate-spin" />
                  <Upload v-else class="w-3.5 h-3.5" />
                  {{ settings.logo_url ? 'Replace logo' : 'Upload logo' }}
                </UiButton>
                <UiButton
                  v-if="settings.logo_url"
                  variant="outline"
                  class="rounded-xl h-9 px-3.5 gap-1.5 text-xs font-bold text-destructive"
                  :disabled="isLogoBusy"
                  @click="handleLogoRemove"
                >
                  <Trash2 class="w-3.5 h-3.5" /> Remove
                </UiButton>
              </div>
              <p v-if="logoError" class="text-xs font-medium text-destructive" role="alert">{{ logoError }}</p>
            </div>
          </div>
        </section>

        <!-- Details -->
        <form class="bg-card border border-border rounded-xl p-4 space-y-4" @submit.prevent="handleSave">
          <h2 class="text-lg font-display font-bold text-foreground">Company details</h2>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="company-name" :class="labelClass">Company name</label>
              <input id="company-name" v-model="form.name" type="text" maxlength="150" :placeholder="settings.effective.name" :class="inputClass" :disabled="isSaving" />
            </div>
            <div>
              <label for="company-website" :class="labelClass">Website</label>
              <input id="company-website" v-model="form.website" type="url" placeholder="https://example.com" :class="inputClass" :disabled="isSaving" />
            </div>
            <div>
              <label for="company-phone" :class="labelClass">Phone</label>
              <input id="company-phone" v-model="form.phone" type="text" maxlength="50" :placeholder="settings.effective.phone" :class="inputClass" :disabled="isSaving" />
            </div>
            <div>
              <label for="company-email" :class="labelClass">Email</label>
              <input id="company-email" v-model="form.email" type="email" :placeholder="settings.effective.email" :class="inputClass" :disabled="isSaving" />
            </div>
            <div>
              <label for="company-tax-label" :class="labelClass">Tax ID label</label>
              <input id="company-tax-label" v-model="form.tax_id_label" type="text" maxlength="30" :placeholder="settings.effective.tax_id_label" :class="inputClass" :disabled="isSaving" />
            </div>
            <div>
              <label for="company-tax-id" :class="labelClass">Tax ID</label>
              <input id="company-tax-id" v-model="form.tax_id" type="text" maxlength="100" :placeholder="settings.effective.tax_id" :class="inputClass" :disabled="isSaving" />
            </div>
          </div>

          <div>
            <label for="company-address" :class="labelClass">Address</label>
            <textarea
              id="company-address"
              v-model="form.address"
              rows="3"
              :placeholder="settings.effective.address"
              class="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all"
              :disabled="isSaving"
            />
          </div>

          <div>
            <label for="company-footer-note" :class="labelClass">Invoice footer note</label>
            <input id="company-footer-note" v-model="form.invoice_footer_note" type="text" maxlength="255" :placeholder="settings.effective.invoice_footer_note" :class="inputClass" :disabled="isSaving" />
          </div>

          <p v-if="saveError" class="text-sm font-medium text-destructive" role="alert">{{ saveError }}</p>

          <div class="flex justify-end">
            <UiButton type="submit" class="rounded-xl h-9 px-4 gap-1.5 text-xs font-bold" :disabled="!isDirty || isSaving">
              <Loader2 v-if="isSaving" class="w-3.5 h-3.5 animate-spin" />
              <Save v-else class="w-3.5 h-3.5" />
              Save changes
            </UiButton>
          </div>
        </form>
      </template>
    </div>
  </NuxtLayout>
</template>
