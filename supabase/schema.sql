-- =====================================================================
-- Quản lý Quỹ Trường — Schema Supabase (đến hết Bước 5: bảo mật Auth)
-- Chạy toàn bộ file này trong Supabase Dashboard → SQL Editor → Run.
-- An toàn để chạy lại (dùng IF NOT EXISTS / DROP POLICY IF EXISTS).
-- =====================================================================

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

create index if not exists receipts_entry_date_idx on public.receipts (entry_date desc, created_at desc);
create index if not exists expenses_entry_date_idx on public.expenses (entry_date desc, created_at desc);

-- ---------------------------------------------------------------------
-- Bảng settings (key-value đơn giản) — dùng cho Tồn đầu kỳ (Bước 5)
-- ---------------------------------------------------------------------
create table if not exists public.settings (
  key text primary key,
  value text
);

-- ---------------------------------------------------------------------
-- Row Level Security (Bước 5 — bảo mật bằng Supabase Auth)
--
-- Chính sách cuối cùng cho cả 3 bảng:
--   - SELECT: mở cho MỌI NGƯỜI (kể cả chưa đăng nhập) — app cho xem tự do.
--   - INSERT/UPDATE/DELETE: CHỈ vai trò "authenticated" (đã đăng nhập qua
--     Supabase Auth bằng supabase.auth.signInWithPassword) mới được ghi.
--
-- ⚠️ App dùng 1 tài khoản admin cố định (xem README mục "Đăng nhập"), không
-- có phân quyền nhiều người dùng — bất kỳ ai đăng nhập bằng tài khoản đó
-- đều có toàn quyền ghi. Nếu sau này cần nhiều tài khoản/phân quyền chi
-- tiết hơn, hãy thêm cột chủ sở hữu (created_by/user_id) và đổi các policy
-- INSERT/UPDATE/DELETE bên dưới sang so khớp auth.uid().
-- ---------------------------------------------------------------------

alter table public.receipts enable row level security;
alter table public.expenses enable row level security;
alter table public.settings enable row level security;

-- receipts
drop policy if exists "anon can select receipts" on public.receipts;   -- policy cũ Bước 3, không còn dùng
drop policy if exists "anon can insert receipts" on public.receipts;   -- policy cũ Bước 3, không còn dùng
drop policy if exists "anon can delete receipts" on public.receipts;   -- policy cũ Bước 3, không còn dùng

drop policy if exists "public can select receipts" on public.receipts;
create policy "public can select receipts"
  on public.receipts for select
  to public
  using (true);

drop policy if exists "authenticated can insert receipts" on public.receipts;
create policy "authenticated can insert receipts"
  on public.receipts for insert
  to authenticated
  with check (true);

drop policy if exists "authenticated can update receipts" on public.receipts;
create policy "authenticated can update receipts"
  on public.receipts for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated can delete receipts" on public.receipts;
create policy "authenticated can delete receipts"
  on public.receipts for delete
  to authenticated
  using (true);

-- expenses
drop policy if exists "anon can select expenses" on public.expenses;   -- policy cũ Bước 3, không còn dùng
drop policy if exists "anon can insert expenses" on public.expenses;   -- policy cũ Bước 3, không còn dùng
drop policy if exists "anon can delete expenses" on public.expenses;   -- policy cũ Bước 3, không còn dùng

drop policy if exists "public can select expenses" on public.expenses;
create policy "public can select expenses"
  on public.expenses for select
  to public
  using (true);

drop policy if exists "authenticated can insert expenses" on public.expenses;
create policy "authenticated can insert expenses"
  on public.expenses for insert
  to authenticated
  with check (true);

drop policy if exists "authenticated can update expenses" on public.expenses;
create policy "authenticated can update expenses"
  on public.expenses for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated can delete expenses" on public.expenses;
create policy "authenticated can delete expenses"
  on public.expenses for delete
  to authenticated
  using (true);

-- settings
drop policy if exists "public can select settings" on public.settings;
create policy "public can select settings"
  on public.settings for select
  to public
  using (true);

drop policy if exists "authenticated can insert settings" on public.settings;
create policy "authenticated can insert settings"
  on public.settings for insert
  to authenticated
  with check (true);

drop policy if exists "authenticated can update settings" on public.settings;
create policy "authenticated can update settings"
  on public.settings for update
  to authenticated
  using (true)
  with check (true);
