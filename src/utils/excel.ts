import * as XLSX from 'xlsx';
import {
  ORDER_STATUSES,
  type OrderInput,
  type OrderStatus,
  getTodayISO,
} from '../types/order';

export interface ParsedImportRow {
  rowNumber: number;
  data: OrderInput | null;
  error: string | null;
  raw: Record<string, string>;
}

const TEMPLATE_HEADERS = [
  'Ngày nhận',
  'Ngày giao',
  'Phân loại',
  'Số lượng',
  'Trạng thái',
  'Ghi chú',
];

const TEMPLATE_SAMPLE_ROWS = [
  ['01/12/2026', '05/12/2026', '2.5', 100, 'đã giao', 'Đơn cũ anh Minh'],
  ['02/12/2026', '', '4', 50, 'đã giao', 'Hàng gia công đợt 1'],
  ['02/12/2026', '10/12/2026', '6', 30, 'chưa làm', 'Cần giao gấp'],
];

export function downloadExcelTemplate(): void {
  const worksheetData = [TEMPLATE_HEADERS, ...TEMPLATE_SAMPLE_ROWS];
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
  worksheet['!cols'] = [
    { wch: 14 }, // Ngày nhận
    { wch: 14 }, // Ngày giao
    { wch: 12 }, // Phân loại
    { wch: 12 }, // Số lượng
    { wch: 14 }, // Trạng thái
    { wch: 30 }, // Ghi chú
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'DonHang');
  XLSX.writeFile(workbook, 'template-nhap-don-hang.xlsx');
}

function validateCalendarDate(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Normalize Excel serial number, Date object, or string (DD/MM/YYYY or YYYY-MM-DD) into YYYY-MM-DD */
export function normalizeExcelDate(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) return null;
    return validateCalendarDate(parsed.y, parsed.m, parsed.d);
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return validateCalendarDate(
      value.getFullYear(),
      value.getMonth() + 1,
      value.getDate()
    );
  }

  const s = String(value).trim();
  if (!s) return null;

  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return validateCalendarDate(Number(y), Number(m), Number(d));
  }

  const vnMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(s);
  if (vnMatch) {
    const [, d, m, y] = vnMatch;
    return validateCalendarDate(Number(y), Number(m), Number(d));
  }

  return null;
}

function normalizeHeader(h: unknown): string {
  return String(h ?? '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function normalizeStatus(
  raw: string,
  fallbackStatus: OrderStatus
): OrderStatus | null {
  const s = raw.trim().toLowerCase();
  if (!s) return fallbackStatus;
  const matched = ORDER_STATUSES.find((st) => st === s);
  return matched ?? null;
}

function cellToString(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) {
    return normalizeExcelDate(val) ?? '';
  }
  return String(val).trim();
}

export function parseOrdersExcel(
  buffer: ArrayBuffer,
  defaultStatus: OrderStatus
): ParsedImportRow[] {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (matrix.length < 2) return [];

  const normalizedHeaders = matrix[0].map(normalizeHeader);
  const findCol = (candidates: string[]) =>
    normalizedHeaders.findIndex((h) => candidates.includes(h));

  const idxNgayNhan = findCol(['ngay nhan', 'ngay_nhan', 'ngay']);
  const idxNgayGiao = findCol(['ngay giao', 'ngay_giao']);
  const idxPhanLoai = findCol(['phan loai', 'phan_loai', 'loai']);
  const idxSoLuong = findCol(['so luong', 'so_luong', 'sl']);
  const idxTrangThai = findCol(['trang thai', 'trang_thai']);
  const idxGhiChu = findCol(['ghi chu', 'ghi_chu', 'note']);

  const rows: ParsedImportRow[] = [];

  for (let i = 1; i < matrix.length; i++) {
    const rowCells = matrix[i];
    const hasAnyValue = rowCells.some((c) => cellToString(c) !== '');
    if (!hasAnyValue) continue;

    const getRawCell = (idx: number) => (idx >= 0 ? rowCells[idx] : '');

    const rawNgayNhanVal = getRawCell(idxNgayNhan);
    const rawNgayGiaoVal = getRawCell(idxNgayGiao);
    const rawPhanLoai = cellToString(getRawCell(idxPhanLoai));
    const rawSoLuongVal = getRawCell(idxSoLuong);
    const rawSoLuong = cellToString(rawSoLuongVal);
    const rawTrangThai = cellToString(getRawCell(idxTrangThai));
    const rawGhiChu = cellToString(getRawCell(idxGhiChu));

    const rawObj: Record<string, string> = {
      ngay_nhan: cellToString(rawNgayNhanVal),
      ngay_giao: cellToString(rawNgayGiaoVal),
      phan_loai: rawPhanLoai,
      so_luong: rawSoLuong,
      trang_thai: rawTrangThai || defaultStatus,
      ghi_chu: rawGhiChu,
    };

    const errors: string[] = [];

    let ngayNhan = getTodayISO();
    if (idxNgayNhan >= 0 && cellToString(rawNgayNhanVal) !== '') {
      const parsed = normalizeExcelDate(rawNgayNhanVal);
      if (!parsed) {
        errors.push(`Ngày nhận không hợp lệ ("${cellToString(rawNgayNhanVal)}")`);
      } else {
        ngayNhan = parsed;
      }
    } else if (idxNgayNhan < 0) {
      errors.push('Thiếu cột "Ngày nhận" hoặc "Ngày"');
    }

    let ngayGiao: string | null = null;
    if (cellToString(rawNgayGiaoVal) !== '') {
      const parsed = normalizeExcelDate(rawNgayGiaoVal);
      if (!parsed) {
        errors.push(`Ngày giao không hợp lệ ("${cellToString(rawNgayGiaoVal)}")`);
      } else {
        ngayGiao = parsed;
      }
    }

    if (!rawPhanLoai) {
      errors.push('Thiếu phân loại');
    }

    const qty =
      typeof rawSoLuongVal === 'number'
        ? rawSoLuongVal
        : Number(rawSoLuong.replace(/[.,\s]/g, ''));

    if (rawSoLuong === '' || !Number.isInteger(qty) || qty <= 0) {
      errors.push(`Số lượng không hợp lệ ("${rawSoLuong}")`);
    }

    const trangThai = normalizeStatus(rawTrangThai, defaultStatus);
    if (!trangThai) {
      errors.push(`Trạng thái không hợp lệ ("${rawTrangThai}")`);
    }

    if (ngayGiao && ngayNhan && ngayGiao < ngayNhan) {
      errors.push('Ngày giao trước ngày nhận');
    }

    rows.push({
      rowNumber: i + 1,
      data:
        errors.length === 0 && trangThai
          ? {
              ngay_nhan: ngayNhan,
              ngay_giao: ngayGiao,
              phan_loai: rawPhanLoai,
              so_luong: qty,
              trang_thai: trangThai,
              ghi_chu: rawGhiChu,
            }
          : null,
      error: errors.length > 0 ? errors.join('; ') : null,
      raw: rawObj,
    });
  }

  return rows;
}
