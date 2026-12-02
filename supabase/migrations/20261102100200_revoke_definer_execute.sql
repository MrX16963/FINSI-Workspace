-- Security-definer helpers must not be callable through the API roles.
-- Triggers still fire because trigger execution does not depend on EXECUTE grants for the invoking role.
revoke execute on function public.handle_new_user() from anon, authenticated;

-- prune_historical_prices may exist with several argument lists (overloads), so revoke from every
-- overload found in pg_proc. When the function is absent the loop body never runs and the migration
-- still applies cleanly.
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
