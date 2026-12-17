-- Cache of AI + USDA food analyses, shared across users. Only the edge function (service role) reads/writes it.
create table if not exists public.analyses (
  id text primary key,            -- "<product id>:v<pipeline version>"
  product_id text not null,
  result jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.analyses enable row level security;
