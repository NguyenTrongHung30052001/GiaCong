import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { type ChangeEvent, useMemo, useState } from 'react';
import {
  ORDER_STATUSES,
  type OrderInput,
  type OrderStatus,
  STATUS_CONFIG,
  formatDateVN,
} from '../types/order';
import {
  type ParsedImportRow,
  downloadExcelTemplate,
  parseOrdersExcel,
} from '../utils/excel';

interface ImportModalProps {
  isOpen: boolean;
  isImporting: boolean;
  onClose: () => void;
  onImport: (rows: OrderInput[]) => Promise<void>;
}

export function ImportModal({
  isOpen,
  isImporting,
  onClose,
  onImport,
}: ImportModalProps) {
  const [defaultStatus, setDefaultStatus] = useState<OrderStatus>('đã giao');
  const [fileName, setFileName] = useState<string>('');
  const [fileBuffer, setFileBuffer] = useState<ArrayBuffer | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedImportRow[]>([]);

  const validRows = useMemo(
    () =>
      parsedRows.filter(
        (r): r is ParsedImportRow & { data: OrderInput } => r.data !== null
      ),
    [parsedRows]
  );
  const errorRows = useMemo(
    () => parsedRows.filter((r) => r.error !== null),
    [parsedRows]
  );

  if (!isOpen) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const buffer = await file.arrayBuffer();
    setFileName(file.name);
    setFileBuffer(buffer);
    setParsedRows(parseOrdersExcel(buffer, defaultStatus));
    e.target.value = '';
  };

  const handleDefaultStatusChange = (status: OrderStatus) => {
    setDefaultStatus(status);
    if (fileBuffer) {
      setParsedRows(parseOrdersExcel(fileBuffer, status));
    }
  };

  const handleReset = () => {
    setFileName('');
    setFileBuffer(null);
    setParsedRows([]);
  };

  const handleConfirmImport = async () => {
    if (validRows.length === 0) return;
    await onImport(validRows.map((r) => r.data));
    handleReset();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Nhập dữ liệu cũ từ file Excel (.xlsx)
              </h2>
              <p className="text-xs text-slate-500">
                Hỗ trợ file .xlsx, .xls, .csv — ngày dạng DD/MM/YYYY hoặc ô ngày Excel
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {/* Step 1: Template & default status */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <p className="text-sm font-medium text-slate-800">
                1. Tải file Excel mẫu (.xlsx)
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Gồm các cột: Ngày nhận, Ngày giao, Phân loại, Số lượng, Trạng thái, Ghi chú.
              </p>
              <button
                type="button"
                onClick={downloadExcelTemplate}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 shadow-xs transition hover:bg-indigo-50"
              >
                <Download className="h-3.5 w-3.5" />
                Tải template mẫu (.xlsx)
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800">
                2. Trạng thái mặc định (nếu file để trống)
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                Áp dụng cho các dòng không ghi cột Trạng thái.
              </p>
              <select
                value={defaultStatus}
                onChange={(e) =>
                  handleDefaultStatusChange(e.target.value as OrderStatus)
                }
                className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {STATUS_CONFIG[st].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Step 2: File picker */}
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white px-6 py-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30">
            <Upload className="h-7 w-7 text-indigo-500" />
            <p className="mt-2 text-sm font-medium text-slate-700">
              {fileName ? `Đã chọn: ${fileName}` : 'Chọn file Excel (.xlsx) để tải lên'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Hỗ trợ .xlsx, .xls và .csv
            </p>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
          </label>

          {/* Preview */}
          {parsedRows.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Hợp lệ: {validRows.length} dòng
                  </span>
                  {errorRows.length > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-rose-600">
                      <AlertCircle className="h-4 w-4" />
                      Lỗi: {errorRows.length} dòng (sẽ bỏ qua)
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-slate-500 hover:text-slate-700 hover:underline"
                >
                  Chọn lại file
                </button>
              </div>

              <div className="max-h-60 overflow-auto rounded-xl border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-slate-500">
                    <tr className="border-b border-slate-200">
                      <th className="px-3 py-2">Dòng</th>
                      <th className="px-3 py-2">Ngày nhận</th>
                      <th className="px-3 py-2">Ngày giao</th>
                      <th className="px-3 py-2">Phân loại</th>
                      <th className="px-3 py-2 text-right">SL</th>
                      <th className="px-3 py-2">Trạng thái</th>
                      <th className="px-3 py-2">Ghi chú / Lỗi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.map((row) => (
                      <tr
                        key={row.rowNumber}
                        className={row.error ? 'bg-rose-50/60' : 'bg-white'}
                      >
                        <td className="px-3 py-2 font-medium text-slate-500">
                          #{row.rowNumber}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">
                          {row.data
                            ? formatDateVN(row.data.ngay_nhan)
                            : row.raw.ngay_nhan || '—'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">
                          {row.data
                            ? formatDateVN(row.data.ngay_giao)
                            : row.raw.ngay_giao || '—'}
                        </td>
                        <td className="px-3 py-2 font-medium">
                          {row.data?.phan_loai || row.raw.phan_loai || '—'}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {row.data?.so_luong ?? (row.raw.so_luong || '—')}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">
                          {row.data
                            ? STATUS_CONFIG[row.data.trang_thai].label
                            : row.raw.trang_thai}
                        </td>
                        <td className="px-3 py-2">
                          {row.error ? (
                            <span className="font-medium text-rose-600">
                              {row.error}
                            </span>
                          ) : (
                            <span className="text-slate-600">
                              {row.data?.ghi_chu || '—'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isImporting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmImport()}
            disabled={isImporting || validRows.length === 0}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {isImporting
              ? 'Đang nhập...'
              : `Nhập ${validRows.length} đơn hàng`}
          </button>
        </div>
      </div>
    </div>
  );
}
