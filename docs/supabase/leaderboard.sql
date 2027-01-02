-- Bảng xếp hạng: mỗi tài khoản một dòng. Dán vào SQL Editor của Supabase rồi bấm Run một lần (chạy sau saves.sql).
-- Người đã đăng nhập đọc được mọi dòng, nhưng chỉ tạo và sửa được dòng của mình. Số do trình duyệt gửi lên, máy chủ chưa kiểm được gian lận.
create table public.leaderboard (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  name text not null default '',
  realm integer not null check (realm between 0 and 2000),
  cultivation integer not null check (cultivation between 0 and 1000),
  foundation text check (foundation in ('pham', 'nhan', 'dia', 'thien')),
  foundation_step integer not null default 0 check (foundation_step between 0 and 100),
  power integer not null check (power between 0 and 10000000),
  updated_at timestamptz not null default now()
);

-- Tên lấy từ tài khoản đang đăng nhập. Giờ chỉ đổi khi thành tích đổi, để ai đạt trước đứng trước.
create function public.leaderboard_stamp() returns trigger language plpgsql set search_path = '' as $$
begin
  new.name := coalesce(nullif(split_part(auth.jwt() ->> 'email', '@', 1), ''), new.name);
  if tg_op = 'UPDATE' and new.realm = old.realm and new.power = old.power then
    new.updated_at := old.updated_at;
  else
    new.updated_at := now();
  end if;
  return new;
end $$;
create trigger leaderboard_stamp before insert or update on public.leaderboard for each row execute function public.leaderboard_stamp();

alter table public.leaderboard enable row level security;
create policy "doc bang xep hang" on public.leaderboard for select to authenticated using (true);
create policy "tao dong cua minh" on public.leaderboard for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "sua dong cua minh" on public.leaderboard for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.leaderboard from anon;
grant select, insert, update on public.leaderboard to authenticated;

create view public.leaderboard_ranked with (security_invoker = true) as
  select *,
    rank() over (order by realm desc, power desc)::integer as realm_rank,
    rank() over (order by power desc, realm desc)::integer as power_rank
  from public.leaderboard;
revoke all on public.leaderboard_ranked from anon;
grant select on public.leaderboard_ranked to authenticated;
