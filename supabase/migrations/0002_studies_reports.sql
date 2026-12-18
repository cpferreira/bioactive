-- Cached PubMed study lists per compound + health area (refreshed after 30 days)
create table if not exists public.studies (
  id text primary key,
  result jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.studies enable row level security;

-- Food data issues reported from the app. Anyone with the app can file one; nobody can read them through the API.
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  food_id text not null,
  food_title text,
  issue text not null,
  note text,
  food_snapshot jsonb,
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
grant insert on public.reports to anon;
create policy "anyone can file a report" on public.reports for insert to anon with check (char_length(issue) < 100 and (note is null or char_length(note) < 2000));
