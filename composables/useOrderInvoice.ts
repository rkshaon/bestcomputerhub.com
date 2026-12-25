// File: /composables/useOrderInvoice.ts
// Downloads or prints the invoice PDF that the backend generates for an order.
import { ref } from 'vue';
import { useApiClient } from '@/composables/useApiClient';
import { handleApiError } from '@/composables/useToast';
import { downloadUrl } from '@/utils/fileExport';
import {
  getOrderInvoiceFileName,
  getOrderInvoicePath,
  getOrderPackingSlipFileName,
  getOrderPackingSlipPath,
  type OrderDocument,
  type OrderInvoiceScope
} from '@/utils/orderInvoice';

export interface InvoiceOrderRef {
  id: string | number;
  orderNumber?: string | null;
}

// How long the print frame is kept after printing starts, in case the browser never reports it is done.
const PRINT_CLEANUP_MS = 60_000;

// `kind` picks the PDF: the invoice (default, customer or staff) or the staff-only packing slip.
export const useOrderInvoice = (scope: OrderInvoiceScope, kind: OrderDocument = 'invoice') => {
  const apiClient = useApiClient();
  /** The order id being fetched, or null when idle. */
  const busyOrderId = ref<string | number | null>(null);

  const fetchPdf = async (order: InvoiceOrderRef): Promise<Blob> => {
    const path = kind === 'packing-slip' ? getOrderPackingSlipPath(order.id) : getOrderInvoicePath(scope, order.id);
    const data = await apiClient.request<Blob>(path, {
      method: 'GET',
      responseType: 'blob'
    });
    return data instanceof Blob ? data : new Blob([data as BlobPart], { type: 'application/pdf' });
  };

  const run = async (order: InvoiceOrderRef, action: (blob: Blob) => void) => {
    if (busyOrderId.value !== null) return;
    busyOrderId.value = order.id;
    try {
      action(await fetchPdf(order));
    } catch (err) {
      handleApiError(err, 'Could not load the invoice. Please try again.');
    } finally {
      busyOrderId.value = null;
    }
  };

  const downloadBlob = (blob: Blob, order: InvoiceOrderRef) => {
    const url = URL.createObjectURL(blob);
    const fileName =
      kind === 'packing-slip'
        ? getOrderPackingSlipFileName(order.orderNumber, order.id)
        : getOrderInvoiceFileName(order.orderNumber, order.id);
    downloadUrl(url, fileName);
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const printBlob = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    const cleanup = () => {
      frame.remove();
      URL.revokeObjectURL(url);
    };
    frame.onload = () => {
      try {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
        setTimeout(cleanup, PRINT_CLEANUP_MS);
      } catch {
        // The browser would not print the embedded PDF: open it so the user can print from there.
        cleanup();
        window.open(URL.createObjectURL(blob), '_blank', 'noopener');
      }
    };
    frame.src = url;
    document.body.appendChild(frame);
  };

  const download = (order: InvoiceOrderRef) => run(order, (blob) => downloadBlob(blob, order));

  const print = (order: InvoiceOrderRef) => run(order, printBlob);

  return { busyOrderId, download, print, fetchPdf, downloadBlob, printBlob };
};
