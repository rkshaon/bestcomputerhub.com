<!-- File: /features/admin/content-security/components/DetectionRulesSubTabBar.vue -->
<script lang="ts">
export type DetectionRulesSubTab = 'keywords' | 'domains' | 'hidden_content' | 'obfuscation' | 'html' | 'attributes' | 'redirects';
export type DetectionRuleCreateType = 'keyword' | 'domain' | 'hidden_content' | 'obfuscation' | 'redirect' | 'attribute' | 'html';
</script>

<script setup lang="ts">
import { Plus } from 'lucide-vue-next';
import { cn } from '@/utils';
import UiButton from '@/components/ui/Button.vue';

const rulesSubTab = defineModel<DetectionRulesSubTab>({ required: true });

defineProps<{
  tabs: { id: string; label: string; count: number }[];
  canAdd: boolean;
}>();

const emit = defineEmits<{
  (e: 'add', type: DetectionRuleCreateType): void;
}>();
</script>

<template>
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-3">
    <div class="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1 sm:pb-0">
      <button 
        v-for="sub in tabs"
        :key="sub.id"
        @click="rulesSubTab = sub.id as DetectionRulesSubTab"
        :class="cn(
          'px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5',
          rulesSubTab === sub.id 
            ? 'bg-primary text-primary-foreground shadow-sm' 
            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
        )"
      >
        <span>{{ sub.label }}</span>
        <span 
          :class="cn(
            'px-1.5 py-0.2 rounded-full text-[10px] font-bold',
            rulesSubTab === sub.id ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-muted-foreground'
          )"
        >
          {{ sub.count }}
        </span>
      </button>
    </div>

    <UiButton 
      v-if="canAdd"
      @click="emit('add', 
        rulesSubTab === 'keywords' ? 'keyword' :
        rulesSubTab === 'domains' ? 'domain' :
        rulesSubTab === 'hidden_content' ? 'hidden_content' :
        rulesSubTab === 'obfuscation' ? 'obfuscation' :
        rulesSubTab === 'html' ? 'html' :
        rulesSubTab === 'attributes' ? 'attribute' : 'redirect'
      )"
      size="sm"
      class="h-9 px-4 gap-1.5 font-bold text-xs shrink-0"
    >
      <Plus class="w-3.5 h-3.5" />
      <span>Add {{ 
        rulesSubTab === 'keywords' ? 'Keyword' :
        rulesSubTab === 'domains' ? 'Domain' :
        rulesSubTab === 'hidden_content' ? 'Hidden Content Rule' :
        rulesSubTab === 'obfuscation' ? 'Obfuscation Rule' :
        rulesSubTab === 'html' ? 'HTML Tag' :
        rulesSubTab === 'attributes' ? 'Attribute' : 'Redirect Rule'
      }}</span>
    </UiButton>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  height: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.2);
  border-radius: 10px;
}
.custom-scrollbar:hover::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.4);
}
</style>