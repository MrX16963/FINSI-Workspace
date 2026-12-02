create type public.experience_level as enum ('beginner', 'experienced');
create type public.asset_type as enum ('stock', 'etf');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  experience_level public.experience_level,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  symbol text not null unique check (symbol = upper(symbol) and char_length(symbol) between 1 and 20),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  asset_type public.asset_type not null,
  sector text,
  country text,
  updated_at timestamptz not null default now()
);

create table public.holdings (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  asset_id uuid not null references public.assets(id) on delete restrict,
  quantity numeric(20, 8) not null check (quantity > 0),
  current_price_override numeric(20, 4) check (current_price_override is null or current_price_override > 0),
  updated_at timestamptz not null default now(),
  unique (portfolio_id, asset_id)
);

create index portfolios_user_id_idx on public.portfolios(user_id);
create index holdings_portfolio_id_idx on public.holdings(portfolio_id);
create index holdings_asset_id_idx on public.holdings(asset_id);
create index assets_symbol_idx on public.assets(symbol);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger set_portfolios_updated_at before update on public.portfolios
for each row execute function public.set_updated_at();
create trigger set_assets_updated_at before update on public.assets
for each row execute function public.set_updated_at();
create trigger set_holdings_updated_at before update on public.holdings
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.portfolios enable row level security;
alter table public.assets enable row level security;
alter table public.holdings enable row level security;

create policy "Users read own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "Users update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "Users manage own portfolios" on public.portfolios for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Authenticated users read assets" on public.assets for select to authenticated using (true);

create policy "Users read own holdings" on public.holdings for select to authenticated
using (exists (select 1 from public.portfolios p where p.id = portfolio_id and p.user_id = auth.uid()));
create policy "Users add holdings to own portfolios" on public.holdings for insert to authenticated
with check (exists (select 1 from public.portfolios p where p.id = portfolio_id and p.user_id = auth.uid()));
create policy "Users update own holdings" on public.holdings for update to authenticated
using (exists (select 1 from public.portfolios p where p.id = portfolio_id and p.user_id = auth.uid()))
with check (exists (select 1 from public.portfolios p where p.id = portfolio_id and p.user_id = auth.uid()));
create policy "Users delete own holdings" on public.holdings for delete to authenticated
using (exists (select 1 from public.portfolios p where p.id = portfolio_id and p.user_id = auth.uid()));
