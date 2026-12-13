create table if not exists participants (
  id text primary key,
  name text not null,
  name_key text not null unique,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
