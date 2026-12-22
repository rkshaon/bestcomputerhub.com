// File: /utils/orderBulk.ts
//
// Pure logic for the Admin Orders bulk status action. The backend only
// allows one status change at a time, so each order is walked through its
// path with repeated single-order calls (see `resolveOrderStatusPath` in
// `/utils/order.ts`). Kept free of Vue and the API client so the stop,
// retry and "left at" rules can be tested directly.

/** Most orders one bulk run may include (page size can be up to 1000). */
export const BULK_STATUS_MAX_ORDERS = 25;

export interface BulkJob {
  id: string;
  orderNumber: string;
  /** The status the order is at right now (not the page's stale copy). */
  currentStatus: string;
  /** Statuses still to apply, in order. */
  path: string[];
}

export interface BulkRetryItem {
  id: string;
  orderNumber: string;
  currentStatus: string;
}

export interface BulkFailure {
  orderNumber: string;
  error: string;
  /** Where to resume from; null when retrying cannot help. */
  retry: BulkRetryItem | null;
}

export interface BulkRunResult {
  succeeded: number;
  failed: BulkFailure[];
  /** Orders skipped because the run was stopped; retryable as they are. */
  notProcessed: BulkRetryItem[];
}

/**
 * Confirming a non-website (point-of-sale) order needs a payment method,
 * which a bulk run never sends, so such an order can only fail. An order
 * whose channel is unknown is not blocked; the backend still has the final
 * say and any failure is reported.
 */
export function needsPaymentDetailsToConfirm(channel: string | undefined | null, path: string[]): boolean {
  const known = String(channel || '').trim().toUpperCase();
  if (!known || known === 'WEBSITE') return false;
  return path.some(step => String(step).trim().toUpperCase() === 'CONFIRMED');
}

/**
 * Why Apply must be disabled for this selection, or '' when it may run.
 */
export function describeBulkBlock(params: {
  selectedCount: number;
  paymentBlockedCount: number;
  max?: number;
}): string {
  const max = params.max ?? BULK_STATUS_MAX_ORDERS;
  if (params.selectedCount > max) {
    return `Select at most ${max} orders at a time (${params.selectedCount} selected).`;
  }
  if (params.paymentBlockedCount > 0) {
    const n = params.paymentBlockedCount;
    return `${n} selected ${n === 1 ? 'order is a point-of-sale order' : 'orders are point-of-sale orders'} that need a payment method to be confirmed. Confirm ${n === 1 ? 'it' : 'them'} one by one from the order page, or unselect ${n === 1 ? 'it' : 'them'}.`;
  }
  return '';
}

/**
 * Runs the jobs one order after another. `shouldStop` is checked only
 * between orders, so an order is never abandoned between two steps on
 * purpose; a failure part-way records where the order was left so a retry
 * resumes from there.
 */
export async function runBulkStatusJobs(params: {
  jobs: BulkJob[];
  updateStatus: (id: string, status: string) => Promise<unknown>;
  shouldStop?: () => boolean;
  onStep?: () => void;
  errorMessage?: (err: unknown) => string;
}): Promise<BulkRunResult> {
  const { jobs, updateStatus, shouldStop, onStep } = params;
  const errorMessage = params.errorMessage ?? ((err: unknown) => (err instanceof Error && err.message) || 'Status update failed.');

  const result: BulkRunResult = { succeeded: 0, failed: [], notProcessed: [] };

  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i]!;

    if (shouldStop?.()) {
      for (const rest of jobs.slice(i)) {
        result.notProcessed.push({ id: rest.id, orderNumber: rest.orderNumber, currentStatus: rest.currentStatus });
      }
      break;
    }

    if (job.path.length === 0) {
      result.failed.push({ orderNumber: job.orderNumber, error: 'No valid path to the target status.', retry: null });
      continue;
    }

    let leftAt = job.currentStatus;
    try {
      for (const step of job.path) {
        await updateStatus(job.id, step);
        leftAt = step;
        onStep?.();
      }
      result.succeeded += 1;
    } catch (err) {
      const moved = leftAt !== job.currentStatus;
      const message = errorMessage(err);
      result.failed.push({
        orderNumber: job.orderNumber,
        error: moved ? `Left at ${leftAt}. ${message}` : message,
        retry: { id: job.id, orderNumber: job.orderNumber, currentStatus: leftAt }
      });
    }
  }

  return result;
}
