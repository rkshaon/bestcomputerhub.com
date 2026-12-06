<!-- File: /components/commerce/builder/SystemBuilderBuildSheet.vue -->
<!-- Printable summary of a Smart Builder configuration, rendered off-screen and saved as PDF/JPG/PNG.
     Always light (theme-light) and a fixed A4-proportioned width, so every file looks the same. -->
<script setup lang="ts">
import { Package } from 'lucide-vue-next';
import { formatCurrency, formatDateTime } from '@/utils';

export interface BuildSheetItem {
  key: string | number;
  stepName: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  /** Product photo as a data: URL, or null to show a placeholder. */
  photo: string | null;
}

defineProps<{
  builderName: string;
  /** ISO timestamp of when the build was saved. */
  savedAt: string;
  items: BuildSheetItem[];
  subtotal: number;
  pageUrl: string;
  /** Store logo as a data: URL, or null to show the store name as text. */
  logo: string | null;
}>();
</script>

<template>
  <div class="theme-light w-[794px] bg-card text-card-foreground p-10 flex flex-col gap-6 font-sans">
    <header class="flex items-start justify-between gap-6 pb-5 border-b border-border">
      <div class="flex flex-col gap-2">
        <img v-if="logo" :src="logo" alt="Best Computer Hub" class="h-10 w-auto self-start" />
        <p v-else class="text-[20px] font-display font-bold text-foreground">Best Computer Hub</p>
      </div>
      <div class="text-right">
        <h1 class="text-[26px] font-display font-bold text-foreground leading-tight">{{ builderName }}</h1>
        <p class="text-sm text-muted-foreground mt-1">Saved {{ formatDateTime(savedAt) }}</p>
      </div>
    </header>

    <table class="w-full text-sm border-collapse">
      <thead>
        <tr class="bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
          <th class="py-2.5 px-3 font-semibold rounded-l-lg">Component</th>
          <th class="py-2.5 px-3 font-semibold">Product</th>
          <th class="py-2.5 px-3 font-semibold text-center">Qty</th>
          <th class="py-2.5 px-3 font-semibold text-right">Unit Price</th>
          <th class="py-2.5 px-3 font-semibold text-right rounded-r-lg">Total</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in items" :key="item.key" class="border-b border-border align-middle">
          <td class="py-3 px-3 font-semibold text-foreground w-32">{{ item.stepName }}</td>
          <td class="py-3 px-3">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 shrink-0 rounded-lg border border-border bg-card flex items-center justify-center overflow-hidden">
                <img v-if="item.photo" :src="item.photo" :alt="item.productName" class="w-full h-full object-contain" />
                <Package v-else class="w-5 h-5 text-muted-foreground" />
              </div>
              <span class="text-foreground">{{ item.productName }}</span>
            </div>
          </td>
          <td class="py-3 px-3 text-center text-foreground">{{ item.quantity }}</td>
          <td class="py-3 px-3 text-right text-foreground whitespace-nowrap">{{ formatCurrency(item.unitPrice) }}</td>
          <td class="py-3 px-3 text-right font-semibold text-foreground whitespace-nowrap">{{ formatCurrency(item.lineTotal) }}</td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td colspan="4" class="pt-4 px-3 text-right text-base font-semibold text-foreground">Subtotal</td>
          <td class="pt-4 px-3 text-right text-[20px] font-display font-bold text-foreground whitespace-nowrap">{{ formatCurrency(subtotal) }}</td>
        </tr>
      </tfoot>
    </table>

    <footer class="pt-5 border-t border-border flex flex-col gap-1 text-xs text-muted-foreground">
      <p>Prices are as of {{ formatDateTime(savedAt) }} and may change. Check the current price and stock before ordering.</p>
      <p>Build your own: <span class="text-primary font-medium">{{ pageUrl }}</span></p>
    </footer>
  </div>
</template>
