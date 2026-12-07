"use client";
import { useEffect, useState } from "react";
import { useLang } from "../../lib/i18n";
import { BILLETTERIE_OFFICIELLE, STADE, MATCHS } from "../../lib/billetterie";

const LOCALES = { fr: "fr-FR", en: "en-GB", ar: "ar-TN" };

// Billetterie : renvoie vers la plateforme officielle du club ; rien n'est vendu ici.
export default function Billetterie() {
  const { lang, t } = useLang();
  const b = t.billet;
  // Les matchs passés sont masqués ; le tri se fait après le chargement pour éviter un écart serveur / navigateur.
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
      </div>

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
