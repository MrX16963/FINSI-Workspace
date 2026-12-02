-- Adds the engine asset class to assets. Existing stock and etf rows map to equities.
alter table public.assets
  add column asset_class text not null default 'equities'
  constraint assets_asset_class_check check (
    asset_class in ('equities', 'fixed_income', 'cash', 'crypto', 'alternative', 'real_estate')
  );

update public.assets
set asset_class = 'equities'
where asset_type in ('stock', 'etf');
