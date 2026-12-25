// File: /utils/productPriceHistory.ts
// Display helper for the admin product price history panel (#715).

/** "Dec 26, 2026, 10:30 AM"; empty input is "N/A", an unparsable value is returned as is. */
export const formatPriceHistoryDate = (value?: string | null): string => {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
};
