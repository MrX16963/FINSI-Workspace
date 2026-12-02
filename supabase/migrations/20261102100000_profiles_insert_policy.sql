-- Allows a signed-in user to create their own profile row (used by saveProfile upsert).
create policy "profiles insert own"
  on public.profiles
  for insert
  to authenticated
  with check (id = auth.uid());
