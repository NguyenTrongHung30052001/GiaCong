import { QrCode, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import {
  DEFAULT_CATEGORIES,
  ORDER_STATUSES,
  type Order,
  type OrderInput,
  type OrderStatus,
  STATUS_CONFIG,
  extractCategoryFromQr,
  getTodayISO,
} from '../types/order';
import { QrScannerModal } from './QrScannerModal';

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
  const [phanLoai, setPhanLoai] = useState('');
  const [soLuong, setSoLuong] = useState('');
  const [trangThai, setTrangThai] = useState<OrderStatus>('chưa làm');
  const [ghiChu, setGhiChu] = useState('');
  const [error, setError] = useState('');
  const [isQrOpen, setIsQrOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setIsQrOpen(false);
    if (editingOrder) {
      setNgayNhan(editingOrder.ngay_nhan || getTodayISO());
      setNgayGiao(editingOrder.ngay_giao || '');
      setPhanLoai(editingOrder.phan_loai || '');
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

  const categorySuggestions = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...existingCategories])
  ).filter(Boolean);

  const handleCategoryInputChange = (val: string) => {
    if (val.includes('^^')) {
      const extracted = extractCategoryFromQr(val);
      if (extracted) {
        setPhanLoai(extracted);
        setError('');
        return;
      }
    }
    setPhanLoai(val);
  };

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
      setError('Vui lòng nhập hoặc quét QR phân loại gia công.');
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
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              {editingOrder ? 'Cập nhật đơn hàng gia công' : 'Thêm đơn hàng mới'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div
              className={`grid grid-cols-1 gap-4 ${
                editingOrder ? 'sm:grid-cols-2' : ''
              }`}
            >
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Ngày nhận <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={ngayNhan}
                  onChange={(e) => setNgayNhan(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              {editingOrder && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Ngày giao
                  </label>
                  <input
                    type="date"
                    value={ngayGiao}
                    onChange={(e) => setNgayGiao(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Phân loại <span className="text-rose-500">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  list="category-suggestions"
                  value={phanLoai}
                  onChange={(e) => handleCategoryInputChange(e.target.value)}
                  placeholder="Chọn 2.5, 4, 6 hoặc quét QR..."
                  required
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setIsQrOpen(true)}
                  title="Quét mã QR để lấy phân loại"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100"
                >
                  <QrCode className="h-4 w-4" />
                  <span>Quét QR</span>
                </button>
              </div>
              <datalist id="category-suggestions">
                {categorySuggestions.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {categorySuggestions.slice(0, 6).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPhanLoai(cat)}
                    className={`rounded-md border px-2.5 py-0.5 text-xs font-medium transition ${
                      phanLoai === cat
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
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
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Trạng thái <span className="text-rose-500">*</span>
                </label>
                <select
                  value={trangThai}
                  onChange={(e) =>
                    handleStatusChange(e.target.value as OrderStatus)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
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
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Ghi chú
              </label>
              <textarea
                rows={3}
                value={ghiChu}
                onChange={(e) => setGhiChu(e.target.value)}
                placeholder="Tên khách hàng, kích thước, vật liệu, yêu cầu kỹ thuật..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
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

      <QrScannerModal
        isOpen={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        onDetected={(category) => {
          setPhanLoai(category);
          setIsQrOpen(false);
          setError('');
        }}
      />
    </>
  );
}
