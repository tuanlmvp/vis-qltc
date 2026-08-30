-- =====================================================================
-- Quản lý Quỹ Trường — Bước 3: schema Supabase
-- Chạy toàn bộ file này trong Supabase Dashboard → SQL Editor → Run.
-- An toàn để chạy lại (dùng IF NOT EXISTS / DROP POLICY IF EXISTS).
-- =====================================================================

-- Bật extension sinh UUID (thường đã bật sẵn trên Supabase, nhưng để chắc chắn)
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Bảng phiếu thu
-- ---------------------------------------------------------------------
create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  amount bigint not null check (amount > 0), -- đơn vị: đồng
  entry_date date not null default current_date,
  category text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Bảng phiếu chi (cấu trúc giống receipts)
-- ---------------------------------------------------------------------
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  amount bigint not null check (amount > 0), -- đơn vị: đồng
  entry_date date not null default current_date,
  category text,
  created_at timestamptz not null default now()
);

-- Index hỗ trợ sắp xếp theo ngày mới nhất (đúng cách app đang truy vấn)
create index if not exists receipts_entry_date_idx on public.receipts (entry_date desc, created_at desc);
create index if not exists expenses_entry_date_idx on public.expenses (entry_date desc, created_at desc);

-- ---------------------------------------------------------------------
-- Row Level Security
--
-- ⚠️ App này dùng NỘI BỘ, một người dùng, KHÔNG có đăng nhập — nên mở
-- quyền SELECT/INSERT/DELETE cho vai trò "anon" (ẩn danh, dùng anon key
-- ở phía trình duyệt). Đây là lựa chọn CHẤP NHẬN ĐƯỢC cho quy mô/ mục
-- đích hiện tại, nhưng đồng nghĩa: bất kỳ ai có anon key (public, nằm
-- trong bundle JS phía client) đều có thể đọc/ghi/xoá dữ liệu.
-- Nếu sau này cần bảo mật hơn (nhiều người dùng, dữ liệu nhạy cảm hơn),
-- hãy thêm Supabase Auth (đăng nhập) và đổi policy theo auth.uid().
-- ---------------------------------------------------------------------

alter table public.receipts enable row level security;
alter table public.expenses enable row level security;

drop policy if exists "anon can select receipts" on public.receipts;
create policy "anon can select receipts"
  on public.receipts for select
  to anon
  using (true);

drop policy if exists "anon can insert receipts" on public.receipts;
create policy "anon can insert receipts"
  on public.receipts for insert
  to anon
  with check (true);

drop policy if exists "anon can delete receipts" on public.receipts;
create policy "anon can delete receipts"
  on public.receipts for delete
  to anon
  using (true);

drop policy if exists "anon can select expenses" on public.expenses;
create policy "anon can select expenses"
  on public.expenses for select
  to anon
  using (true);

drop policy if exists "anon can insert expenses" on public.expenses;
create policy "anon can insert expenses"
  on public.expenses for insert
  to anon
  with check (true);

drop policy if exists "anon can delete expenses" on public.expenses;
create policy "anon can delete expenses"
  on public.expenses for delete
  to anon
  using (true);
