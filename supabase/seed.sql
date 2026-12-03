-- Local development only. Do not apply this file to production.
insert into public.assets (symbol, name, asset_type, asset_class, sector, country, currency)
values
  ('AAPL', 'Apple Inc.', 'stock', 'equities', 'Technology', 'US', 'USD'),
  ('MSFT', 'Microsoft Corporation', 'stock', 'equities', 'Technology', 'US', 'USD'),
  ('VTI', 'Vanguard Total Stock Market ETF', 'etf', 'equities', null, 'US', 'USD'),
  ('VXUS', 'Vanguard Total International Stock ETF', 'etf', 'equities', null, 'US', 'USD')
on conflict (symbol) do update set
  name = excluded.name,
  asset_type = excluded.asset_type,
  asset_class = excluded.asset_class,
  sector = excluded.sector,
  country = excluded.country,
  currency = excluded.currency;
