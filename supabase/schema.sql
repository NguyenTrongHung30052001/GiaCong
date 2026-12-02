-- Bảng lưu trữ đơn hàng gia công
create table if not exists public.don_hang_gia_cong (
  id uuid primary key default gen_random_uuid(),
  ngay_nhan date not null default current_date,
  ngay_giao date,
  phan_loai text not null,
  so_luong integer not null check (so_luong > 0),
  trang_thai text not null default 'chưa làm' check (
    trang_thai in (
      'chưa làm',
      'đang làm',
      'đã làm',
      'đã giao',
      'bị trả',
      'đang sửa'
    )
  ),
  ghi_chu text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tự động cập nhật updated_at khi sửa dòng
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_don_hang_gia_cong_updated_at on public.don_hang_gia_cong;
create trigger trg_don_hang_gia_cong_updated_at
before update on public.don_hang_gia_cong
for each row execute function public.set_updated_at();

-- Chỉ mục hỗ trợ tìm kiếm / lọc nhanh
create index if not exists idx_don_hang_ngay_nhan on public.don_hang_gia_cong (ngay_nhan desc);
create index if not exists idx_don_hang_ngay_giao on public.don_hang_gia_cong (ngay_giao asc);
create index if not exists idx_don_hang_trang_thai on public.don_hang_gia_cong (trang_thai);

-- Bật Row Level Security (RLS) và cho phép truy cập qua Publishable Key
-- Lưu ý: Nếu sau này bật đăng nhập (Supabase Auth), hãy siết lại policy theo auth.uid().
alter table public.don_hang_gia_cong enable row level security;

drop policy if exists "Allow public read" on public.don_hang_gia_cong;
create policy "Allow public read"
  on public.don_hang_gia_cong for select
  using (true);

drop policy if exists "Allow public insert" on public.don_hang_gia_cong;
create policy "Allow public insert"
  on public.don_hang_gia_cong for insert
  with check (true);

drop policy if exists "Allow public update" on public.don_hang_gia_cong;
create policy "Allow public update"
  on public.don_hang_gia_cong for update
  using (true)
  with check (true);

drop policy if exists "Allow public delete" on public.don_hang_gia_cong;
create policy "Allow public delete"
  on public.don_hang_gia_cong for delete
  using (true);
