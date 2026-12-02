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
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 p-4 text-white shadow-lg shadow-indigo-500/20 sm:p-5">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-100">
              Tổng đơn hàng
            </p>
            <p className="mt-1 text-2xl font-bold sm:text-3xl">{totalOrders}</p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
            <Layers className="h-5 w-5 text-white" />
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 p-4 text-white shadow-lg shadow-emerald-500/20 sm:p-5">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">
              Tổng số lượng
            </p>
            <p className="mt-1 text-2xl font-bold sm:text-3xl">
              {totalQuantity.toLocaleString('vi-VN')}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
            <Package className="h-5 w-5 text-white" />
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-fuchsia-600 via-purple-600 to-indigo-600 p-4 text-white shadow-lg shadow-purple-500/25 sm:p-5">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-xs">
                Total
              </span>
              <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-purple-100">
                Tổng tiền
              </p>
            </div>
            <p className="mt-1 truncate text-2xl font-bold sm:text-3xl">
              {formatCurrencyVN(totalAmount)}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
            <Banknote className="h-5 w-5 text-white" />
          </div>
        </div>
      </div>
    </div>
  );
}
