import { AlertTriangle, Banknote, Layers, Package } from 'lucide-react';
import {
  ORDER_STATUSES,
  type Order,
  type OrderStatus,
  STATUS_CONFIG,
  calculateOrderPrice,
  formatCurrencyVN,
  isOverdue,
} from '../types/order';

interface StatusStatsProps {
  orders: Order[];
  selectedStatus: OrderStatus | 'all' | 'overdue';
  onSelectStatus: (status: OrderStatus | 'all' | 'overdue') => void;
}

export function StatusStats({
  orders,
  selectedStatus,
  onSelectStatus,
}: StatusStatsProps) {
  const totalOrders = orders.length;
  const totalQuantity = orders.reduce((sum, o) => sum + (o.so_luong || 0), 0);
  const totalAmount = orders.reduce(
    (sum, o) => sum + calculateOrderPrice(o),
    0
  );
  const overdueCount = orders.filter(isOverdue).length;

  return (
    <div className="space-y-3">
      {/* Top KPI row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onSelectStatus('all')}
          className={`group flex items-center justify-between rounded-2xl border bg-white p-4 text-left shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm ${
            selectedStatus === 'all'
              ? 'border-indigo-500 ring-2 ring-indigo-500/20'
              : 'border-slate-200/90'
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Tổng đơn hàng
            </p>
            <p className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              {totalOrders}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-100">
            <Layers className="h-5 w-5" />
          </div>
        </button>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Tổng số lượng
            </p>
            <p className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              {totalQuantity.toLocaleString('vi-VN')}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Package className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-white to-white p-4 shadow-xs">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Total
              </span>
              <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Tổng tiền
              </p>
            </div>
            <p className="mt-1 truncate text-xl font-bold text-indigo-700 sm:text-2xl">
              {formatCurrencyVN(totalAmount)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100/80 text-indigo-600">
            <Banknote className="h-5 w-5" />
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onSelectStatus(selectedStatus === 'overdue' ? 'all' : 'overdue')
          }
          className={`group flex items-center justify-between rounded-2xl border bg-white p-4 text-left shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-sm ${
            selectedStatus === 'overdue'
              ? 'border-rose-500 ring-2 ring-rose-500/20'
              : 'border-slate-200/90'
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Quá hạn giao
            </p>
            <p
              className={`mt-1 text-xl font-bold sm:text-2xl ${
                overdueCount > 0 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {overdueCount}
            </p>
          </div>
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              overdueCount > 0
                ? 'bg-rose-50 text-rose-600'
                : 'bg-slate-100 text-slate-400'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
        </button>
      </div>

      {/* Status filter pills */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {ORDER_STATUSES.map((status) => {
          const cfg = STATUS_CONFIG[status];
          const matching = orders.filter((o) => o.trang_thai === status);
          const count = matching.length;
          const qty = matching.reduce((sum, o) => sum + (o.so_luong || 0), 0);
          const isSelected = selectedStatus === status;

          return (
            <button
              key={status}
              type="button"
              onClick={() => onSelectStatus(isSelected ? 'all' : status)}
              className={`flex flex-col justify-between rounded-xl border border-l-4 bg-white p-3 text-left shadow-xs transition duration-150 hover:-translate-y-0.5 hover:shadow-sm ${
                cfg.cardBorderClass
              } ${
                isSelected
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                  : 'border-slate-200/90'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-slate-700">
                  {cfg.label}
                </span>
                <span className={`h-2 w-2 rounded-full ${cfg.dotClass}`} />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-lg font-bold text-slate-900">{count}</span>
                <span className="text-xs text-slate-500">
                  SL: {qty.toLocaleString('vi-VN')}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
