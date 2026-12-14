// Mise à jour automatique des matchs, résultats et classements du CS Sfaxien.
// Lancé toutes les heures par GitHub Actions (.github/workflows/maj-football.yml) :
//   1. lit dans Supabase les journées déjà connues ;
//   2. interroge TheSportsDB seulement pour les journées qui peuvent encore changer
//      (une journée terminée n'est relue qu'une fois par semaine), une requête toutes les 3 s ;
//   3. calcule calendrier, résultats et classements, et les range dans la table football_cache.
// Le site ne fait que lire cette table : les visiteurs n'interrogent jamais TheSportsDB.
//
// Variables d'environnement (secrets GitHub) : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
// Essai sans rien écrire : SIMULATION=1 node scripts/maj-football.mjs
import { API, COMPETITIONS, saisonEnCours, versMatch, terminee, aVenir, resume } from "../lib/football-calc.mjs";

const SIMULATION = process.env.SIMULATION === "1";
const URL_SUPABASE = (process.env.SUPABASE_URL || "").trim().replace(/\/$/, "");
const CLE = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim().replace(/^Bearer\s+/i, "").replace(/^["']|["']$/g, "");
if (!SIMULATION && (!URL_SUPABASE || !CLE)) {
  console.error("SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis (secrets du dépôt GitHub).");
  process.exit(1);
}

const PAUSE = 3000; // entre deux requêtes TheSportsDB
const RELIRE_TERMINEE = 7 * 24 * 3600 * 1000; // une journée terminée est relue une fois par semaine
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- Supabase (API REST, sans dépendance)
const entetes = () => ({
  apikey: CLE,
  // Les anciennes clés (JWT « eyJ… ») vont aussi dans Authorization ; les nouvelles « sb_secret_… » seulement dans apikey.
  ...(CLE.startsWith("eyJ") ? { Authorization: `Bearer ${CLE}` } : {}),
  "Content-Type": "application/json",
});

async function lireCache(saison) {
  if (SIMULATION) return new Map();
  const res = await fetch(`${URL_SUPABASE}/rest/v1/football_cache?select=cle,data,maj&cle=like.journee:*:${saison}:*`, { headers: entetes() });
  if (!res.ok) throw new Error(`Lecture Supabase : HTTP ${res.status} ${await res.text()}`);
  return new Map((await res.json()).map((l) => [l.cle, l]));
}

async function ecrire(lignes) {
  if (SIMULATION || lignes.length === 0) return;
  const res = await fetch(`${URL_SUPABASE}/rest/v1/football_cache?on_conflict=cle`, {
    method: "POST",
    headers: { ...entetes(), Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(lignes.map(({ cle, data }) => ({ cle, data, maj: new Date().toISOString() }))),
  });
  if (!res.ok) throw new Error(`Écriture Supabase : HTTP ${res.status} ${await res.text()}`);
}

// ---- TheSportsDB, en douceur : pause entre les requêtes, attente d'une minute si refus (429)
let requetes = 0;

async function appeler(chemin) {
  for (let essai = 1; essai <= 4; essai++) {
    if (requetes++ > 0) await attendre(PAUSE);
    const res = await fetch(`${API}/${chemin}`, { signal: AbortSignal.timeout(20000) });
    if (res.status === 429) {
      console.log(`  trop de requêtes (429), nouvel essai dans 65 s (${essai}/4)`);
      await attendre(65000);
      continue;
    }
    if (!res.ok) throw new Error(`TheSportsDB : HTTP ${res.status}`);
    return ((await res.json()).events || []).filter(Boolean);
  }
  throw new Error("TheSportsDB refuse toujours les requêtes (429)");
}

// La clé gratuite coupe les réponses à 50 matchs. En Coupe CAF, la journée 1 mélange qualifications et
// phase de groupes et dépasse ce plafond : on la complète jour par jour autour de son match le plus récent.
const PLAFOND = 50;
async function journeeComplete(ligue, n, saison) {
  const matchs = (await appeler(`eventsround.php?id=${ligue}&r=${n}&s=${saison}`)).map(versMatch);
  if (matchs.length < PLAFOND) return matchs;
  const derniere = Math.max(...matchs.map((m) => new Date(m.date).getTime()));
  const vus = new Map(matchs.map((m) => [m.id, m]));
  for (let d = -3; d <= 3; d++) {
    const jour = new Date(derniere + d * 24 * 3600 * 1000).toISOString().slice(0, 10);
    for (const e of await appeler(`eventsday.php?d=${jour}&l=${ligue}`)) {
      if (Number(e.intRound) === n) vus.set(e.idEvent, versMatch(e));
    }
  }
  console.log(`  journée ${n} coupée à ${PLAFOND} matchs : complétée jour par jour (${vus.size} matchs)`);
  return [...vus.values()];
}

// Journées d'une compétition, jusqu'à trois journées entièrement à venir.
async function competition(cle, saison, cache, aEcrire) {
  const { id, journees } = COMPETITIONS[cle];
  const matchs = [];
  let avenir = 0, vides = 0;
  for (let n = 1; n <= journees; n++) {
    const cleCache = `journee:${id}:${saison}:${n}`;
    const connu = cache.get(cleCache);
    let journee;
    if (connu && terminee(connu.data) && Date.now() - new Date(connu.maj).getTime() < RELIRE_TERMINEE) {
      journee = connu.data;
    } else {
      try {
        journee = await journeeComplete(id, n, saison);
      } catch (e) {
        console.error(`  ${cle} J${n} : ${e.message}`);
        return { matchs, complet: false };
      }
      aEcrire.push({ cle: cleCache, data: journee });
      console.log(`  ${cle} J${n} : ${journee.length} matchs, ${journee.filter((m) => m.statut === "fini").length} joués`);
    }
    if (journee.length === 0) {
      if (++vides >= 2) break; // journées pas encore publiées
      continue;
    }
    vides = 0;
    matchs.push(...journee);
    if (aVenir(journee) && ++avenir >= 3) break;
  }
  return { matchs, complet: true };
}

const saison = saisonEnCours();
console.log(`Saison ${saison}${SIMULATION ? " (simulation : rien n'est écrit)" : ""}`);
const cache = await lireCache(saison);
const aEcrire = [];
const ligue = await competition("ligue", saison, cache, aEcrire);
const caf = await competition("caf", saison, cache, aEcrire);
await ecrire(aEcrire); // même incomplètes, les journées récupérées servent au prochain passage

const res = resume({ ligue, caf, saison });
if (!res) {
  console.error("Ligue 1 incomplète : le résumé affiché sur le site n'est pas modifié.");
  process.exit(1);
}
await ecrire([{ cle: "css", data: res }]);
console.log(`${requetes} requêtes TheSportsDB. Ligue 1 : ${res.ligue ? "après la J" + res.ligue.journee : "pas de classement"} ; groupe CAF : ${res.caf ? "ok" : "incomplet"}.`);
console.log(`Prochains : ${res.prochains.map((m) => `${m.dom.nom} - ${m.ext.nom}`).join(" | ")}`);
if (SIMULATION) {
  const css = res.ligue?.table.findIndex((l) => l.id === "139866");
  if (css >= 0) console.log(`CS Sfaxien ${css + 1}e, ${res.ligue.table[css].pts} pts`);
  res.caf?.table.forEach((l, i) => console.log(`  CAF ${i + 1}. ${l.equipe} ${l.pts} pts`));
}
