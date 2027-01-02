-- Bảng giữ ô lưu online: mỗi tài khoản một dòng chứa cả ba ô. Dán vào SQL Editor của Supabase rồi bấm Run một lần.
-- Phân quyền theo từng người (RLS): mỗi tài khoản chỉ đọc, tạo và sửa được dòng của chính mình.
create table public.saves (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null check (octet_length(data::text) < 524288),
  revision integer not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;
create policy "doc ban cua minh" on public.saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "tao ban cua minh" on public.saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "sua ban cua minh" on public.saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.saves from anon;
grant select, insert, update on public.saves to authenticated;
