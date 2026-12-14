-- Matchs, résultats et classements du CS Sfaxien (page Billetterie).
-- À exécuter une fois : Supabase > SQL Editor > New query > coller ce fichier > Run.
--
-- La table est remplie toutes les heures par GitHub Actions (scripts/maj-football.mjs) avec la clé
-- service_role, qui passe outre les règles ci-dessous. Le site et les visiteurs ne peuvent que la lire.

create table if not exists public.football_cache (
  cle  text primary key,            -- "css" (résumé affiché) ou "journee:<ligue>:<saison>:<n>"
  data jsonb not null,
  maj  timestamptz not null default now()
);

alter table public.football_cache enable row level security;

drop policy if exists "lecture publique" on public.football_cache;
create policy "lecture publique" on public.football_cache for select to anon, authenticated using (true);

grant select on public.football_cache to anon, authenticated;
