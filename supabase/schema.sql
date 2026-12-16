create table if not exists public.users (
  id uuid primary key,
  name text not null,
  email text not null unique,
  phone text not null,
  password_hash text not null,
  role text not null check (role in ('user', 'admin')),
  suspended boolean not null default false,
  created_at bigint not null
);

alter table public.users enable row level security;
revoke all on public.users from anon, authenticated;
grant all on public.users to service_role;
