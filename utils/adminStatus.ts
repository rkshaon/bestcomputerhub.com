// File: /utils/adminStatus.ts
import {
  Clock,
  RefreshCcw,
  Truck,
  CheckCircle2,
  XCircle,
  type LucideIcon
} from 'lucide-vue-next';

/**
 * One place for the colours and icon of an order status in the admin.
 * `badgeBg` is the soft fill of the status pill in the orders list;
 * `iconBg` is the badge behind the icon on the status cards.
 */
export interface OrderStatusStyle {
  icon: LucideIcon;
  color: string;
  badgeBg: string;
  border: string;
  iconBg: string;
}

const PENDING: OrderStatusStyle = { icon: Clock, color: 'text-amber-600', badgeBg: 'bg-amber-50', border: 'border-amber-200', iconBg: 'bg-amber-100 dark:bg-amber-950/30' };

const STYLES: Record<string, OrderStatusStyle> = {
  pending: PENDING,
  processing: { icon: RefreshCcw, color: 'text-blue-600', badgeBg: 'bg-blue-50', border: 'border-blue-200', iconBg: 'bg-blue-100 dark:bg-blue-950/30' },
  shipped: { icon: Truck, color: 'text-indigo-600', badgeBg: 'bg-indigo-50', border: 'border-indigo-200', iconBg: 'bg-indigo-100 dark:bg-indigo-950/30' },
  delivered: { icon: CheckCircle2, color: 'text-emerald-600', badgeBg: 'bg-emerald-50', border: 'border-emerald-200', iconBg: 'bg-emerald-100 dark:bg-emerald-950/30' },
  cancelled: { icon: XCircle, color: 'text-rose-600', badgeBg: 'bg-rose-50', border: 'border-rose-200', iconBg: 'bg-rose-100 dark:bg-rose-950/30' },
  refunded: { icon: RefreshCcw, color: 'text-slate-600', badgeBg: 'bg-slate-50', border: 'border-slate-200', iconBg: 'bg-slate-100 dark:bg-slate-950/30' }
};

/** The style for an order status (any case); unknown statuses look like pending. */
export const orderStatusStyle = (status: string): OrderStatusStyle =>
  STYLES[String(status).toLowerCase()] ?? PENDING;
