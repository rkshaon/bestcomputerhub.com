<!-- File: /features/admin/cms/pages/components/CmsSectionConfigFields.vue -->
<script setup lang="ts">
import UiButton from '@/components/ui/Button.vue';
import UiRichTextEditor from '@/components/ui/UiRichTextEditor.vue';
import type { SectionTypeKey } from '@/types/cms';

defineProps<{
  sectionType: SectionTypeKey;
  value: Record<string, any>;
}>();

const richTextContent = defineModel<string>('richTextContent', { default: '' });
const richTextAlignment = defineModel<string>('richTextAlignment', { default: 'left' });
</script>

<template>
  <!-- hero_banner -->
  <template v-if="sectionType === 'hero_banner'">
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-foreground">Title *</label>
      <input v-model="value.title" type="text" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
    </div>
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-foreground">Subtitle</label>
      <input v-model="value.subtitle" type="text" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">Button Text</label>
        <input v-model="value.button_text" type="text" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
      </div>
      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">Button URL</label>
        <input v-model="value.button_url" type="text" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
      </div>
    </div>
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-foreground">Image URL</label>
      <input v-model="value.image" type="text" placeholder="/media/banner.jpg" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
    </div>
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-foreground">Text Alignment</label>
      <select v-model="value.text_alignment" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground">
        <option value="left">Left</option>
        <option value="center">Center</option>
        <option value="right">Right</option>
      </select>
    </div>
  </template>

  <!-- rich_text -->
  <template v-else-if="sectionType === 'rich_text'">
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-foreground">Rich Text Content *</label>
      <UiRichTextEditor v-model="richTextContent" min-height="min-h-[220px]" placeholder="Enter rich text content..." />
    </div>
    <div class="space-y-1.5 pt-2">
      <label class="text-xs font-bold text-foreground">Alignment</label>
      <select v-model="richTextAlignment" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20">
        <option value="left">Left</option>
        <option value="center">Center</option>
        <option value="right">Right</option>
      </select>
    </div>
  </template>

  <!-- product_collection -->
  <template v-else-if="sectionType === 'product_collection'">
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-foreground">Collection Title</label>
      <input v-model="value.title" type="text" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">Mode</label>
        <select v-model="value.mode" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground">
          <option value="ALL">All Products</option>
          <option value="FEATURED">Featured</option>
          <option value="CATEGORY">Category</option>
        </select>
      </div>
      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">Limit</label>
        <input v-model.number="value.limit" type="number" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
      </div>
    </div>
  </template>

  <!-- brand_collection -->
  <template v-else-if="sectionType === 'brand_collection'">
    <div class="grid grid-cols-2 gap-3">
      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">Mode</label>
        <select v-model="value.mode" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground">
          <option value="ALL">All Brands</option>
          <option value="FEATURED">Featured</option>
        </select>
      </div>
      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">Limit</label>
        <input v-model.number="value.limit" type="number" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
      </div>
    </div>
  </template>

  <!-- faq -->
  <template v-else-if="sectionType === 'faq'">
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <label class="text-xs font-bold text-foreground">FAQ Items</label>
        <UiButton type="button" size="sm" variant="outline" class="h-7 text-xs" @click="(value.items = value.items || []).push({ question: '', answer: '' })">Add Item</UiButton>
      </div>
      <div v-for="(item, i) in (value.items || [])" :key="i" class="p-3 bg-muted/40 rounded-xl space-y-2 relative">
        <input v-model="item.question" type="text" placeholder="Question..." class="w-full h-9 px-3 rounded-lg border border-input bg-background text-xs" />
        <textarea v-model="item.answer" rows="2" placeholder="Answer..." class="w-full p-2.5 rounded-lg border border-input bg-background text-xs"></textarea>
        <UiButton type="button" variant="ghost" size="sm" class="h-7 text-xs text-destructive hover:bg-destructive/10" @click="value.items.splice(i, 1)">Remove</UiButton>
      </div>
    </div>
  </template>

  <!-- image_gallery -->
  <template v-else-if="sectionType === 'image_gallery'">
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-foreground">Columns</label>
      <input v-model.number="value.columns" type="number" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
    </div>
    <div class="space-y-3 pt-2">
      <div class="flex items-center justify-between">
        <label class="text-xs font-bold text-foreground">Gallery Images</label>
        <UiButton type="button" size="sm" variant="outline" class="h-7 text-xs" @click="(value.images = value.images || []).push({ image: '', caption: '' })">Add Image</UiButton>
      </div>
      <div v-for="(img, i) in (value.images || [])" :key="i" class="p-3 bg-muted/40 rounded-xl space-y-2">
        <input v-model="img.image" type="text" placeholder="Image URL..." class="w-full h-9 px-3 rounded-lg border border-input bg-background text-xs" />
        <input v-model="img.caption" type="text" placeholder="Caption..." class="w-full h-9 px-3 rounded-lg border border-input bg-background text-xs" />
        <UiButton type="button" variant="ghost" size="sm" class="h-7 text-xs text-destructive hover:bg-destructive/10" @click="value.images.splice(i, 1)">Remove</UiButton>
      </div>
    </div>
  </template>

  <!-- cta -->
  <template v-else-if="sectionType === 'cta'">
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-foreground">Headline *</label>
      <input v-model="value.headline" type="text" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
    </div>
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-foreground">Description</label>
      <input v-model="value.description" type="text" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">Button Text *</label>
        <input v-model="value.button_text" type="text" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
      </div>
      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">Button URL *</label>
        <input v-model="value.button_url" type="text" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
      </div>
    </div>
  </template>

  <!-- features -->
  <template v-else-if="sectionType === 'features'">
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-foreground">Heading</label>
      <input v-model="value.heading" type="text" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground" />
    </div>
    <div class="space-y-3 pt-2">
      <div class="flex items-center justify-between">
        <label class="text-xs font-bold text-foreground">Items *</label>
        <UiButton type="button" size="sm" variant="outline" class="h-7 text-xs" @click="(value.items = value.items || []).push({ icon: '', title: '', description: '', badge: '', url: '' })">Add Item</UiButton>
      </div>
      <div v-for="(item, i) in (value.items || [])" :key="i" class="p-3 bg-muted/40 rounded-xl space-y-2 relative">
        <div class="grid grid-cols-2 gap-2">
          <input v-model="item.icon" type="text" placeholder="Icon key (e.g. wrench)" class="w-full h-9 px-3 rounded-lg border border-input bg-background text-xs" />
          <input v-model="item.badge" type="text" placeholder="Badge (optional, e.g. New)" class="w-full h-9 px-3 rounded-lg border border-input bg-background text-xs" />
        </div>
        <input v-model="item.title" type="text" placeholder="Title..." class="w-full h-9 px-3 rounded-lg border border-input bg-background text-xs" />
        <textarea v-model="item.description" rows="2" placeholder="Description..." class="w-full p-2.5 rounded-lg border border-input bg-background text-xs"></textarea>
        <input v-model="item.url" type="text" placeholder="Link URL (optional)" class="w-full h-9 px-3 rounded-lg border border-input bg-background text-xs" />
        <UiButton type="button" variant="ghost" size="sm" class="h-7 text-xs text-destructive hover:bg-destructive/10" @click="value.items.splice(i, 1)">Remove</UiButton>
      </div>
    </div>
  </template>

  <!-- announcement_marquee -->
  <template v-else-if="sectionType === 'announcement_marquee'">
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <label class="text-xs font-bold text-foreground">Messages *</label>
        <UiButton type="button" size="sm" variant="outline" class="h-7 text-xs" @click="(value.messages = value.messages || []).push('')">Add Message</UiButton>
      </div>
      <div v-for="(_, i) in (value.messages || [])" :key="i" class="flex items-center gap-2">
        <input v-model="value.messages[i]" type="text" placeholder="Announcement text..." class="w-full h-9 px-3 rounded-lg border border-input bg-background text-xs" />
        <UiButton type="button" variant="ghost" size="sm" class="h-7 text-xs text-destructive hover:bg-destructive/10 shrink-0" @click="value.messages.splice(i, 1)">Remove</UiButton>
      </div>
    </div>
  </template>
</template>
