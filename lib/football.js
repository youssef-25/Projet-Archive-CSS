// Matchs, résultats et classements du CS Sfaxien affichés sur la page Billetterie.
// Ils sont calculés toutes les heures par GitHub Actions (scripts/maj-football.mjs) à partir de
// TheSportsDB, puis rangés dans la table Supabase football_cache (ligne « css »).
// Le site ne fait que lire cette ligne : les visiteurs n'interrogent jamais TheSportsDB.
// Retourne null si la table est vide ou injoignable : la page garde alors la liste écrite à la main
// (lib/billetterie.js).
import { supabase } from "./supabase";
import { prochainsMatchs } from "./football-calc.mjs";

// Au-delà, les données sont jugées trop anciennes (mise à jour arrêtée) et ne sont plus affichées.
const PERIME = 4 * 24 * 3600 * 1000;

export async function getFootball() {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.from("football_cache").select("data, maj").eq("cle", "css").maybeSingle();
    if (error || !data?.data) return null;
    if (Date.now() - new Date(data.maj).getTime() > PERIME) return null;
    const foot = data.data;
    // Entre deux mises à jour, un match qui vient de se jouer ne doit plus apparaître « à venir ».
    return { ...foot, prochains: prochainsMatchs(foot.prochains).slice(0, 6) };
  } catch {
    return null;
  }
}
