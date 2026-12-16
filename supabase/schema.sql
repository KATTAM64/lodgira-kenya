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

create table if not exists public.listings (
  id uuid primary key,
  owner_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  category text not null,
  property_type text not null default '',
  description text not null,
  county text not null,
  town text not null,
  area text not null default '',
  address text not null default '',
  price bigint not null,
  price_period text not null check (price_period in ('month', 'night')),
  bedrooms integer,
  bathrooms integer,
  size text not null default '',
  amenities jsonb not null default '[]'::jsonb,
  contact_phone text not null,
  whatsapp text not null default '',
  deposit text not null default '',
  payment_method text not null default '',
  conditions text not null default '',
  photos jsonb not null default '[]'::jsonb,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  availability text not null check (availability in ('available', 'rented')),
  created_at bigint not null,
  updated_at bigint not null
);

create index if not exists listings_owner_id_idx on public.listings (owner_id);
create index if not exists listings_status_created_at_idx on public.listings (status, created_at desc);

alter table public.listings enable row level security;
revoke all on public.listings from anon, authenticated;
grant all on public.listings to service_role;

create table if not exists public.messages (
  id uuid primary key,
  listing_id uuid not null,
  from_user_id uuid not null,
  to_user_id uuid not null,
  body text not null,
  created_at bigint not null,
  read_at bigint
);

create index if not exists messages_from_user_created_at_idx on public.messages (from_user_id, created_at desc);
create index if not exists messages_to_user_created_at_idx on public.messages (to_user_id, created_at desc);
create index if not exists messages_listing_id_idx on public.messages (listing_id);

alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant all on public.messages to service_role;

insert into storage.buckets (id, name, public)
values ('listing-photos', 'listing-photos', true)
on conflict (id) do update set public = true;
