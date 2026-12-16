// File: /features/admin/dashboard/formatters.ts
import { formatDate } from '@/utils';

export const formatSaleDate = (dateString: string | null | undefined): string => {
  if (!dateString) return 'N/A';
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString.trim());
  if (dateOnlyMatch) {
    const localDate = new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]));
    if (!isNaN(localDate.getTime())) {
      const day = localDate.getDate();
      const month = localDate.toLocaleString('en-US', { month: 'short' });
      const year = localDate.getFullYear();
      return `${day} ${month}, ${year}`;
    }
  }
  return formatDate(dateString);
};

export const formatPeriodDateRange = (
  period: { start_date?: string | null; end_date?: string | null } | null | undefined
): string => {
  const start = period?.start_date;
  const end = period?.end_date;
  if (!start || !end) return '';
  const startFormatted = formatSaleDate(start);
  const endFormatted = formatSaleDate(end);
  if (startFormatted === 'N/A' || endFormatted === 'N/A') return '';
  return `${startFormatted} – ${endFormatted}`;
};
