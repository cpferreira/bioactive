-- Each signed-in user's app data (logbook, custom foods, favorites, targets, preferences) as one document.
create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.user_state enable row level security;
grant select, insert, update, delete on public.user_state to authenticated;
create policy "read own state" on public.user_state for select to authenticated using (auth.uid() = user_id);
create policy "insert own state" on public.user_state for insert to authenticated with check (auth.uid() = user_id);
create policy "update own state" on public.user_state for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own state" on public.user_state for delete to authenticated using (auth.uid() = user_id);

-- Server-side cache of USDA lookups, shared by everyone. Only the food function (service role) uses it.
create table if not exists public.food_cache (
  key text primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.food_cache enable row level security;
