import { Banknote, Layers, Package } from 'lucide-react';
import {
  type Order,
  calculateOrderPrice,
  formatCurrencyVN,
} from '../types/order';

interface StatusStatsProps {
  orders: Order[];
}

export function StatusStats({ orders }: StatusStatsProps) {
  const totalOrders = orders.length;
  const totalQuantity = orders.reduce((sum, o) => sum + (o.so_luong || 0), 0);
  const totalAmount = orders.reduce(
    (sum, o) => sum + calculateOrderPrice(o),
    0
  );

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
      <div className="rounded-2xl border border-indigo-100/90 bg-white/90 p-4 shadow-xs sm:p-5">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Tổng đơn hàng
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-800 sm:text-3xl">
              {totalOrders}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-500">
            <Layers className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-100/90 bg-white/90 p-4 shadow-xs sm:p-5">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Tổng số lượng
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-800 sm:text-3xl">
              {totalQuantity.toLocaleString('vi-VN')}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-500">
            <Package className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-violet-200/70 bg-gradient-to-br from-indigo-50/70 via-violet-50/50 to-white p-4 shadow-xs sm:p-5">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center rounded-full bg-indigo-500/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Total
              </span>
              <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Tổng tiền
              </p>
            </div>
            <p className="mt-1 truncate text-2xl font-bold text-indigo-700 sm:text-3xl">
              {formatCurrencyVN(totalAmount)}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100/70 text-violet-600">
            <Banknote className="h-5 w-5" />
          </div>
        </div>
      </div>
    </div>
  );
}
