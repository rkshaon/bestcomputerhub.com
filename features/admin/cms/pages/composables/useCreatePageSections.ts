// File: /features/admin/cms/pages/composables/useCreatePageSections.ts
import { ref } from 'vue';
import type { SectionTypeKey } from '@/types/cms';
import { getDefaultValueForType } from '../helpers';
import type { CreateSectionDraft, VisualCreateSection } from '../types';

export function useCreatePageSections() {
  const createSections = ref<VisualCreateSection[]>([]);
  const isCreateSectionModalOpen = ref(false);
  const editingCreateSectionIndex = ref<number | null>(null);

  const currentCreateSection = ref<CreateSectionDraft>({
    name: 'Hero Banner Section',
    section_type: 'hero_banner' as SectionTypeKey,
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

  const handleSectionTypeChange = (newType: SectionTypeKey) => {
    currentCreateSection.value.value = getDefaultValueForType(newType);
  };

  const openAddCreateSectionModal = () => {
    editingCreateSectionIndex.value = null;
    currentCreateSection.value = {
      name: 'Section ' + (createSections.value.length + 1),
      section_type: 'hero_banner',
      value: getDefaultValueForType('hero_banner')
    };
    isCreateSectionModalOpen.value = true;
  };

  const openEditCreateSectionModal = (index: number) => {
    editingCreateSectionIndex.value = index;
    const sec = createSections.value[index]!;
    currentCreateSection.value = {
      name: sec.name,
      section_type: sec.section_type,
      value: JSON.parse(JSON.stringify(sec.value))
    };
    isCreateSectionModalOpen.value = true;
  };

  const saveCreateSection = () => {
    if (!currentCreateSection.value.name.trim()) {
      currentCreateSection.value.name = 'Section';
    }
    const payloadItem: VisualCreateSection = {
      id: Math.random().toString(36).substring(2, 9),
      name: currentCreateSection.value.name,
      section_type: currentCreateSection.value.section_type,
      value: currentCreateSection.value.value
    };

    if (editingCreateSectionIndex.value !== null) {
      createSections.value[editingCreateSectionIndex.value] = payloadItem;
    } else {
      createSections.value.push(payloadItem);
    }
    isCreateSectionModalOpen.value = false;
  };

  const removeCreateSection = (index: number) => {
    createSections.value.splice(index, 1);
  };

  const duplicateCreateSection = (index: number) => {
    const sec = createSections.value[index]!;
    createSections.value.splice(index + 1, 0, {
      id: Math.random().toString(36).substring(2, 9),
      name: sec.name + ' (Copy)',
      section_type: sec.section_type,
      value: JSON.parse(JSON.stringify(sec.value))
    });
  };

  const moveCreateSection = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= createSections.value.length) return;
    const temp = createSections.value[index]!;
    createSections.value[index] = createSections.value[targetIndex]!;
    createSections.value[targetIndex] = temp!;
  };

  return {
    createSections,
    isCreateSectionModalOpen,
    editingCreateSectionIndex,
    currentCreateSection,
    handleSectionTypeChange,
    openAddCreateSectionModal,
    openEditCreateSectionModal,
    saveCreateSection,
    removeCreateSection,
    duplicateCreateSection,
    moveCreateSection
  };
}
