-- ============================================================================
-- FINSI — Initial schema (fresh start)
-- Supports MVP metrics #1–#10:
--   Total Value, Health Score, Diversification, Concentration, Sector Exposure,
--   Asset Class Allocation, Volatility, Max Drawdown, Risk Score, Insights.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ENUM TYPES
-- ----------------------------------------------------------------------------

create type public.asset_type as enum (
  'stock', 'etf', 'fund', 'bond', 'crypto', 'cash', 'other'
);

-- Drives metric #6 (Asset Class Allocation) — matches the Equities / Fixed
-- Income / Cash / Crypto breakdown shown in the dashboard design.
create type public.asset_class as enum (
  'equities', 'fixed_income', 'cash', 'crypto', 'alternative', 'real_estate'
);

-- ----------------------------------------------------------------------------
-- 2. PROFILES — one row per authenticated user
-- ----------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(btrim(display_name)) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. PORTFOLIOS
-- ----------------------------------------------------------------------------

create table public.portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index portfolios_user_id_idx on public.portfolios(user_id);

-- ----------------------------------------------------------------------------
-- 4. ASSETS — shared catalog, not owned by any single user
-- ----------------------------------------------------------------------------

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  symbol text not null unique check (symbol = upper(symbol) and char_length(symbol) between 1 and 20),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  asset_type public.asset_type not null,
  asset_class public.asset_class not null,
  sector text,
  country text,
  currency text not null default 'USD' check (char_length(currency) = 3),
  updated_at timestamptz not null default now()
);

create index assets_symbol_idx on public.assets(symbol);
create index assets_asset_class_idx on public.assets(asset_class);

-- ----------------------------------------------------------------------------
-- 5. HOLDINGS
-- ----------------------------------------------------------------------------

create table public.holdings (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  asset_id uuid not null references public.assets(id) on delete restrict,
  quantity numeric(20, 8) not null check (quantity > 0),
  current_price_override numeric(20, 4) check (current_price_override is null or current_price_override > 0),
  updated_at timestamptz not null default now(),
  unique (portfolio_id, asset_id)
);

create index holdings_portfolio_id_idx on public.holdings(portfolio_id);
create index holdings_asset_id_idx on public.holdings(asset_id);

-- ----------------------------------------------------------------------------
-- 6. PORTFOLIO VALUE SNAPSHOTS — the foundation for Volatility, Max Drawdown,
--    and Risk Score (#7, #8, #9). One row per portfolio per day.
-- ----------------------------------------------------------------------------

create table public.portfolio_value_snapshots (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  recorded_at date not null default current_date,
  total_value numeric(20, 4) not null check (total_value >= 0),
  health_score numeric(5, 2),
  diversification_score numeric(5, 2),
  concentration_score numeric(5, 2),
  created_at timestamptz not null default now(),
  unique (portfolio_id, recorded_at)
);

create index snapshots_portfolio_date_idx
  on public.portfolio_value_snapshots(portfolio_id, recorded_at desc);

-- ----------------------------------------------------------------------------
-- 7. updated_at TRIGGER (shared helper, reused across tables)
-- ----------------------------------------------------------------------------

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

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger set_portfolios_updated_at
  before update on public.portfolios
  for each row execute function public.set_updated_at();

create trigger set_assets_updated_at
  before update on public.assets
  for each row execute function public.set_updated_at();

create trigger set_holdings_updated_at
  before update on public.holdings
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 8. ROW LEVEL SECURITY — every table a user can reach is locked to their
--    own data. This is the part that must never be skipped or "added later".
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.portfolios enable row level security;
alter table public.assets enable row level security;
alter table public.holdings enable row level security;
alter table public.portfolio_value_snapshots enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles
  for insert with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid());

create policy "portfolios_select_own" on public.portfolios
  for select using (user_id = auth.uid());
create policy "portfolios_insert_own" on public.portfolios
  for insert with check (user_id = auth.uid());
create policy "portfolios_update_own" on public.portfolios
  for update using (user_id = auth.uid());
create policy "portfolios_delete_own" on public.portfolios
  for delete using (user_id = auth.uid());

create policy "assets_select_authenticated" on public.assets
  for select using (auth.role() = 'authenticated');

create policy "holdings_select_own" on public.holdings
  for select using (
    exists (
      select 1 from public.portfolios
      where portfolios.id = holdings.portfolio_id
        and portfolios.user_id = auth.uid()
    )
  );
create policy "holdings_insert_own" on public.holdings
  for insert with check (
    exists (
      select 1 from public.portfolios
      where portfolios.id = holdings.portfolio_id
        and portfolios.user_id = auth.uid()
    )
  );
create policy "holdings_update_own" on public.holdings
  for update using (
    exists (
      select 1 from public.portfolios
      where portfolios.id = holdings.portfolio_id
        and portfolios.user_id = auth.uid()
    )
  );
create policy "holdings_delete_own" on public.holdings
  for delete using (
    exists (
      select 1 from public.portfolios
      where portfolios.id = holdings.portfolio_id
        and portfolios.user_id = auth.uid()
    )
  );

create policy "snapshots_select_own" on public.portfolio_value_snapshots
  for select using (
    exists (
      select 1 from public.portfolios
      where portfolios.id = portfolio_value_snapshots.portfolio_id
        and portfolios.user_id = auth.uid()
    )
  );
create policy "snapshots_insert_own" on public.portfolio_value_snapshots
  for insert with check (
    exists (
      select 1 from public.portfolios
      where portfolios.id = portfolio_value_snapshots.portfolio_id
        and portfolios.user_id = auth.uid()
    )
  );
create policy "snapshots_update_own" on public.portfolio_value_snapshots
  for update using (
    exists (
      select 1 from public.portfolios
      where portfolios.id = portfolio_value_snapshots.portfolio_id
        and portfolios.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.portfolios
      where portfolios.id = portfolio_value_snapshots.portfolio_id
        and portfolios.user_id = auth.uid()
    )
  );

-- Security-definer helpers must not be callable through the API roles.
-- Triggers still fire because trigger execution does not depend on EXECUTE grants for the invoking role.
revoke execute on function public.handle_new_user() from anon, authenticated;

-- Revoke from every overload found in pg_proc. The loop body never runs if the
-- historical-prices helper does not exist, so the migration remains self-contained.
do $$
declare
  fn record;
begin
  for fn in
    select p.oid, p.proname
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'prune_historical_prices'
  loop
    execute format(
      'revoke execute on function public.%I(%s) from anon, authenticated',
      fn.proname,
      pg_get_function_identity_arguments(fn.oid)
    );
  end loop;
end
$$;
