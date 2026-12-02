import { AlertTriangle, Layers, Package } from 'lucide-react';
import {
  ORDER_STATUSES,
  type Order,
  type OrderStatus,
  STATUS_CONFIG,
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
  const overdueCount = orders.filter(isOverdue).length;

  return (
    <div className="space-y-3">
      {/* Top KPI row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onSelectStatus('all')}
          className={`flex items-center justify-between rounded-xl border bg-white p-4 text-left shadow-xs transition hover:border-indigo-300 ${
            selectedStatus === 'all'
              ? 'border-indigo-500 ring-2 ring-indigo-500/20'
              : 'border-slate-200'
          }`}
        >
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Tổng đơn hàng
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{totalOrders}</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Layers className="h-5 w-5" />
          </div>
        </button>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Tổng số lượng
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {totalQuantity.toLocaleString('vi-VN')}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Package className="h-5 w-5" />
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onSelectStatus(selectedStatus === 'overdue' ? 'all' : 'overdue')
          }
          className={`flex items-center justify-between rounded-xl border bg-white p-4 text-left shadow-xs transition hover:border-rose-300 ${
            selectedStatus === 'overdue'
              ? 'border-rose-500 ring-2 ring-rose-500/20'
              : 'border-slate-200'
          }`}
        >
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Quá hạn giao
            </p>
            <p
              className={`mt-1 text-2xl font-bold ${
                overdueCount > 0 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {overdueCount}
            </p>
          </div>
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg ${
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
              className={`flex flex-col justify-between rounded-xl border border-l-4 bg-white p-3 text-left shadow-xs transition hover:shadow-sm ${
                cfg.cardBorderClass
              } ${
                isSelected
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                  : 'border-slate-200'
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
