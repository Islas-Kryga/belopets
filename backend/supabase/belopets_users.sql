-- Belopets en Supabase: una fila por persona con su dinero virtual.
-- La lee y la guarda backend/src/features/cloud/cloudSession.ts con el token
-- de quien entró; RLS hace que cada quien solo vea y cambie la suya.
create table if not exists public.belopets_users (
    id uuid primary key references auth.users (id) on delete cascade,
    data jsonb not null,
    updated_at timestamptz not null default now()
);

alter table public.belopets_users enable row level security;

create policy "leer mi cuenta" on public.belopets_users
    for select to authenticated using ((select auth.uid()) = id);

create policy "crear mi cuenta" on public.belopets_users
    for insert to authenticated with check ((select auth.uid()) = id);

create policy "guardar mi cuenta" on public.belopets_users
    for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
