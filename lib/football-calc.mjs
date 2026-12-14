// Calculs partagés entre le script de mise à jour (scripts/maj-football.mjs, lancé par GitHub Actions)
// et le site (lib/football.js). Aucune dépendance : ce fichier tourne aussi bien dans Node que dans Next.js.
//
// Source : TheSportsDB (https://www.thesportsdb.com), clé gratuite publique. Elle ne renvoie qu'un match
// par équipe et coupe les classements, mais donne chaque journée en entier : on récupère donc les journées
// une par une et on calcule soi-même les classements (vérifié le 13/12/2026 : identique au classement
// officiel de la Ligue 1).

export const API = "https://www.thesportsdb.com/api/v1/json/123";
export const CSS_ID = "139866"; // CS Sfaxien

export const COMPETITIONS = {
  ligue: { id: "4828", journees: 30 }, // Ligue 1 tunisienne : 16 équipes, 30 journées
  caf: { id: "5057", journees: 6 }, // Coupe de la Confédération CAF : phase de groupes, 6 journées
};

const FINIS = new Set(["FT", "AET", "PEN", "AWD", "WO", "Match Finished", "Match Finished After Extra Time", "Match Finished After Penalty"]);
const ANNULES = new Set(["CANC", "ABD", "Match Cancelled", "Match Abandoned"]);

// Saison sportive en cours : elle commence en juillet ("2026-2027").
export function saisonEnCours(d = new Date()) {
  const y = d.getUTCFullYear();
  return d.getUTCMonth() >= 6 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

// Un match de TheSportsDB, réduit à ce qu'affiche le site.
export function versMatch(e) {
  const heureConnue = Boolean(e.strTime && e.strTime !== "00:00:00");
  // TheSportsDB donne les heures en UTC.
  const date = e.strTimestamp
    ? e.strTimestamp.replace(/(\+00:00|Z)?$/, "Z")
    : e.dateEvent ? `${e.dateEvent}T${heureConnue ? e.strTime : "12:00:00"}Z` : null;
  const score = (s) => (s === null || s === undefined || s === "" ? null : Number(s));
  const butsDom = score(e.intHomeScore), butsExt = score(e.intAwayScore);
  let statut = FINIS.has(e.strStatus) ? "fini" : ANNULES.has(e.strStatus) ? "annule" : e.strStatus === "PST" || e.strPostponed === "yes" ? "reporte" : "avenir";
  if (statut === "fini" && (butsDom === null || butsExt === null)) statut = "avenir";
  return {
    id: e.idEvent,
    date,
    heureConnue,
    journee: Number(e.intRound) || null,
    dom: { id: e.idHomeTeam, nom: e.strHomeTeam },
    ext: { id: e.idAwayTeam, nom: e.strAwayTeam },
    butsDom,
    butsExt,
    statut,
    lieu: e.strVenue || null,
  };
}

// Une journée est terminée quand tous ses matchs sont joués (ou annulés).
export const terminee = (matchs) => matchs.length > 0 && matchs.every((m) => m.statut === "fini" || m.statut === "annule");

// Journée entièrement à venir : sert à savoir quand arrêter de chercher plus loin dans le calendrier.
export const aVenir = (matchs, maintenant = Date.now()) =>
  matchs.length > 0 && matchs.every((m) => m.statut !== "fini" && m.date && new Date(m.date).getTime() > maintenant);

// Classement calculé à partir des résultats : points, puis différence de buts, puis buts marqués.
// `equipes` (facultatif) : ne garder que ces équipes et les matchs entre elles (groupe CAF).
export function classement(matchs, equipes = null) {
  const lignes = new Map();
  const ligne = (eq) => {
    if (!lignes.has(eq.id)) lignes.set(eq.id, { id: eq.id, equipe: eq.nom, j: 0, g: 0, n: 0, p: 0, bp: 0, bc: 0, pts: 0, forme: [] });
    return lignes.get(eq.id);
  };
  if (equipes) matchs.forEach((m) => [m.dom, m.ext].forEach((eq) => equipes.has(eq.id) && ligne(eq)));
  const joues = matchs
    .filter((m) => m.statut === "fini" && (!equipes || (equipes.has(m.dom.id) && equipes.has(m.ext.id))))
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  for (const m of joues) {
    const d = ligne(m.dom), e = ligne(m.ext);
    d.j++; e.j++;
    d.bp += m.butsDom; d.bc += m.butsExt; e.bp += m.butsExt; e.bc += m.butsDom;
    if (m.butsDom > m.butsExt) { d.g++; e.p++; d.pts += 3; d.forme.push("V"); e.forme.push("D"); }
    else if (m.butsDom < m.butsExt) { e.g++; d.p++; e.pts += 3; e.forme.push("V"); d.forme.push("D"); }
    else { d.n++; e.n++; d.pts++; e.pts++; d.forme.push("N"); e.forme.push("N"); }
  }
  return [...lignes.values()]
    .map((l) => ({ ...l, forme: l.forme.slice(-5) }))
    .sort((a, b) => b.pts - a.pts || b.bp - b.bc - (a.bp - a.bc) || b.bp - a.bp || a.equipe.localeCompare(b.equipe));
}

const avecCSS = (m) => m.dom.id === CSS_ID || m.ext.id === CSS_ID;

// Coupe CAF : TheSportsDB numérote aussi 1 et 2 les tours de qualification (septembre-octobre).
// Pour chaque journée, on ne garde que les matchs joués à moins de 10 jours du plus récent : la phase de groupes.
export function phaseDeGroupes(matchs) {
  const derniere = new Map();
  for (const m of matchs) {
    const t = new Date(m.date).getTime();
    if (!(derniere.get(m.journee) >= t)) derniere.set(m.journee, t);
  }
  return matchs.filter((m) => derniere.get(m.journee) - new Date(m.date).getTime() <= 10 * 24 * 3600 * 1000);
}

// Prochains matchs encore à jouer (un match commencé il y a moins de 3 h reste affiché).
export const prochainsMatchs = (matchs, maintenant = Date.now()) =>
  matchs
    .filter((m) => m.statut !== "fini" && m.statut !== "annule" && (!m.date || new Date(m.date).getTime() > maintenant - 3 * 3600 * 1000))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

// Tout ce qu'affiche la page Billetterie, à partir des journées récupérées.
// `ligue` et `caf` : { matchs, complet } ; un classement auquel il manque une journée n'est jamais produit.
export function resume({ ligue, caf, saison, maintenant = Date.now() }) {
  if (!ligue.complet || ligue.matchs.length === 0) return null;
  caf = { ...caf, matchs: phaseDeGroupes(caf.matchs) };
  const tous = [...ligue.matchs.map((m) => ({ ...m, comp: "ligue" })), ...(caf.complet ? caf.matchs.map((m) => ({ ...m, comp: "caf" })) : [])];
  const css = tous.filter(avecCSS);

  const journeeJouee = Math.max(0, ...ligue.matchs.filter((m) => m.statut === "fini").map((m) => m.journee || 0));
  const tableLigue = journeeJouee > 0 ? classement(ligue.matchs) : null;

  // Groupe CAF du CSS : le CSS et les équipes qu'il affronte en phase de groupes.
  const groupe = new Set([CSS_ID]);
  caf.matchs.filter(avecCSS).forEach((m) => groupe.add(m.dom.id === CSS_ID ? m.ext.id : m.dom.id));
  const tableCaf = caf.complet && groupe.size === 4 ? classement(caf.matchs, groupe) : null;

  return {
    saison,
    majLe: new Date(maintenant).toISOString(),
    prochains: prochainsMatchs(css, maintenant).slice(0, 8),
    resultats: css.filter((m) => m.statut === "fini").sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5),
    ligue: tableLigue ? { journee: journeeJouee, table: tableLigue } : null,
    caf: tableCaf ? { table: tableCaf } : null,
  };
}
