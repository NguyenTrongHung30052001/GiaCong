import { Banknote, Layers, Package, Wallet } from 'lucide-react';
import {
  type Order,
  calculateOrderNetPrice,
  calculateOrderPrice,
  calculateOrderTax,
  formatCurrencyVN,
} from '../types/order';

interface StatusStatsProps {
  orders: Order[];
}

export function StatusStats({ orders }: StatusStatsProps) {
  const totalOrders = orders.length;
  const totalQuantity = orders.reduce((sum, o) => sum + (o.so_luong || 0), 0);
  const totalGross = orders.reduce((sum, o) => sum + calculateOrderPrice(o), 0);
  const totalTax = orders.reduce((sum, o) => sum + calculateOrderTax(o), 0);
  const totalNet = orders.reduce(
    (sum, o) => sum + calculateOrderNetPrice(o),
    0
  );

  return (
    <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
      <div className="rounded-2xl border border-indigo-100/90 bg-white/90 p-4 shadow-xs sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Tổng đơn hàng
            </p>
            <p className="mt-1 text-xl font-bold text-slate-800 sm:text-2xl">
              {totalOrders}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-500">
            <Layers className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-100/90 bg-white/90 p-4 shadow-xs sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Tổng số lượng
            </p>
            <p className="mt-1 text-xl font-bold text-slate-800 sm:text-2xl">
              {totalQuantity.toLocaleString('vi-VN')}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-500">
            <Package className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="col-span-2 rounded-2xl border border-sky-100/90 bg-white/90 p-4 shadow-xs sm:p-5 lg:col-span-1">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Doanh thu (ban đầu)
            </p>
            <p className="mt-1 text-xl font-bold text-slate-800 sm:text-2xl">
              {formatCurrencyVN(totalGross)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Trước thuế
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-500">
            <Banknote className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="col-span-2 rounded-2xl border border-violet-200/70 bg-gradient-to-br from-indigo-50/70 via-violet-50/50 to-white p-4 shadow-xs sm:p-5 lg:col-span-1">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center rounded-full bg-indigo-500/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Total
              </span>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Sau thuế (-10%)
              </p>
            </div>
            <p className="mt-1 text-xl font-bold text-indigo-700 sm:text-2xl">
              {formatCurrencyVN(totalNet)}
            </p>
            <p className="mt-0.5 text-[11px] text-rose-500/80">
              Thuế 10%: -{formatCurrencyVN(totalTax)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100/70 text-violet-600">
            <Wallet className="h-5 w-5" />
          </div>
        </div>
      </div>
    </div>
  );
}
