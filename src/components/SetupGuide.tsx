import { Check, Copy, Database, RefreshCw } from 'lucide-react';
import { useState } from 'react';

const SQL_SNIPPET = `create table if not exists public.don_hang_gia_cong (
  id uuid primary key default gen_random_uuid(),
  ngay_nhan date not null default current_date,
  ngay_giao date,
  phan_loai text not null,
  so_luong integer not null check (so_luong > 0),
  trang_thai text not null default 'chưa làm' check (
    trang_thai in ('chưa làm','đang làm','đã làm','đã giao','bị trả','đang sửa')
  ),
  ghi_chu text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.don_hang_gia_cong enable row level security;

create policy "Allow public read" on public.don_hang_gia_cong for select using (true);
create policy "Allow public insert" on public.don_hang_gia_cong for insert with check (true);
create policy "Allow public update" on public.don_hang_gia_cong for update using (true) with check (true);
create policy "Allow public delete" on public.don_hang_gia_cong for delete using (true);`;

interface SetupGuideProps {
  onRetry: () => void;
}

export function SetupGuide({ onRetry }: SetupGuideProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(SQL_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 shadow-xs">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-amber-950">
              Chưa có bảng <code className="font-mono">don_hang_gia_cong</code> trên Supabase
            </h3>
            <p className="mt-1 text-sm text-amber-800">
              Hãy mở <strong>Supabase Dashboard → SQL Editor</strong>, dán đoạn SQL bên dưới và bấm{' '}
              <strong>Run</strong> để tạo bảng, sau đó bấm <strong>Kiểm tra lại</strong>.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-amber-700"
        >
          <RefreshCw className="h-4 w-4" />
          Kiểm tra lại
        </button>
      </div>

      <div className="relative mt-4">
        <button
          type="button"
          onClick={handleCopy}
          className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              Đã sao chép
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Sao chép SQL
            </>
          )}
        </button>
        <pre className="max-h-72 overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
          <code>{SQL_SNIPPET}</code>
        </pre>
      </div>
    </div>
  );
}
