"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Msg from "../Msg";
import { okMail } from "../../lib/formulaires";
import { ficheHref } from "../../lib/liens";
import { useLang, PRICES, LEGENDS } from "../../lib/i18n";
import { sendRow, getProduits } from "../../lib/supabase";
import {
  PRESQUE_EPUISE, AVEC_TAILLE, TAILLES, TAILLE_UNIQUE, VISUELS, incliner, redresser, ficheProduitHref,
} from "../../lib/boutique";

// Carte membre recto/verso : une seule image contenant les deux faces, découpées en CSS.
function CarteMembre({ src, face, onRetourner, a }) {
  return (
    <div className={"carte-membre" + (face === "verso" ? " retourne" : "")}
      style={{ "--carte": `url(${src})` }} onClick={onRetourner}>
      <div className="cm-face cm-recto" role="img" aria-label={a.carteRecto} aria-hidden={face === "verso"} />
      <div className="cm-face cm-verso" role="img" aria-label={a.carteVerso} aria-hidden={face !== "verso"} />
    </div>
  );
}

// Fenêtre d'agrandissement commune : fond sombre, bouton ×, Échap pour fermer, visuel incliné en 3D.
// En mode lecture (`format`), pas d'inclinaison : elle rendrait le texte flou.
function Agrandi({ label, fermer, onClose, onRetourner, retournerLabel, carre, format, children }) {
  const bouton = useRef(null);
  useEffect(() => {
    const avantFocus = document.activeElement;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const avant = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    bouton.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = avant;
      avantFocus?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="fiche-fond" onClick={onClose}>
      <div className="zoom-carte" role="dialog" aria-modal="true" aria-label={label}
        onClick={(e) => e.stopPropagation()}>
        <button ref={bouton} className="fiche-fermer" onClick={onClose} aria-label={fermer}>×</button>
        <div className={"zoom-scene" + (carre ? " carre" : "") + (format ? " lecture" : "")}
          style={format ? { "--ratio": format.ratio, "--largeur": format.largeur + "px" } : undefined}
          onPointerMove={format ? undefined : incliner} onPointerLeave={format ? undefined : redresser}>
          <div className="incline">{children}</div>
        </div>
        <div className="zoom-boutons">
          <button type="button" className="ph-bascule" onClick={onRetourner}>↻ {retournerLabel}</button>
        </div>
      </div>
    </div>
  );
}

// La carte en grand, pour lire le verso (les petits textes y sont illisibles à la taille de la vignette).
function CarteZoom({ src, face, onRetourner, onClose, a, fermer }) {
  return (
    <Agrandi label={a.carteZoom} fermer={fermer} onClose={onClose} onRetourner={onRetourner} retournerLabel={a.carteRetourner}>
      <CarteMembre src={src} face={face} onRetourner={onRetourner} a={a} />
    </Agrandi>
  );
}

// Un visuel recto/verso en grand (ex. couverture et quatrième de couverture du Livre d'or).
// Avec `grand`, on affiche des versions recadrées en pleine largeur (on fait défiler pour lire), sinon le visuel carré.
function VisuelZoom({ nom, recto, verso, grand, retourne, onRetourner, onClose, a, fermer }) {
  if (grand) { recto = grand.recto; verso = grand.verso; }
  return (
    <Agrandi label={nom} fermer={fermer} onClose={onClose} onRetourner={onRetourner} carre={!grand} format={grand}
      retournerLabel={retourne ? a.devantVoir : a.dosVoir}>
      <div className={"flip" + (retourne ? " retourne" : "")} onClick={onRetourner}>
        <img className="face" src={recto} alt={retourne ? "" : `${nom} — ${a.devant}`} />
        <img className="face verso" src={verso} alt={retourne ? `${nom} — ${a.dos}` : ""} />
      </div>
    </Agrandi>
  );
}

// Clés des légendes, pour relier un article à la fiche du joueur qu'il évoque.
const CLES_LEGENDES = new Set(LEGENDS.map(([cle]) => cle));

export default function Boutique() {
  const { lang, t } = useLang();
  const a = t.shop;
  const [produits, setProduits] = useState(null);
  const [pret, setPret] = useState(false);
  const [categorie, setCategorie] = useState("tous");
  const [r, setR] = useState({ prod: "", size: "L", price: PRICES[1][0], mail: "", trap: "" });
  const [mr, setMr] = useState(null);
  // id produit -> "recto" ou "verso" quand la carte membre est affichée (absent = visuel du produit)
  const [cartes, setCartes] = useState({});
  const [zoom, setZoom] = useState(null); // id du produit dont la carte membre est affichée en grand
  const fermerZoom = useCallback(() => setZoom(null), []);
  const formulaire = useRef(null);

  // Le catalogue vit dans Supabase : le club peut l'actualiser sans toucher au code.
  useEffect(() => {
    let vivant = true;
    getProduits().then((data) => {
      if (!vivant) return;
      setProduits(data);
      setPret(true);
      if (data && data.length > 0) setR((x) => (x.prod ? x : { ...x, prod: data[0].nom }));
    });
    return () => { vivant = false; };
  }, []);

  const categories = useMemo(() => {
    if (!produits) return [];
    const vues = [];
    produits.forEach((p) => { if (p.categorie && !vues.includes(p.categorie)) vues.push(p.categorie); });
    return vues;
  }, [produits]);

  const visibles = (produits || []).filter((p) => categorie === "tous" || p.categorie === categorie);
  const choisi = (produits || []).find((p) => p.nom === r.prod);
  const taillePertinente = choisi ? AVEC_TAILLE.includes(choisi.categorie) : false;
  const nomCat = (c) => (a.cats && a.cats[c]) || c;

  function reserver(p) {
    setR((x) => ({ ...x, prod: p.nom }));
    setMr(null);
    formulaire.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function submitRes(e) {
    e.preventDefault();
    if (r.trap) return;
    if (!okMail(r.mail.trim())) return setMr({ text: t.r.eMail });
    const err = await sendRow("reservations", {
      product: r.prod,
      size: taillePertinente ? r.size : TAILLE_UNIQUE,
      price_range: r.price,
      email: r.mail.trim(),
    });
    if (err) return setMr({ text: t.err[err] || t.err.send });
    setMr({ ok: true, text: t.r.done });
    setR({ ...r, mail: "" });
  }

  return (
    <section id="boutique"><div className="wrap">
      <h2>{a.title}</h2>
      <p className="lead">{a.lead}</p>

      {!pret ? (
        <p className="note">{a.chargement}</p>
      ) : !produits ? (
        <p className="note">{a.off}</p>
      ) : (
        <>
          <div className="filtres">
            <div className="filtre">
              <div className="filters" role="group">
                <button className="chip" aria-pressed={categorie === "tous"} onClick={() => setCategorie("tous")}>
                  {a.tous} · {produits.length}
                </button>
                {categories.map((c) => (
                  <button key={c} className="chip" aria-pressed={categorie === c} onClick={() => setCategorie(c)}>
                    {nomCat(c)} · {produits.filter((p) => p.categorie === c).length}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="tit-total">
            {visibles.length} {visibles.length > 1 ? a.desArticles : a.unArticle}
          </p>

          {visibles.length === 0 ? (
            <p className="note">{a.vide}</p>
          ) : (
            <div className="grid">
              {visibles.map((p) => {
                const v = VISUELS[p.id] || {};
                const image = p.image_url || v.image;
                // carte : undefined (visuel) | "recto" | "verso" de la carte ; dos : undefined (devant) | "verso" (dos)
                const face = v.carte || v.dos ? cartes[p.id] : undefined;
                const fixer = (f) => setCartes((x) => ({ ...x, [p.id]: f }));
                const retournerCarte = () => fixer(face === "verso" ? "recto" : "verso");
                const tournerMaillot = () => fixer(face ? undefined : "verso");
                return (
                <div className="fiche prod" key={p.id}>
                  {/* Toute photo produit s'incline en 3D ; celles qui ont un verso se retournent en plus */}
                  <div className={"ph" + (image ? " ph-3d" : "")}
                    onPointerMove={image ? incliner : undefined}
                    onPointerLeave={image ? redresser : undefined}>
                    {!image ? a.ph : (
                      <div className="incline">
                        {v.carte ? (
                          <div className={"flip" + (face ? " retourne" : "")}>
                            <img className="face" src={image} alt={face ? "" : p.nom} loading="lazy"
                              onClick={() => fixer("recto")} />
                            {/* Dos du visuel : la carte membre, qui se retourne à son tour */}
                            <div className="face verso face-carte" aria-hidden={!face}>
                              <CarteMembre src={v.carte} face={face} onRetourner={retournerCarte} a={a} />
                            </div>
                          </div>
                        ) : v.dos ? (
                          // Maillot : le devant pivote d'un demi-tour pour montrer le dos
                          <div className={"flip" + (face ? " retourne" : "")} onClick={tournerMaillot}>
                            <img className="face" src={image} alt={face ? "" : `${p.nom} — ${a.devant}`} loading="lazy" />
                            <img className="face verso" src={v.dos} alt={face ? `${p.nom} — ${a.dos}` : ""} loading="lazy" />
                          </div>
                        ) : (
                          <img className="face" src={image} alt={p.nom} loading="lazy" />
                        )}
                      </div>
                    )}
                    {v.carte ? (
                      <div className="ph-boutons">
                        {!face ? (
                          <button type="button" className="ph-bascule" onClick={() => fixer("recto")}>{a.carteVoir}</button>
                        ) : (
                          <>
                            <button type="button" className="ph-bascule" onClick={retournerCarte}>↻ {a.carteRetourner}</button>
                            <button type="button" className="ph-bascule" onClick={() => setZoom(p.id)}>⤢ {a.carteAgrandir}</button>
                            <button type="button" className="ph-bascule discret" onClick={() => fixer(undefined)}>{a.carteRetour}</button>
                          </>
                        )}
                      </div>
                    ) : v.dos ? (
                      <div className="ph-boutons">
                        <button type="button" className="ph-bascule" aria-pressed={!!face} onClick={tournerMaillot}>
                          ↻ {face ? a.devantVoir : a.dosVoir}
                        </button>
                        {v.agrandir ? (
                          <button type="button" className="ph-bascule" onClick={() => setZoom(p.id)}>⤢ {a.carteAgrandir}</button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <span className="prod-cat">{nomCat(p.categorie)}</span>
                  <h3><Link className="prod-titre" href={ficheProduitHref(p.id)}>{p.nom}</Link></h3>
                  {p.description ? <p>{p.description}</p> : null}
                  {v.carte ? <p className="prod-inclus">✦ {a.carteIncluse}</p> : null}
                  <div className="prod-bas">
                    <strong className="prod-prix">{p.prix} {a.dt}</strong>
                    {p.edition_limitee ? <span className="prod-badge">{a.limitee}</span> : null}
                  </div>
                  {p.stock === 0 ? (
                    <span className="prod-stock epuise">{a.epuise}</span>
                  ) : p.stock != null && p.stock <= PRESQUE_EPUISE ? (
                    <span className="prod-stock">{a.reste} {p.stock} {a.pieces}</span>
                  ) : null}
                  {p.legende_associee && CLES_LEGENDES.has(p.legende_associee) ? (
                    <Link className="link" href={ficheHref(p.legende_associee)}>
                      {a.legende} {p.legende_associee} →
                    </Link>
                  ) : null}
                  {p.stock !== 0 ? (
                    <button className="link" type="button" onClick={() => reserver(p)}>{a.reserver} →</button>
                  ) : null}
                  <Link className="link prod-fiche" href={ficheProduitHref(p.id)}>{a.voirFiche} →</Link>
                </div>
                );
              })}
            </div>
          )}

          {zoom && VISUELS[zoom]?.carte ? (
            <CarteZoom src={VISUELS[zoom].carte} face={cartes[zoom] || "recto"} a={a} fermer={t.leg.close}
              onClose={fermerZoom}
              onRetourner={() => setCartes((x) => ({ ...x, [zoom]: x[zoom] === "verso" ? "recto" : "verso" }))} />
          ) : zoom && VISUELS[zoom]?.dos ? (
            <VisuelZoom nom={(produits.find((x) => x.id === zoom) || {}).nom || ""} a={a} fermer={t.leg.close}
              recto={(produits.find((x) => x.id === zoom) || {}).image_url || VISUELS[zoom].image} verso={VISUELS[zoom].dos}
              grand={VISUELS[zoom].grand}
              retourne={!!cartes[zoom]} onClose={fermerZoom}
              onRetourner={() => setCartes((x) => ({ ...x, [zoom]: x[zoom] ? undefined : "verso" }))} />
          ) : null}

          <form ref={formulaire} onSubmit={submitRes} style={{ marginTop: 40, maxWidth: 640 }} noValidate>
            <h3>{t.r.title}</h3>
            <label htmlFor="rProd">{t.r.prod}
              <select id="rProd" value={r.prod} onChange={(e) => setR({ ...r, prod: e.target.value })}>
                {produits.map((p) => <option key={p.id} value={p.nom}>{p.nom} — {p.prix} {a.dt}</option>)}
              </select></label>
            {taillePertinente ? (
              <label htmlFor="rSize">{t.r.size}
                <select id="rSize" value={r.size} onChange={(e) => setR({ ...r, size: e.target.value })}>
                  {TAILLES.map((x) => <option key={x}>{x}</option>)}</select></label>
            ) : (
              <p className="note" style={{ margin: 0 }}>{t.r.size} : {t.r.sizeUne}</p>
            )}
            <div>
              <div style={{ fontSize: 13, color: "var(--mute)", marginBottom: 8 }}>{t.r.price}</div>
              <div className="opts">
                {PRICES.map(([v, l]) => (
                  <label key={v}><input type="radio" name="price" checked={r.price === v} onChange={() => setR({ ...r, price: v })} /> {l[lang]}</label>
                ))}
              </div>
            </div>
            <label htmlFor="rMail">{t.r.mail}
              <input id="rMail" type="email" value={r.mail} onChange={(e) => setR({ ...r, mail: e.target.value })} placeholder="name@example.com" /></label>
            <input className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" value={r.trap} onChange={(e) => setR({ ...r, trap: e.target.value })} name="website" />
            <button className="btn" type="submit">{t.r.send}</button>
            <Msg m={mr} />
          </form>
        </>
      )}
    </div></section>
  );
}
