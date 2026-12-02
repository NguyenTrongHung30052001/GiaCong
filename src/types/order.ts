export const ORDER_STATUSES = [
  'chưa làm',
  'đang làm',
  'đã làm',
  'đã giao',
  'bị trả',
  'đang sửa',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Order {
  id: string;
  ngay_nhan: string; // YYYY-MM-DD
  ngay_giao: string | null; // YYYY-MM-DD
  phan_loai: string;
  so_luong: number;
  trang_thai: OrderStatus;
  ghi_chu: string;
  created_at: string;
  updated_at: string;
}

export interface OrderInput {
  ngay_nhan: string;
  ngay_giao: string | null;
  phan_loai: string;
  so_luong: number;
  trang_thai: OrderStatus;
  ghi_chu: string;
}

export const STATUS_CONFIG: Record<
  OrderStatus,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
    cardBorderClass: string;
  }
> = {
  'chưa làm': {
    label: 'Chưa làm',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    dotClass: 'bg-slate-500',
    cardBorderClass: 'border-l-slate-400',
  },
  'đang làm': {
    label: 'Đang làm',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    dotClass: 'bg-blue-500',
    cardBorderClass: 'border-l-blue-500',
  },
  'đã làm': {
    label: 'Đã làm',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    dotClass: 'bg-teal-500',
    cardBorderClass: 'border-l-teal-500',
  },
  'đã giao': {
    label: 'Đã giao',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
    cardBorderClass: 'border-l-emerald-500',
  },
  'bị trả': {
    label: 'Bị trả',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
    cardBorderClass: 'border-l-rose-500',
  },
  'đang sửa': {
    label: 'Đang sửa',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
    cardBorderClass: 'border-l-amber-500',
  },
};

export const DEFAULT_CATEGORIES = ['2.5', '4', '6'];

export function formatDateVN(dateStr: string | null): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d}/${m}/${y}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function isOverdue(order: Order): boolean {
  if (!order.ngay_giao || order.trang_thai === 'đã giao') return false;
  return order.ngay_giao < getTodayISO();
}

export function isDueToday(order: Order): boolean {
  if (!order.ngay_giao || order.trang_thai === 'đã giao') return false;
  return order.ngay_giao === getTodayISO();
}

export function getUnitPrice(phanLoai: string): number {
  return phanLoai.trim() === '2.5' ? 600 : 500;
}

export function calculateOrderPrice(
  order: Pick<Order, 'phan_loai' | 'so_luong'>
): number {
  return (order.so_luong || 0) * getUnitPrice(order.phan_loai || '');
}

export const TAX_RATE = 0.1;

export function calculateOrderTax(
  order: Pick<Order, 'phan_loai' | 'so_luong'>
): number {
  return Math.round(calculateOrderPrice(order) * TAX_RATE);
}

export function calculateOrderNetPrice(
  order: Pick<Order, 'phan_loai' | 'so_luong'>
): number {
  const gross = calculateOrderPrice(order);
  return gross - Math.round(gross * TAX_RATE);
}

export function formatCurrencyVN(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} đ`;
}
