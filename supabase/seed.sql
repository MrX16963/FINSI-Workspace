-- Local development only. Do not apply this file to production.
insert into public.assets (symbol, name, asset_type, sector, country)
values
  ('AAPL', 'Apple Inc.', 'stock', 'Technology', 'US'),
  ('MSFT', 'Microsoft Corporation', 'stock', 'Technology', 'US'),
  ('VTI', 'Vanguard Total Stock Market ETF', 'etf', null, 'US'),
  ('VXUS', 'Vanguard Total International Stock ETF', 'etf', null, 'US')
on conflict (symbol) do update set
  name = excluded.name,
  asset_type = excluded.asset_type,
  sector = excluded.sector,
  country = excluded.country;
