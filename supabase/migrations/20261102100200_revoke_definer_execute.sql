-- Security-definer helpers must not be callable through the API roles.
-- Triggers still fire because trigger execution does not depend on EXECUTE grants for the invoking role.
revoke execute on function public.handle_new_user() from anon, authenticated;

-- prune_historical_prices is not defined in the migrations in this repository.
-- Guarded so this migration applies cleanly when the function is absent.
do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'prune_historical_prices'
  ) then
    execute 'revoke execute on function public.prune_historical_prices() from anon, authenticated';
  end if;
end
$$;
