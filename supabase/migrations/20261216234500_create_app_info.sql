-- GPW-192: one row with the deployed version, readable by anyone through the REST API.
create table public.app_info (
  id          smallint primary key default 1 check (id = 1),
  app         text not null default 'cloud-platforms-practice',
  platform    text not null default 'Supabase',
  environment text not null default 'unset' check (environment in ('unset', 'qa', 'production')),
  version     text not null,
  updated_at  timestamptz not null default now()
);

insert into public.app_info (version) values ('1.0.0');

-- Read only: the public key can read the row and cannot change it.
alter table public.app_info enable row level security;
revoke all on public.app_info from anon, authenticated;
grant select on public.app_info to anon, authenticated;
create policy "Anyone can read the version" on public.app_info
  for select to anon, authenticated using (true);
