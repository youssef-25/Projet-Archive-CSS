"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Msg from "../Msg";
import { okMail } from "../../lib/formulaires";
import { ficheHref } from "../../lib/liens";
import { useLang, LEGENDS } from "../../lib/i18n";
import { sendRow, getProduit } from "../../lib/supabase";
import {
  PRESQUE_EPUISE, AVEC_TAILLE, TAILLES, TAILLE_UNIQUE, VISUELS, incliner, redresser,
} from "../../lib/boutique";

// Nom d'une légende dans la langue courante (les clés de LEGENDS sont les noms en français).
const NOMS = new Map(LEGENDS.map(([cle, nom]) => [cle, nom]));
const nomLegende = (cle, lang) => (NOMS.get(cle) || {})[lang] || cle;

// Fiche d'un produit : galerie, réservation (sans paiement) et, pour certains maillots, l'histoire de la saison.
export default function FicheProduit({ id }) {
  const { lang, t } = useLang();
  const a = t.shop;
  const f = t.fiche;
  const [p, setP] = useState(undefined); // undefined = chargement, null = base injoignable, "absent" = inconnu
  const [vue, setVue] = useState(0);
  const [taille, setTaille] = useState("L");
  const [mail, setMail] = useState("");
  const [trap, setTrap] = useState("");
  const [m, setM] = useState(null);

  useEffect(() => {
    let vivant = true;
    getProduit(id).then((d) => { if (vivant) setP(d); });
    return () => { vivant = false; };
  }, [id]);

  if (p === undefined) return <Cadre><p className="note">{a.chargement}</p></Cadre>;
  if (p === null) return <Cadre><p className="note">{a.off}</p></Cadre>;
  if (p === "absent") {
    return (
      <Cadre>
        <h2>{f.absent}</h2>
        <p><Link className="link" href="/boutique">← {f.retour}</Link></p>
      </Cadre>
    );
  }

  const v = VISUELS[p.id] || {};
  const visuels = [p.image_url || v.image, v.dos].filter(Boolean);
  const principal = visuels[Math.min(vue, visuels.length - 1)];
  const avecTaille = AVEC_TAILLE.includes(p.categorie);
  const epuise = p.stock === 0;
  const nomCat = (c) => (a.cats && a.cats[c]) || c;
  const h = v.histoire;

  async function reserver(e) {
    e.preventDefault();
    if (trap) return;
    if (!okMail(mail.trim())) return setM({ text: t.r.eMail });
    const err = await sendRow("reservations", {
      product: p.nom.slice(0, 60),
      size: avecTaille ? taille : TAILLE_UNIQUE,
      price_range: `${p.prix} ${a.dt}`.slice(0, 40),
      email: mail.trim(),
    });
    if (err) return setM({ text: t.err[err] || t.err.send });
    setM({ ok: true, text: t.r.done });
    setMail("");
  }

  return (
    <>
      <Cadre>
        <nav className="fp-ariane" aria-label={f.ariane}>
          <Link href="/">{t.nav.accueil}</Link>
          <span aria-hidden="true"> · </span>
          <Link href="/boutique">{t.nav.boutique}</Link>
          <span aria-hidden="true"> · </span>
          <span>{nomCat(p.categorie)}</span>
          <span aria-hidden="true"> · </span>
          <span aria-current="page">{p.nom}</span>
        </nav>

        <div className="fp-haut">
          {/* Galerie : visuel principal incliné en 3D, vignettes, et emplacements des photos à venir */}
          <div className="fp-galerie">
            <div className={"fp-principal" + (principal ? " ph-3d" : "")}
              onPointerMove={principal ? incliner : undefined} onPointerLeave={principal ? redresser : undefined}>
              {principal ? (
                <div className="incline"><img className="face" src={principal} alt={p.nom} /></div>
              ) : <span className="fp-vide">{a.ph}</span>}
            </div>
            {visuels.length > 1 || (v.aVenir && v.aVenir.length) ? (
              <div className="fp-vignettes">
                {visuels.length > 1 ? visuels.map((src, i) => (
                  <button key={src} type="button" className="fp-vignette" aria-pressed={i === vue}
                    aria-label={i === 0 ? f.vueDevant : f.vueDos} onClick={() => setVue(i)}>
                    <img src={src} alt="" />
                  </button>
                )) : null}
                {(v.aVenir || []).map((k, i) => (
                  <span key={k} className={"fp-avenir" + (i === 0 ? " fort" : "")}>{f[k]}</span>
                ))}
              </div>
            ) : null}
          </div>

          <div className="fp-infos">
            <span className="prod-cat">{nomCat(p.categorie)}</span>
            <h1 className="fp-nom">{p.nom}</h1>
            <div className="prod-bas">
              <strong className="fp-prix">{p.prix} {a.dt}</strong>
              {p.edition_limitee ? <span className="prod-badge">{a.limitee}</span> : null}
            </div>
            {p.description ? <p className="fp-desc">{p.description}</p> : null}
            {v.details ? <p className="fp-desc">{f[v.details]}</p> : null}
            {v.hommage ? <p className="prod-inclus fp-hommage">★ {f[v.hommage]}</p> : null}

            {epuise ? (
              <p className="prod-stock epuise">{a.epuise}</p>
            ) : (
              <form className="fp-form" onSubmit={reserver} noValidate>
                {avecTaille ? (
                  <fieldset className="fp-tailles">
                    <legend>{t.r.size}</legend>
                    {TAILLES.map((x) => (
                      <label key={x} className={"fp-taille" + (taille === x ? " choisie" : "")}>
                        <input type="radio" name="taille" value={x} checked={taille === x} onChange={() => setTaille(x)} />
                        {x}
                      </label>
                    ))}
                  </fieldset>
                ) : (
                  <p className="note fp-unique">{t.r.size} : {t.r.sizeUne}</p>
                )}
                <label htmlFor="fpMail">{t.r.mail}
                  <input id="fpMail" type="email" value={mail} onChange={(e) => setMail(e.target.value)}
                    placeholder="name@example.com" autoComplete="email" />
                </label>
                <input className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap}
                  onChange={(e) => setTrap(e.target.value)} name="website" />
                <button className="btn fp-reserver" type="submit">{a.reserver}</button>
                <Msg m={m} />
                <p className="fp-note">{f.sansPaiement}</p>
              </form>
            )}
            {!epuise && p.stock != null && p.stock <= PRESQUE_EPUISE ? (
              <p className="prod-stock">{a.reste} {p.stock} {a.pieces}</p>
            ) : null}

            <ul className="fp-points">
              {p.edition_limitee ? <li>{f.pointLimitee}</li> : null}
              <li>{f.pointSocios}</li>
              <li>{f.pointReproduction}</li>
            </ul>
          </div>
        </div>
      </Cadre>

      {h ? (
        <section className="fp-histoire" aria-labelledby="fp-histoire-titre"><div className="wrap">
          <span className="kicker">{f.histoire}</span>
          <h2 id="fp-histoire-titre">{f.saison} {h.saison}</h2>
          <div className="fp-histoire-corps">
            {h.portrait ? (
              <figure className="fp-portrait">
                <Link href={ficheHref(h.portrait.legende)}>
                  <img src={h.portrait.photo} alt={nomLegende(h.portrait.legende, lang)} loading="lazy" />
                </Link>
                <figcaption>
                  <Link className="link" href={ficheHref(h.portrait.legende)}>{nomLegende(h.portrait.legende, lang)}</Link>
                  {f.portraitLegende ? `, ${f.portraitLegende} ${h.saison}.` : null}
                </figcaption>
              </figure>
            ) : null}
            <div className="fp-histoire-texte">
              <p>{f[h.texte]}</p>
              {h.effectif ? (
                <p>
                  {f.effectif}{" "}
                  {h.effectif.map((cle, i) => (
                    <span key={cle}>
                      {i > 0 ? (i === h.effectif.length - 1 ? ` ${f.et} ` : ", ") : null}
                      <Link className="link" href={ficheHref(cle)}>{nomLegende(cle, lang)}</Link>
                    </span>
                  ))}.
                </p>
              ) : null}
              {v.dessin ? <p className="fp-note">{f.dessin}</p> : null}
              <p><Link className="link" href="/titres">{f.voirPalmares} →</Link></p>
            </div>
          </div>
        </div></section>
      ) : null}
    </>
  );
}

function Cadre({ children }) {
  return <section className="fiche-produit"><div className="wrap">{children}</div></section>;
}
