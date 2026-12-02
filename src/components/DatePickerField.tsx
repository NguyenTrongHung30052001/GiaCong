import { vi } from 'date-fns/locale/vi';
import { Calendar } from 'lucide-react';
import DatePicker, { registerLocale } from 'react-datepicker';

registerLocale('vi', vi);

interface DatePickerFieldProps {
  value: string; // YYYY-MM-DD or ''
  onChange: (isoDate: string) => void;
  placeholder?: string;
  isClearable?: boolean;
  className?: string;
  ariaLabel?: string;
}

function parseISOToLocalDate(iso: string): Date | null {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function formatLocalDateToISO(date: Date | null): string {
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DatePickerField({
  value,
  onChange,
  placeholder = 'dd/mm/yyyy',
  isClearable = false,
  className = '',
  ariaLabel,
}: DatePickerFieldProps) {
  const selectedDate = parseISOToLocalDate(value);

  return (
    <div className={`relative ${className}`}>
      <Calendar className="pointer-events-none absolute top-1/2 left-3 z-10 h-4 w-4 -translate-y-1/2 text-indigo-500" />
      <DatePicker
        selected={selectedDate}
        onChange={(date: Date | null) => onChange(formatLocalDateToISO(date))}
        locale="vi"
        dateFormat="dd/MM/yyyy"
        placeholderText={placeholder}
        isClearable={isClearable && Boolean(value)}
        todayButton="Hôm nay"
        showMonthDropdown
        showYearDropdown
        dropdownMode="select"
        ariaLabelledBy={ariaLabel}
        className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white py-2 pr-8 pl-9 text-sm font-medium text-slate-800 shadow-2xs transition placeholder:font-normal placeholder:text-slate-400 hover:border-indigo-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
      />
    </div>
  );
}
