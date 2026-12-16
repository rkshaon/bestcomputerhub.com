// File: /features/admin/cms/pages/composables/useCmsPageComposition.ts
import { ref, watch } from 'vue';
import type { Ref } from 'vue';
import { useCmsService } from '@/composables/useCmsService';
import { toastSuccess, toastError, extractErrorMessage } from '@/composables/useToast';
import { buildSectionContentBlock, getRichTextBlockValue } from '@/utils/cms';
import type { CmsPage, CmsPageDetail, PageSectionItem, SectionTypeKey } from '@/types/cms';
import { getDefaultValueForType, getSectionBlockValue, getSectionType } from '../helpers';
import type { SectionFormState } from '../types';

export function useCmsPageComposition(selectedPage: Ref<CmsPageDetail | null | undefined>) {
  const cmsService = useCmsService();

  const activeCompositionPage = ref<CmsPageDetail | null>(null);
  const compositionSections = ref<PageSectionItem[]>([]);
  const isCompositionOpen = ref(false);
  const compositionError = ref<string | null>(null);
  const isSectionSubmitting = ref(false);
  const sectionFormModalOpen = ref(false);
  const editingSectionId = ref<number | string | null>(null);

  const sectionForm = ref<SectionFormState>({
    section_type: 'hero_banner' as SectionTypeKey,
    title: '',
    is_active: true,
    value: {
      title: 'Upgrade Your Tech Experience',
      subtitle: 'Discover the latest technology.',
      button_text: 'Explore Products',
      button_url: '/products/',
      image: '',
      mobile_image: '',
      text_alignment: 'left'
    } as Record<string, any>
  });

  const richTextContent = ref('');
  const richTextAlignment = ref('left');

  watch(selectedPage, (page) => {
    if (page) {
      activeCompositionPage.value = page as CmsPageDetail;
      compositionSections.value = (page.sections || []).map((sec: PageSectionItem) => ({
        ...sec,
        section_type: getSectionType(sec),
        title: sec.title || sec.name || `Section #${sec.id}`,
        display_order: sec.display_order ?? sec.sort_order ?? 0
      }));
    }
  }, { immediate: true });

  const openComposition = async (page: CmsPage) => {
    compositionError.value = null;
    try {
      const detail = await cmsService.getPageDetail(page.id);
      activeCompositionPage.value = detail;
      compositionSections.value = (detail.sections || []).map((sec: PageSectionItem) => ({
        ...sec,
        section_type: getSectionType(sec),
        title: sec.title || sec.name || `Section #${sec.id}`,
        display_order: sec.display_order ?? sec.sort_order ?? 0
      }));
      isCompositionOpen.value = true;
    } catch (err: any) {
      toastError(extractErrorMessage(err, 'Failed to load page composition sections.'));
    }
  };

  const handleEditSectionTypeChange = (newType: SectionTypeKey) => {
    sectionForm.value.value = getDefaultValueForType(newType);
  };

  const openAddSectionModal = () => {
    editingSectionId.value = null;
    sectionForm.value = {
      section_type: 'hero_banner',
      title: '',
      is_active: true,
      value: getDefaultValueForType('hero_banner')
    };
    richTextContent.value = '<p>Enter rich text content here...</p>';
    richTextAlignment.value = 'left';
    sectionFormModalOpen.value = true;
  };

  const openEditSectionModal = (sec: PageSectionItem) => {
    editingSectionId.value = sec.id;
    const sectionType = getSectionType(sec);
    const sectionVal = getSectionBlockValue(sec);

    sectionForm.value = {
      section_type: sectionType,
      title: sec.title || sec.name || '',
      is_active: !sec.archived_at,
      value: sectionType === 'rich_text'
        ? getRichTextBlockValue(sectionVal)
        : JSON.parse(JSON.stringify(sectionVal || {}))
    };
    if (sectionType === 'rich_text') {
      const richValue = getRichTextBlockValue(sectionVal);
      richTextContent.value = richValue.body || '<p>Enter rich text content here...</p>';
      richTextAlignment.value = richValue.alignment;
    } else {
      richTextContent.value = '<p>Enter rich text content here...</p>';
      richTextAlignment.value = 'left';
    }
    sectionFormModalOpen.value = true;
  };

  const handleSaveSection = async () => {
    const page = activeCompositionPage.value || selectedPage.value;
    if (!page) return;

    const contentObj = sectionForm.value.section_type === 'rich_text'
      ? { body: richTextContent.value, alignment: richTextAlignment.value }
      : sectionForm.value.value;

    isSectionSubmitting.value = true;
    compositionError.value = null;

    try {
      if (editingSectionId.value) {
        const updated = await cmsService.updatePageSection(page.id, editingSectionId.value, {
          name: sectionForm.value.title,
          content: buildSectionContentBlock(sectionForm.value.section_type, contentObj),
          archived: !sectionForm.value.is_active,
          base_revision_id: (page as CmsPageDetail).latest_revision_id
        });
        const idx = compositionSections.value.findIndex(s => String(s.id) === String(updated?.id));
        if (idx !== -1 && updated) compositionSections.value[idx] = updated as PageSectionItem;
        toastSuccess('Section successfully updated.');
      } else {
        const created = await cmsService.addPageSection(page.id, {
          name: sectionForm.value.title,
          content: buildSectionContentBlock(sectionForm.value.section_type, contentObj),
          archived: !sectionForm.value.is_active,
          base_revision_id: (page as CmsPageDetail).latest_revision_id
        });
        if (created) compositionSections.value.push(created as PageSectionItem);
        toastSuccess('Section successfully added.');
      }
      sectionFormModalOpen.value = false;
      const fresh = await cmsService.getPageDetail(page.id);
      activeCompositionPage.value = fresh;
      compositionSections.value = fresh.sections || [];
    } catch (err: any) {
      const status = err.response?.status || err.status;
      if (status === 409 || (err.message && err.message.includes('409'))) {
        compositionError.value = 'Revision conflict detected (409): Another user has modified this page. Please refresh to load the latest revision before saving.';
        toastError('Revision conflict (409) detected.');
      } else {
        const msg = extractErrorMessage(err, 'Failed to save section.');
        compositionError.value = msg;
        toastError(msg);
      }
    } finally {
      isSectionSubmitting.value = false;
    }
  };

  const handleDeleteSection = async (sec: PageSectionItem) => {
    const page = activeCompositionPage.value || selectedPage.value;
    if (!page) return;
    if (!confirm(`Are you sure you want to remove section "${sec.title || sec.section_type}"?`)) return;

    try {
      await cmsService.deletePageSection(page.id, sec.id);
      compositionSections.value = compositionSections.value.filter(s => String(s.id) !== String(sec.id));
      toastSuccess('Section removed successfully.');
    } catch (err: any) {
      toastError(extractErrorMessage(err, 'Failed to remove section.'));
    }
  };

  const handleDuplicateSection = async (sec: PageSectionItem) => {
    const page = activeCompositionPage.value || selectedPage.value;
    if (!page) return;

    try {
      const duplicated = await cmsService.duplicatePageSection(page.id, sec.id);
      if (duplicated) compositionSections.value.push(duplicated as PageSectionItem);
      toastSuccess('Section duplicated successfully.');
    } catch (err: any) {
      toastError(extractErrorMessage(err, 'Failed to duplicate section.'));
    }
  };

  const handleMoveSection = async (index: number, direction: 'up' | 'down') => {
    const page = activeCompositionPage.value || selectedPage.value;
    if (!page) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= compositionSections.value.length) return;

    const temp = compositionSections.value[index]!;
    compositionSections.value[index] = compositionSections.value[targetIndex]!;
    compositionSections.value[targetIndex] = temp!;

    const sectionIds = compositionSections.value.map((s, idx) => {
      s.display_order = idx + 1;
      return s.id;
    });

    try {
      await cmsService.reorderPageSections(page.id, { order: sectionIds, base_revision_id: (page as CmsPageDetail).latest_revision_id });
      toastSuccess('Sections reordered successfully.');
    } catch (err: any) {
      toastError(extractErrorMessage(err, 'Failed to reorder sections.'));
    }
  };

  return {
    activeCompositionPage,
    compositionSections,
    isCompositionOpen,
    compositionError,
    isSectionSubmitting,
    sectionFormModalOpen,
    editingSectionId,
    sectionForm,
    richTextContent,
    richTextAlignment,
    openComposition,
    handleEditSectionTypeChange,
    openAddSectionModal,
    openEditSectionModal,
    handleSaveSection,
    handleDeleteSection,
    handleDuplicateSection,
    handleMoveSection
  };
}
