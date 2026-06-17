-- FaceLab database schema. Run this in the Supabase SQL editor for your project.
-- It creates: a profiles table, a reports table (one row per analysis), row-level
-- security so each user only sees their own data, and a private photo bucket.

-- 1. Profiles (1:1 with auth.users) ---------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles are self-owned"
  on public.profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);

-- Auto-create a profile row when a user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Reports --------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  answers jsonb,          -- questionnaire (age, gender, goal)
  overall int,            -- headline score
  report jsonb,           -- full FullReport payload
  photo_path text         -- path in the 'faces' storage bucket
);
alter table public.reports enable row level security;
create policy "reports are self-owned"
  on public.reports for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists reports_user_created
  on public.reports (user_id, created_at desc);

-- 3. Private photo storage ------------------------------------------------
insert into storage.buckets (id, name, public)
values ('faces', 'faces', false)
on conflict (id) do nothing;

create policy "faces are self-owned"
  on storage.objects for all
  using (bucket_id = 'faces' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'faces' and auth.uid()::text = (storage.foldername(name))[1]);
