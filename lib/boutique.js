// Réglages et visuels partagés par la boutique (catalogue) et les fiches produit.

// Seuil à partir duquel on annonce au visiteur qu'il reste peu de pièces.
export const PRESQUE_EPUISE = 20;

// Les tailles ne concernent que les vêtements ; un mug n'en a pas.
export const AVEC_TAILLE = ["Maillots"];
export const TAILLES = ["S", "M", "L", "XL", "XXL"];
export const TAILLE_UNIQUE = "Taille unique";

// Lien vers la fiche d'un produit.
export const ficheProduitHref = (id) => "/boutique/" + id;

// Visuels et contenus fournis avec le site pour certains produits (repérés par leur id Supabase).
// - `image` : visuel principal, utilisé si la base n'a pas d'image_url ;
// - `dos` : dos d'un maillot (demi-tour 3D dans le catalogue, vignette sur la fiche) ;
// - `carte` : carte membre recto/verso au dos du visuel (une seule image contenant les deux faces) ;
// - `aVenir` : photos prévues mais pas encore prises (clés de t.fiche), montrées comme emplacements ;
// - `details` : précisions sur le produit (clé de t.fiche) ;
// - `histoire` : section « L'histoire » de la fiche produit.
export const VISUELS = {
  "ced38568-e47a-43fe-8298-14c0291083ea": { // Carte collector façon panini — pack de 5
    image: "/boutique/cartes-collector.png",
  },
  "10d90dbe-64e1-48fc-9b9f-5a073a68bd7f": { // Mug "Les Bianconeri de la Méditerranée"
    image: "/boutique/mug-bianconeri.png",
    dos: "/boutique/mug-bianconeri-dos.png", // autre face : 100 ans, 1928 — 2028
  },
  "4fda8e9d-78ba-4a2b-8f34-6cfa23ecb20f": { // Calendrier annuel archives photos
    image: "/boutique/calendrier-archives.png",
  },
  "b2951d1d-1db1-400f-a3f4-79f201c1fd5f": { // Pin's émaillé collection Hall of Fame
    image: "/boutique/pins-hall-of-fame.png",
  },
  "a5dc71e8-c41b-4f34-8205-c6453705bf34": { // Écharpe brodée "Noir & Blanc depuis 1928"
    image: "/boutique/echarpe-brodee.png",
    dos: "/boutique/echarpe-brodee-envers.png", // envers : tissage double face, couleurs inversées
  },
  "d1fd9c84-646a-456b-bbc3-8a00c347c4b2": { // Casquette blason vintage
    image: "/boutique/casquette-blason.png",
    dos: "/boutique/casquette-blason-dos.png", // dos : sangle réglable, millésime 1928 brodé
  },
  "64c485a1-e1e8-4e9e-bf78-96904b04fc1b": { // Abonnement Socios annuel
    image: "/boutique/abonnement-socios.png",
    carte: "/boutique/carte-membre-recto-verso.png",
  },
  "74cc1bce-f740-4591-a897-a53fac3a01d0": { // Maillot rétro 2007 (sacre continental)
    image: "/boutique/maillot-2007-devant.png",
    dos: "/boutique/maillot-2007-dos.png",
  },
  "21a6d503-4b6c-4ff3-a0af-9e722642ba93": { // Livre d'or du centenaire
    image: "/boutique/livre-or-couverture.png",
    dos: "/boutique/livre-or-dos.png", // quatrième de couverture (original avec [N] : livre-or-dos-original.png)
    agrandir: true, // bouton « Agrandir » : la quatrième de couverture se lit mal en vignette
    // En grand : le livre seul (sans marges ni légende), à sa taille réelle, pour pouvoir lire le texte
    grand: { recto: "/boutique/livre-or-couverture-grand.png", verso: "/boutique/livre-or-dos-grand.png", ratio: "896 / 1065", largeur: 896 },
  },
  "0d7b551b-c45b-4a2b-9b6c-70f84642d81a": { // T-shirt "Légendes" — Agrebi (Hammadi Agrebi)
    image: "/boutique/tshirt-legendes-agrebi.png", // découpés dans tshirt-legendes-agrebi-recto-verso.png
    dos: "/boutique/tshirt-legendes-agrebi-dos.png",
  },
  "f1ba3cda-d004-4bae-8782-ffd4873af4b8": { // T-shirt "Légendes" — Trabelsi (Hatem Trabelsi)
    image: "/boutique/tshirt-legendes-trabelsi.png", // accroche « De Sfax à l'Ajax » (original : -original.png)
    dos: "/boutique/tshirt-legendes-dos.png", // dos commun à la collection « Légendes » : 100 ans, 1928 — 2028
  },
  "1b9bd614-9f57-4f28-b2e4-75f3762ee9ff": { // Réplique de ticket historique encadrée + QR code (finale retour 2007)
    image: "/boutique/ticket-finale-2007.png",
  },
  "58b171fb-fb5e-4a3a-8af4-d6c1bd765e34": { // Poster encadré "Finale continentale 2007"
    image: "/boutique/poster-finale-2007.png",
  },
  "63de8d53-9a94-4fc4-a0ef-495286294c3a": { // Sweat "1928" col rond — version sobre
    image: "/boutique/sweat-1928-devant.png", // blason seul devant
    dos: "/boutique/sweat-1928-dos.png", // millésime seul au dos
    details: "detailsSweat",
  },
  "59d9aaa0-d59e-41fe-96c5-59f2dfc1c90c": { // Maillot domicile rétro 1971
    // Portrait de Monji Dalhoum découpé à la forme du maillot (gabarit : maillot-1971-gabarit.png).
    // Sous réserve de l'accord du photographe et du joueur.
    image: "/boutique/maillot-1971-portrait.png",
    dos: "/boutique/maillot-1971-dos.png", // dos composé à partir du gabarit : col arrondi, « 1971 » sur la bande
    dessin: true, // visuel composé, en attendant la photographie du produit
    details: "details1971",
    // Mention mise en avant sur la fiche. Record : Wikipédia (108 buts) et Webdo (106) — d'où « plus de 100 ».
    hommage: "hommage1971",
    aVenir: ["photoReelle", "photoPortee", "photoDetail"],
    histoire: {
      saison: "1970-1971",
      texte: "histoire1971",
      // Joueur mis en avant : il figure dans les effectifs du championnat et de la coupe 1971 (voir TITRES).
      portrait: { legende: "Monji Dalhoum", photo: "/legends/monji-dalhoum.jpg" },
      // Joueurs de l'effectif 1971 cités dans le texte (tous présents dans TITRES).
      effectif: ["Hammadi Agrebi", "Alaya Sassi", "Moncef El Militi", "Habib Jerbi", "Mohamed Ali Akid", "Monji Dalhoum"],
    },
  },
};

// Inclinaison 3D d'un visuel selon la position du pointeur (souris ou doigt), 12° au maximum.
// Rien ne bouge si le visiteur a demandé à réduire les animations.
const INCLINAISON_MAX = 12;
export function incliner(e) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  e.currentTarget.style.setProperty("--ry", (x * INCLINAISON_MAX * 2).toFixed(2) + "deg");
  e.currentTarget.style.setProperty("--rx", (-y * INCLINAISON_MAX * 2).toFixed(2) + "deg");
  e.currentTarget.style.setProperty("--brillance-x", ((x + 0.5) * 100).toFixed(0) + "%");
  e.currentTarget.style.setProperty("--brillance-y", ((y + 0.5) * 100).toFixed(0) + "%");
}
export function redresser(e) {
  ["--rx", "--ry"].forEach((k) => e.currentTarget.style.setProperty(k, "0deg"));
}
