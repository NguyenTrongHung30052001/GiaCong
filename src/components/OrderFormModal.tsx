import { Check, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import {
  DEFAULT_CATEGORIES,
  ORDER_STATUSES,
  type Order,
  type OrderInput,
  type OrderStatus,
  STATUS_CONFIG,
  getTodayISO,
} from '../types/order';
import { DatePickerField } from './DatePickerField';

interface OrderFormModalProps {
  isOpen: boolean;
  editingOrder: Order | null;
  existingCategories: string[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: OrderInput) => Promise<void>;
}

export function OrderFormModal({
  isOpen,
  editingOrder,
  existingCategories,
  isSubmitting,
  onClose,
  onSubmit,
}: OrderFormModalProps) {
  const [ngayNhan, setNgayNhan] = useState(getTodayISO());
  const [ngayGiao, setNgayGiao] = useState('');
  const [phanLoai, setPhanLoai] = useState(DEFAULT_CATEGORIES[0]);
  const [soLuong, setSoLuong] = useState('');
  const [trangThai, setTrangThai] = useState<OrderStatus>('chưa làm');
  const [ghiChu, setGhiChu] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingOrder) {
      setNgayNhan(editingOrder.ngay_nhan || getTodayISO());
      setNgayGiao(editingOrder.ngay_giao || '');
      setPhanLoai(editingOrder.phan_loai || DEFAULT_CATEGORIES[0]);
      setSoLuong(String(editingOrder.so_luong ?? ''));
      setTrangThai(editingOrder.trang_thai || 'chưa làm');
      setGhiChu(editingOrder.ghi_chu || '');
    } else {
      setNgayNhan(getTodayISO());
      setNgayGiao('');
      setPhanLoai(DEFAULT_CATEGORIES[0]);
      setSoLuong('');
      setTrangThai('chưa làm');
      setGhiChu('');
    }
  }, [isOpen, editingOrder]);

  if (!isOpen) return null;

  const categoryButtons = Array.from(
    new Set([
      ...DEFAULT_CATEGORIES,
      ...(editingOrder?.phan_loai ? [editingOrder.phan_loai] : []),
      ...existingCategories,
    ])
  ).filter(Boolean);

  const handleStatusChange = (nextStatus: OrderStatus) => {
    setTrangThai(nextStatus);
    if (nextStatus === 'đã giao' && !ngayGiao) {
      setNgayGiao(getTodayISO());
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedCategory = phanLoai.trim();
    const parsedQty = Number(soLuong);

    if (!ngayNhan) {
      setError('Vui lòng chọn ngày nhận.');
      return;
    }
    if (!trimmedCategory) {
      setError('Vui lòng chọn phân loại gia công.');
      return;
    }
    if (!soLuong || !Number.isInteger(parsedQty) || parsedQty <= 0) {
      setError('Vui lòng nhập số lượng hợp lệ (số nguyên > 0).');
      return;
    }

    const finalNgayGiao = editingOrder
      ? ngayGiao || (trangThai === 'đã giao' ? getTodayISO() : null)
      : trangThai === 'đã giao'
        ? getTodayISO()
        : null;

    if (finalNgayGiao && finalNgayGiao < ngayNhan) {
      setError('Ngày giao không thể trước ngày nhận.');
      return;
    }

    await onSubmit({
      ngay_nhan: ngayNhan,
      ngay_giao: finalNgayGiao,
      phan_loai: trimmedCategory,
      so_luong: parsedQty,
      trang_thai: trangThai,
      ghi_chu: ghiChu.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-indigo-100 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 via-purple-50/50 to-white px-6 py-4 rounded-t-2xl">
          <h2 className="text-lg font-bold text-slate-900">
            {editingOrder ? 'Cập nhật đơn hàng gia công' : 'Thêm đơn hàng mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div
            className={`grid grid-cols-1 gap-4 ${
              editingOrder ? 'sm:grid-cols-2' : ''
            }`}
          >
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Ngày nhận <span className="text-rose-500">*</span>
              </label>
              <DatePickerField
                value={ngayNhan}
                onChange={setNgayNhan}
                placeholder="Chọn ngày nhận"
              />
            </div>

            {editingOrder && (
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Ngày giao
                </label>
                <DatePickerField
                  value={ngayGiao}
                  onChange={setNgayGiao}
                  placeholder="Chọn ngày giao"
                  isClearable
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Phân loại <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {categoryButtons.map((cat) => {
                const active = phanLoai === cat;
                const priceHint = cat === '2.5' ? '600đ' : '500đ';
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPhanLoai(cat)}
                    className={`relative flex flex-col items-center justify-center rounded-xl border-2 px-3 py-3 transition ${
                      active
                        ? 'border-indigo-600 bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                        : 'border-slate-200 bg-slate-50/80 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50'
                    }`}
                  >
                    {active && (
                      <Check className="absolute top-1.5 right-1.5 h-3.5 w-3.5 text-white/90" />
                    )}
                    <span className="text-base font-bold">{cat}</span>
                    <span
                      className={`text-[11px] font-medium ${
                        active ? 'text-indigo-100' : 'text-slate-400'
                      }`}
                    >
                      {priceHint}/cái
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Số lượng <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={soLuong}
                onChange={(e) => setSoLuong(e.target.value)}
                placeholder="Nhập số lượng..."
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Trạng thái <span className="text-rose-500">*</span>
              </label>
              <select
                value={trangThai}
                onChange={(e) =>
                  handleStatusChange(e.target.value as OrderStatus)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              >
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_CONFIG[status].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Ghi chú
            </label>
            <textarea
              rows={3}
              value={ghiChu}
              onChange={(e) => setGhiChu(e.target.value)}
              placeholder="Tên khách hàng, kích thước, vật liệu, yêu cầu kỹ thuật..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-50"
            >
              {isSubmitting
                ? 'Đang lưu...'
                : editingOrder
                  ? 'Lưu thay đổi'
                  : 'Thêm đơn hàng'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
