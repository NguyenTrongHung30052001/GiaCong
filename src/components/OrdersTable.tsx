import { AlertCircle, Clock, Edit2, Trash2 } from 'lucide-react';
import {
  type Order,
  STATUS_CONFIG,
  calculateOrderNetPrice,
  calculateOrderPrice,
  calculateOrderTax,
  formatCurrencyVN,
  formatDateVN,
  getUnitPrice,
  isDueToday,
  isOverdue,
} from '../types/order';

interface OrdersTableProps {
  orders: Order[];
  onEdit: (order: Order) => void;
  onDelete: (order: Order) => void;
}

function getCategoryBadgeClass(phanLoai: string): string {
  switch (phanLoai.trim()) {
    case '2.5':
      return 'bg-violet-50 text-violet-700 border-violet-200/80';
    case '4':
      return 'bg-sky-50 text-sky-700 border-sky-200/80';
    case '6':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200';
  }
}

export function OrdersTable({ orders, onEdit, onDelete }: OrdersTableProps) {
  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/90 p-12 text-center shadow-xs">
        <p className="text-base font-semibold text-slate-700">
          Không có đơn hàng nào phù hợp
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Thử thay đổi bộ lọc hoặc bấm "Thêm đơn hàng" để tạo đơn mới.
        </p>
      </div>
    );
  }

  const totalQty = orders.reduce((sum, o) => sum + (o.so_luong || 0), 0);
  const totalGross = orders.reduce((sum, o) => sum + calculateOrderPrice(o), 0);
  const totalTax = orders.reduce((sum, o) => sum + calculateOrderTax(o), 0);
  const totalNet = orders.reduce(
    (sum, o) => sum + calculateOrderNetPrice(o),
    0
  );

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3.5">Ngày nhận</th>
                <th className="px-4 py-3.5">Ngày giao</th>
                <th className="px-4 py-3.5">Phân loại</th>
                <th className="px-4 py-3.5 text-right">Số lượng</th>
                <th className="px-4 py-3.5 text-right">Doanh thu (ban đầu)</th>
                <th className="px-4 py-3.5 text-right">Sau thuế (-10%)</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                <th className="px-4 py-3.5">Ghi chú</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => {
                const overdue = isOverdue(order);
                const dueToday = isDueToday(order);
                const statusCfg = STATUS_CONFIG[order.trang_thai];
                const unitPrice = getUnitPrice(order.phan_loai);
                const gross = calculateOrderPrice(order);
                const tax = calculateOrderTax(order);
                const net = calculateOrderNetPrice(order);

                return (
                  <tr
                    key={order.id}
                    className={`transition hover:bg-indigo-50/30 ${
                      overdue ? 'bg-rose-50/25' : ''
                    }`}
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-700">
                      {formatDateVN(order.ngay_nhan)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={
                            overdue
                              ? 'font-semibold text-rose-600'
                              : dueToday
                                ? 'font-semibold text-amber-600'
                                : 'text-slate-700'
                          }
                        >
                          {formatDateVN(order.ngay_giao)}
                        </span>
                        {overdue && (
                          <span
                            title="Quá hạn giao"
                            className="inline-flex items-center gap-0.5 rounded-md bg-rose-100/80 px-1.5 py-0.5 text-[11px] font-medium text-rose-700"
                          >
                            <AlertCircle className="h-3 w-3" />
                            Trễ
                          </span>
                        )}
                        {dueToday && (
                          <span
                            title="Hạn giao hôm nay"
                            className="inline-flex items-center gap-0.5 rounded-md bg-amber-100/80 px-1.5 py-0.5 text-[11px] font-medium text-amber-700"
                          >
                            <Clock className="h-3 w-3" />
                            Hôm nay
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${getCategoryBadgeClass(
                          order.phan_loai
                        )}`}
                      >
                        {order.phan_loai}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-slate-800">
                      {order.so_luong.toLocaleString('vi-VN')}
                    </td>
                    <td
                      className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums"
                      title={`Đơn giá: ${unitPrice.toLocaleString('vi-VN')} đ`}
                    >
                      <span className="font-medium text-slate-700">
                        {formatCurrencyVN(gross)}
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        ×{unitPrice}đ
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums">
                      <span className="font-semibold text-indigo-600">
                        {formatCurrencyVN(net)}
                      </span>
                      <span className="block text-[11px] text-rose-500/80">
                        -{formatCurrencyVN(tax)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${statusCfg.badgeClass}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${statusCfg.dotClass}`}
                        />
                        {statusCfg.label}
                      </span>
                    </td>
                    <td className="max-w-xs px-4 py-3.5 text-slate-600">
                      <p className="line-clamp-2 whitespace-pre-line">
                        {order.ghi_chu || (
                          <span className="text-slate-400">—</span>
                        )}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(order)}
                          title="Sửa đơn hàng"
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(order)}
                          title="Xóa đơn hàng"
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200/80 bg-slate-50/90 font-semibold text-slate-800">
                <td
                  colSpan={3}
                  className="px-4 py-3 text-xs uppercase tracking-wider text-slate-500"
                >
                  <span className="inline-flex items-center gap-2">
                    <span className="rounded-full bg-indigo-500/90 px-2 py-0.5 text-[10px] font-bold text-white">
                      Total
                    </span>
                    Tổng cộng ({orders.length} đơn)
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                  {totalQty.toLocaleString('vi-VN')}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700">
                  {formatCurrencyVN(totalGross)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                  <span className="text-indigo-600">
                    {formatCurrencyVN(totalNet)}
                  </span>
                  <span className="block text-[11px] font-normal text-rose-500/80">
                    -{formatCurrencyVN(totalTax)}
                  </span>
                </td>
                <td colSpan={3} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {orders.map((order) => {
          const overdue = isOverdue(order);
          const dueToday = isDueToday(order);
          const statusCfg = STATUS_CONFIG[order.trang_thai];
          const unitPrice = getUnitPrice(order.phan_loai);
          const gross = calculateOrderPrice(order);
          const tax = calculateOrderTax(order);
          const net = calculateOrderNetPrice(order);

          return (
            <div
              key={order.id}
              className={`rounded-2xl border border-l-4 bg-white/95 p-4 shadow-xs ${
                statusCfg.cardBorderClass
              } ${
                overdue ? 'border-rose-200 bg-rose-50/20' : 'border-slate-200/80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-bold ${getCategoryBadgeClass(
                      order.phan_loai
                    )}`}
                  >
                    {order.phan_loai}
                  </span>
                  {overdue && (
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-100/80 px-1.5 py-0.5 text-[11px] font-medium text-rose-700">
                      <AlertCircle className="h-3 w-3" />
                      Trễ
                    </span>
                  )}
                  {dueToday && (
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100/80 px-1.5 py-0.5 text-[11px] font-medium text-amber-700">
                      <Clock className="h-3 w-3" />
                      Hôm nay
                    </span>
                  )}
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${statusCfg.badgeClass}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${statusCfg.dotClass}`}
                  />
                  {statusCfg.label}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50/90 p-3 text-xs">
                <div>
                  <span className="text-slate-400">Số lượng</span>
                  <p className="mt-0.5 text-sm font-bold text-slate-800 tabular-nums">
                    {order.so_luong.toLocaleString('vi-VN')}
                  </p>
                  <span className="text-[10px] text-slate-400">
                    ×{unitPrice}đ
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400">Doanh thu</span>
                  <p className="mt-0.5 text-sm font-semibold text-slate-700 tabular-nums">
                    {formatCurrencyVN(gross)}
                  </p>
                  <span className="text-[10px] text-rose-500/80">
                    -{formatCurrencyVN(tax)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400">Sau thuế</span>
                  <p className="mt-0.5 text-sm font-bold text-indigo-600 tabular-nums">
                    {formatCurrencyVN(net)}
                  </p>
                  <span className="text-[10px] text-slate-400">-10%</span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                <div>
                  <span className="text-slate-400">Ngày nhận: </span>
                  <span className="font-medium text-slate-700">
                    {formatDateVN(order.ngay_nhan)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400">Ngày giao: </span>
                  <span
                    className={
                      overdue
                        ? 'font-semibold text-rose-600'
                        : dueToday
                          ? 'font-semibold text-amber-600'
                          : 'font-medium text-slate-700'
                    }
                  >
                    {formatDateVN(order.ngay_giao)}
                  </span>
                </div>
              </div>

              {order.ghi_chu && (
                <p className="mt-2.5 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600">
                  {order.ghi_chu}
                </p>
              )}

              <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                <button
                  type="button"
                  onClick={() => onEdit(order)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(order)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Xóa
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
