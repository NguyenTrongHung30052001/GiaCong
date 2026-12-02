import {
  ORDER_STATUSES,
  type OrderInput,
  type OrderStatus,
  getTodayISO,
} from '../types/order';

export interface ParsedCsvRow {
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
  ['01/12/2026', '05/12/2026', '2.5', '100', 'đã giao', 'Đơn cũ anh Minh'],
  ['02/12/2026', '', '4', '50', 'đã giao', 'Hàng gia công đợt 1'],
  ['02/12/2026', '10/12/2026', '6', '30', 'chưa làm', 'Cần giao gấp'],
];

export function downloadCsvTemplate(): void {
  const lines = [
    TEMPLATE_HEADERS.join(','),
    ...TEMPLATE_SAMPLE_ROWS.map((row) =>
      row
        .map((cell) =>
          cell.includes(',') || cell.includes('"')
            ? `"${cell.replace(/"/g, '""')}"`
            : cell
        )
        .join(',')
    ),
  ];

  const csvContent = '\uFEFF' + lines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'template-nhap-don-hang.csv';
  link.click();
  URL.revokeObjectURL(url);
}

/** Parse a single CSV line respecting quoted fields and delimiter (, or ;) */
function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/** Normalize DD/MM/YYYY, D/M/YYYY, DD-MM-YYYY, or YYYY-MM-DD into YYYY-MM-DD */
export function normalizeDateToISO(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;

  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return validateCalendarDate(Number(y), Number(m), Number(d));
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const vnMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(s);
  if (vnMatch) {
    const [, d, m, y] = vnMatch;
    return validateCalendarDate(Number(y), Number(m), Number(d));
  }

  return null;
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

function normalizeHeader(h: string): string {
  return h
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

export function parseOrdersCsv(
  text: string,
  defaultStatus: OrderStatus
): ParsedCsvRow[] {
  const cleanText = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = cleanText
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    return [];
  }

  // Auto-detect delimiter (, vs ;) from header line
  const headerLine = lines[0];
  const commaCount = (headerLine.match(/,/g) || []).length;
  const semiCount = (headerLine.match(/;/g) || []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  const rawHeaders = parseCsvLine(headerLine, delimiter);
  const normalizedHeaders = rawHeaders.map(normalizeHeader);

  const findCol = (candidates: string[]) =>
    normalizedHeaders.findIndex((h) => candidates.includes(h));

  const idxNgayNhan = findCol(['ngay nhan', 'ngay_nhan', 'ngay']);
  const idxNgayGiao = findCol(['ngay giao', 'ngay_giao']);
  const idxPhanLoai = findCol(['phan loai', 'phan_loai', 'loai']);
  const idxSoLuong = findCol(['so luong', 'so_luong', 'sl']);
  const idxTrangThai = findCol(['trang thai', 'trang_thai']);
  const idxGhiChu = findCol(['ghi chu', 'ghi_chu', 'note']);

  const rows: ParsedCsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i], delimiter);
    const getCell = (idx: number) => (idx >= 0 ? (cells[idx] ?? '').trim() : '');

    const rawNgayNhan = getCell(idxNgayNhan);
    const rawNgayGiao = getCell(idxNgayGiao);
    const rawPhanLoai = getCell(idxPhanLoai);
    const rawSoLuong = getCell(idxSoLuong);
    const rawTrangThai = getCell(idxTrangThai);
    const rawGhiChu = getCell(idxGhiChu);

    const rawObj: Record<string, string> = {
      ngay_nhan: rawNgayNhan,
      ngay_giao: rawNgayGiao,
      phan_loai: rawPhanLoai,
      so_luong: rawSoLuong,
      trang_thai: rawTrangThai || defaultStatus,
      ghi_chu: rawGhiChu,
    };

    const errors: string[] = [];

    let ngayNhan = getTodayISO();
    if (idxNgayNhan >= 0 && rawNgayNhan) {
      const parsed = normalizeDateToISO(rawNgayNhan);
      if (!parsed) {
        errors.push(`Ngày nhận không hợp lệ ("${rawNgayNhan}")`);
      } else {
        ngayNhan = parsed;
      }
    } else if (idxNgayNhan < 0) {
      errors.push('Thiếu cột "Ngày nhận" hoặc "Ngày"');
    }

    let ngayGiao: string | null = null;
    if (rawNgayGiao) {
      const parsed = normalizeDateToISO(rawNgayGiao);
      if (!parsed) {
        errors.push(`Ngày giao không hợp lệ ("${rawNgayGiao}")`);
      } else {
        ngayGiao = parsed;
      }
    }

    if (!rawPhanLoai) {
      errors.push('Thiếu phân loại');
    }

    const qty = Number(rawSoLuong.replace(/[.,\s]/g, ''));
    if (!rawSoLuong || !Number.isInteger(qty) || qty <= 0) {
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
