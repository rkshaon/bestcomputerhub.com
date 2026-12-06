// File: /composables/useBuildSheetExport.ts
// Saves a rendered build sheet element as a PDF, JPG or PNG file in the browser.
// html-to-image and jspdf are imported on demand, so they stay out of the page bundle
// until a customer actually saves a build.
import { ref } from 'vue';
import { downloadUrl } from '@/utils/fileExport';

export type BuildSheetFormat = 'pdf' | 'jpg' | 'png';

// A4 portrait, in millimetres.
const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
// Render at twice the CSS size so text stays sharp when printed or zoomed.
const PIXEL_RATIO = 2;
const JPEG_QUALITY = 0.95;

/** Waits until every image inside the element has loaded (or failed), so none is captured blank. */
const waitForImages = async (element: HTMLElement): Promise<void> => {
  const images = Array.from(element.querySelectorAll('img'));
  await Promise.all(images.map((img) => img.decode().catch(() => undefined)));
};

export const useBuildSheetExport = () => {
  /** The format being generated, or null when idle. */
  const exportingFormat = ref<BuildSheetFormat | null>(null);

  /**
   * Renders `element` and downloads it as `<baseFileName>.<format>`.
   * The element must be in the document (it may sit off-screen).
   */
  const exportElement = async (
    element: HTMLElement,
    format: BuildSheetFormat,
    baseFileName: string
  ): Promise<void> => {
    await waitForImages(element);
    const { toJpeg, toPng } = await import('html-to-image');
    const options = {
      pixelRatio: PIXEL_RATIO,
      backgroundColor: getComputedStyle(element).backgroundColor,
      cacheBust: false
    };

    if (format === 'png') {
      downloadUrl(await toPng(element, options), `${baseFileName}.png`);
      return;
    }

    const jpeg = await toJpeg(element, { ...options, quality: JPEG_QUALITY });
    if (format === 'jpg') {
      downloadUrl(jpeg, `${baseFileName}.jpg`);
      return;
    }

    // PDF: one A4 page. The sheet fills the page width; a sheet taller than the page is
    // scaled down to fit and centred, so no table row is ever cut across two pages.
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    const fullWidthHeightMm = (element.offsetHeight / element.offsetWidth) * A4_WIDTH_MM;
    const scale = Math.min(1, A4_HEIGHT_MM / fullWidthHeightMm);
    const widthMm = A4_WIDTH_MM * scale;
    pdf.addImage(jpeg, 'JPEG', (A4_WIDTH_MM - widthMm) / 2, 0, widthMm, fullWidthHeightMm * scale, undefined, 'FAST');
    pdf.save(`${baseFileName}.pdf`);
  };

  return { exportingFormat, exportElement };
};
