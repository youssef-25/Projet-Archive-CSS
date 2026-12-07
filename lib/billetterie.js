// Billetterie : ce site ne vend aucun billet. Il renvoie vers la billetterie officielle du club.
// Pour changer de plateforme, modifier BILLETTERIE_OFFICIELLE ; pour annoncer un match, l'ajouter à MATCHS.

// Plateforme de vente officielle (abonnements et billets). CSS Forever se présente comme la plateforme
// officielle de soutien du Club Sportif Sfaxien et vend les abonnements de la saison 2026/2027.
export const BILLETTERIE_OFFICIELLE = {
  nom: "CSS Forever",
  url: "https://cssforever.com/",
  abonnements: "https://cssforever.com/abonnements",
};

export const STADE = { fr: "Stade Taïeb Mhiri, Sfax", en: "Taïeb Mhiri Stadium, Sfax", ar: "ملعب الطيب المهيري، صفاقس" };

// Prochains matchs à domicile, à remplir à partir des annonces officielles (jamais inventés).
// Chaque match : {
//   date: "2027-01-18T15:00",            // date et heure locales, si elles sont fixées ;
//   fenetre: { du: "2027-01-08", au: "2027-01-10" },  // sinon la fenêtre annoncée (date exacte à confirmer)
//   competition: { fr, en, ar },
//   adversaire: { fr, en, ar },
//   lien: "https://…",                   // page de vente du match ; sinon la billetterie officielle
// }
// Les matchs passés sont masqués automatiquement.
const CONFEDERATION = { fr: "Coupe de la Confédération · phase de groupes", en: "CAF Confederation Cup · group stage", ar: "كأس الكونفدرالية الأفريقية · دور المجموعات" };

const ligue1 = (j) => ({ fr: `Ligue 1 · J${j}`, en: `Ligue 1 · MD${j}`, ar: `الرابطة المحترفة الأولى · الجولة ${j}` });

// Ligue 1 : adversaires et ordre domicile / extérieur d'après le calendrier Kawarji 2026-2027,
// fenêtres des journées d'après le calendrier FTF publié le 22/11/2026. Jour et heure fixés plus tard.
// J10 : le CSS jouait en Coupe de la Confédération les 4-6 décembre, d'où la date de rattrapage (12-13 décembre).
const LIGUE1 = [
  { j: 10, fenetre: { du: "2026-12-12", au: "2026-12-13" }, adversaire: { fr: "CS Hammam-Lif", en: "CS Hammam-Lif", ar: "حمام الأنف" } },
  { j: 12, fenetre: { du: "2026-12-25", au: "2026-12-27" }, adversaire: { fr: "ES Métlaoui", en: "ES Métlaoui", ar: "المتلوي" } },
  { j: 13, fenetre: { du: "2026-12-29", au: "2026-12-30" }, adversaire: { fr: "US Monastir", en: "US Monastir", ar: "الاتحاد المنستيري" } },
  { j: 15, fenetre: { du: "2027-01-09", au: "2027-01-10" }, adversaire: { fr: "ES Hammam-Sousse", en: "ES Hammam-Sousse", ar: "حمام سوسة" } },
  { j: 16, fenetre: { du: "2027-02-06", au: "2027-02-07" }, adversaire: { fr: "Stade Tunisien", en: "Stade Tunisien", ar: "الملعب التونسي" } },
  { j: 18, fenetre: { du: "2027-02-20", au: "2027-02-21" }, adversaire: { fr: "US Ben Guerdane", en: "US Ben Guerdane", ar: "اتحاد بن قردان" } },
  { j: 20, fenetre: { du: "2027-03-13", au: "2027-03-14" }, adversaire: { fr: "PS Sakiet Eddaïer", en: "PS Sakiet Eddaier", ar: "ساقية الدائر" } },
].map(({ j, ...m }) => ({ ...m, competition: ligue1(j) }));

// Calendrier CAF de la phase de groupes 2026/2027 (fenêtres officielles ; jour et heure fixés plus tard).
export const MATCHS = [
  ...LIGUE1,
  {
    fenetre: { du: "2027-01-08", au: "2027-01-10" },
    competition: { ...CONFEDERATION, fr: CONFEDERATION.fr + " · J4", en: CONFEDERATION.en + " · MD4", ar: CONFEDERATION.ar + " · الجولة 4" },
    adversaire: { fr: "USM Alger", en: "USM Alger", ar: "اتحاد العاصمة" },
  },
  {
    fenetre: { du: "2027-01-22", au: "2027-01-24" },
    competition: { ...CONFEDERATION, fr: CONFEDERATION.fr + " · J6", en: CONFEDERATION.en + " · MD6", ar: CONFEDERATION.ar + " · الجولة 6" },
    adversaire: { fr: "AS Real Bamako", en: "AS Real Bamako", ar: "ريال باماكو" },
  },
];
