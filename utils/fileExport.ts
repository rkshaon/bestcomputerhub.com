// File: /utils/fileExport.ts
// Browser helpers for files the user saves from the storefront (e.g. the Smart Builder build sheet).

/**
 * Starts a browser download of a `data:` or `blob:` URL under the given file name.
 */
export function downloadUrl(url: string, fileName: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/**
 * Loads an image as a `data:` URL so it can be drawn into an exported file.
 * Returns `null` when the image cannot be fetched (network error, missing file,
 * or a host that does not allow cross-origin reads), so callers can show a
 * placeholder instead of failing the export.
 */
export async function fetchImageAsDataUrl(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) return null;
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/**
 * Local calendar date as `YYYY-MM-DD`, for file names.
 */
export function toFileDateStamp(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
