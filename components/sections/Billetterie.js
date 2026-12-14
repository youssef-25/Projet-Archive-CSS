"use client";
import { useEffect, useState } from "react";
import { useLang } from "../../lib/i18n";
import { BILLETTERIE_OFFICIELLE, STADE, MATCHS } from "../../lib/billetterie";

const LOCALES = { fr: "fr-FR", en: "en-GB", ar: "ar-TN" };
const CSS_ID = "139866"; // identifiant du CS Sfaxien sur TheSportsDB (voir lib/football.js)
const FUSEAU = "Africa/Tunis"; // heures affichées à l'heure de Tunisie, sur le serveur comme dans le navigateur

// Billetterie : renvoie vers la plateforme officielle du club ; rien n'est vendu ici.
// `foot` (lib/football.js) : calendrier, résultats et classements mis à jour automatiquement ;
// null si l'API n'a rien donné : on affiche alors la liste des matchs écrite à la main.
export default function Billetterie({ foot }) {
  const { lang, t } = useLang();
  const b = t.billet;
  const f = t.matchs;
  // Liste de secours : les matchs passés sont masqués ; le tri se fait après le chargement pour éviter un écart serveur / navigateur.
  const [aVenir, setAVenir] = useState([]);
  // Un match sans date exacte reste affiché jusqu'à la fin de sa fenêtre.
  const fin = (m) => new Date(m.date || m.fenetre.au + "T23:59").getTime();
  const debut = (m) => new Date(m.date || m.fenetre.du).getTime();
  useEffect(() => {
    const maintenant = Date.now();
    setAVenir(MATCHS.filter((m) => fin(m) > maintenant).sort((x, y) => debut(x) - debut(y)));
  }, []);

  const lienExterne = { target: "_blank", rel: "noopener noreferrer" };
  const loc = LOCALES[lang];
  const quand = (m) => {
    if (m.date) return new Date(m.date).toLocaleString(loc, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    const du = new Date(m.fenetre.du + "T12:00"), au = new Date(m.fenetre.au + "T12:00");
    return b.fenetre
      .replace("{du}", du.toLocaleDateString(loc, { day: "numeric" }))
      .replace("{au}", au.toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric" }));
  };

  // ---- Données automatiques
  const quandAuto = (m) =>
    new Date(m.date).toLocaleString(loc, {
      timeZone: FUSEAU, weekday: "long", day: "numeric", month: "long",
      ...(m.heureConnue ? { hour: "2-digit", minute: "2-digit" } : {}),
    });
  const dateCourte = (m) => new Date(m.date).toLocaleDateString(loc, { timeZone: FUSEAU, day: "numeric", month: "short" });
  const compet = (m) => `${m.comp === "caf" ? f.caf : f.ligue}${m.journee ? " · " + f.journee.replace("{n}", m.journee) : ""}`;
  const aDomicile = (m) => m.dom.id === CSS_ID;
  const issue = (m) => {
    const pour = aDomicile(m) ? m.butsDom : m.butsExt, contre = aDomicile(m) ? m.butsExt : m.butsDom;
    return pour > contre ? "V" : pour < contre ? "D" : "N";
  };
  const prochains = foot?.prochains?.length ? foot.prochains : null;

  return (
    <section id="billetterie"><div className="wrap">
      <h2>{b.title}</h2>
      <p className="lead">{b.lead}</p>

      <div className="bil-grille">
        <article className="bil-carte principale">
          <span className="kicker">{b.aboKicker}</span>
          <h3>{b.aboTitre}</h3>
          <p>{b.aboTexte}</p>
          <a className="btn" href={BILLETTERIE_OFFICIELLE.abonnements} {...lienExterne}>
            {b.aboBouton} {BILLETTERIE_OFFICIELLE.nom} ↗
          </a>
        </article>

        {prochains ? (
          <article className="bil-carte">
            <span className="kicker">{f.kicker}</span>
            <h3>{b.matchTitre}</h3>
            <ul className="bil-matchs">
              {prochains.map((m) => (
                <li key={m.id}>
                  <span className="bil-date">
                    {quandAuto(m)}
                    {m.heureConnue ? null : <em className="bil-aconf"> · {f.heureAConf}</em>}
                    {m.statut === "reporte" ? <em className="bil-aconf"> · {f.reporte}</em> : null}
                  </span>
                  <strong>{m.dom.nom} — {m.ext.nom}</strong>
                  <span className="bil-comp">
                    <span className={"bil-lieu" + (aDomicile(m) ? " dom" : "")}>{aDomicile(m) ? f.dom : f.ext}</span>
                    {compet(m)}{m.lieu ? " · " + m.lieu : ""}
                  </span>
                  {aDomicile(m) ? <a className="link" href={BILLETTERIE_OFFICIELLE.url} {...lienExterne}>{b.acheter} ↗</a> : null}
                </li>
              ))}
            </ul>
          </article>
        ) : (
          <article className="bil-carte">
            <span className="kicker">{b.matchKicker}</span>
            <h3>{b.matchTitre}</h3>
            {aVenir.length === 0 ? (
              <>
                <p>{b.matchVide}</p>
                <a className="link" href={BILLETTERIE_OFFICIELLE.url} {...lienExterne}>
                  {b.matchLien} {BILLETTERIE_OFFICIELLE.nom} ↗
                </a>
              </>
            ) : (
              <ul className="bil-matchs">
                {aVenir.map((m) => (
                  <li key={(m.date || m.fenetre.du) + m.adversaire.fr}>
                    <span className="bil-date">{quand(m)}{m.date ? null : <em className="bil-aconf"> · {b.aConfirmer}</em>}</span>
                    <strong>{b.club} — {m.adversaire[lang]}</strong>
                    <span className="bil-comp">{m.competition[lang]} · {STADE[lang]}</span>
                    <a className="link" href={m.lien || BILLETTERIE_OFFICIELLE.url} {...lienExterne}>{b.acheter} ↗</a>
                  </li>
                ))}
              </ul>
            )}
          </article>
        )}
      </div>

      {foot ? (
        <div className="cal-zone">
          <h3 className="cal-titre">{f.resTitre}</h3>
          {foot.resultats.length === 0 ? <p className="cal-note">{f.vide}</p> : (
            <ul className="cal-resultats">
              {foot.resultats.map((m) => (
                <li key={m.id} className={"res-" + issue(m)}>
                  <span className="cal-issue" aria-label={f.issues[issue(m)]}>{f.forme[issue(m)]}</span>
                  <span className="cal-equipes">
                    <span className={aDomicile(m) ? "css" : ""}>{m.dom.nom}</span>
                    <b>{m.butsDom} – {m.butsExt}</b>
                    <span className={aDomicile(m) ? "" : "css"}>{m.ext.nom}</span>
                  </span>
                  <span className="cal-meta">{dateCourte(m)} · {compet(m)}</span>
                </li>
              ))}
            </ul>
          )}

          <h3 className="cal-titre">{f.classTitre}</h3>
          <div className="cal-tables">
            <Tableau titre={foot.ligue ? f.ligueTitre.replace("{n}", foot.ligue.journee) : f.ligue} lignes={foot.ligue?.table} f={f} />
            <Tableau titre={f.cafTitre} lignes={foot.caf?.table} f={f} />
          </div>
          <p className="cal-note">{f.source}</p>
        </div>
      ) : null}

      <div className="bil-infos">
        <div>
          <h3>{b.stadeTitre}</h3>
          <p>{STADE[lang]}. {b.stadeTexte}</p>
        </div>
        <div>
          <h3>{b.conseilTitre}</h3>
          <p>{b.conseilTexte}</p>
        </div>
      </div>

      <p className="note">{b.note}</p>
    </div></section>
  );
}

// Tableau de classement ; la ligne du CS Sfaxien est mise en avant.
function Tableau({ titre, lignes, f }) {
  const c = f.cols;
  return (
    <figure className="cal-table">
      <figcaption>{titre}</figcaption>
      {!lignes ? <p className="cal-note">{f.indispo}</p> : (
        <div className="cal-defile">
          <table>
            <thead>
              <tr>
                <th scope="col">{c.rang}</th><th scope="col" className="eq">{c.equipe}</th>
                <th scope="col">{c.j}</th><th scope="col" className="detail">{c.g}</th><th scope="col" className="detail">{c.n}</th><th scope="col" className="detail">{c.p}</th>
                <th scope="col">{c.diff}</th><th scope="col">{c.pts}</th><th scope="col" className="detail">{c.forme}</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((l, i) => (
                <tr key={l.id} className={l.id === CSS_ID ? "css" : ""}>
                  <td>{i + 1}</td><th scope="row" className="eq">{l.equipe}</th>
                  <td>{l.j}</td><td className="detail">{l.g}</td><td className="detail">{l.n}</td><td className="detail">{l.p}</td>
                  <td>{l.bp - l.bc > 0 ? "+" : ""}{l.bp - l.bc}</td><td className="pts">{l.pts}</td>
                  <td className="detail forme">{l.forme.map((x, k) => <span key={k} className={"res-" + x} title={f.issues[x]}>{f.forme[x]}</span>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
}
