import { storage } from "./storage";
import type { SiteSettings } from "@shared/schema";

const IMG = (n: string) => `images/${n}.webp`;

export function seedIfEmpty(hash: (pw: string) => string) {
  if (storage.countAdmins() === 0) {
    storage.createAdmin(process.env.ADMIN_USER || "admin", hash(process.env.ADMIN_PASSWORD || "Envol2027!"));
  }
  if (!storage.isEmpty()) return;

  const s: SiteSettings = {
    devise: "nafsi juu nafsi",
    annee: "2027",
    editionTitle: "ConfÃ©rence ENVOL 2027",
    conferenceDates: "12 â€“ 15 aoÃ»t 2027",
    conferenceLieu: "Ã‰glise Gloire de Dieu, Goma",
    facebook: "https://www.facebook.com/",
    youtube: "https://www.youtube.com/",
    whatsapp: "+243 970 000 000",
    email: "jeunesse@envol-gloirededieu.com",
    adresse: "Ã‰glise Gloire de Dieu, Goma, Nord-Kivu, RD Congo",
    mapsQuery: "Goma, Nord-Kivu, RD Congo",
    airtelMoney: "+243 990 000 000",
    mpesa: "+243 810 000 000",
    paiementNom: "Ã‰glise Gloire de Dieu â€“ DÃ©partement Jeunesse",
    vision: "Voir une jeunesse qui s'Ã©lÃ¨ve comme l'aigle : enracinÃ©e dans la Parole, debout dans sa gÃ©nÃ©ration et porteuse d'espÃ©rance pour Goma et au-delÃ .",
    mission: "Rassembler, former et envoyer les jeunes Ã  travers la louange, l'enseignement, la fraternitÃ© et le service concret dans l'Ã‰glise et la citÃ©.",
    objectif: "RÃ©unir la jeunesse autour d'une confÃ©rence gratuite, mobiliser des ouvriers engagÃ©s et accompagner chaque jeune dans un pas de foi concret.",
    valeurs: "Foi, intÃ©gritÃ©, unitÃ©, excellence dans le service et amour du prochain â€“ nafsi juu nafsi, chacun pour relever l'autre.",
    histoireJeunesse: "NÃ© de la conviction qu'une gÃ©nÃ©ration peut se lever ensemble, le DÃ©partement Jeunesse Au Seuil de la Vie accompagne les jeunes Ã  un moment dÃ©cisif : celui des choix d'Ã©tudes, de vocation, de famille et de foi.\n\nCultes hebdomadaires, retraites, actions sociales et Ã©vangÃ©lisation rythment l'annÃ©e. La ConfÃ©rence ENVOL en est le point culminant : quelques jours pour prendre de la hauteur, comme l'aigle d'Ã‰saÃ¯e 40:31.",
    histoireEglise: "L'Ã‰glise Gloire de Dieu de Goma est une communautÃ© chrÃ©tienne attachÃ©e Ã  la Parole, Ã  la priÃ¨re et au service. Au cÅ“ur du Nord-Kivu, elle porte un message d'espÃ©rance et de restauration pour les familles et la ville.\n\nLa jeunesse y occupe une place centrale : elle sert dans la louange, l'accueil, la technique et les mÃ©dias, et prÃ©pare la relÃ¨ve de l'Ã‰glise.",
    team: [
      { name: "Responsable Jeunesse", role: "Coordination gÃ©nÃ©rale", photo: "" },
      { name: "Adjoint(e) Jeunesse", role: "Organisation & logistique", photo: "" },
      { name: "ChargÃ©(e) de la louange", role: "Louange & adoration", photo: "" },
      { name: "ChargÃ©(e) des mÃ©dias", role: "Communication & mÃ©dias", photo: "" },
    ],
    suggestionGoal: 100,
  };
  storage.setSettings(s);

  ["hero1", "hero2", "hero3", "hero4", "hero5"].forEach((n, i) => storage.addSlide(IMG(n), i));

  const ann = [
    { title: "Ouverture des inscriptions des ouvriers", date: "2027-03-01", lieu: "En ligne & secrÃ©tariat jeunesse", tag: "Inscriptions", description: "Accueil, louange, technique, intercession, protocole, mÃ©dias, nettoyage : choisissez votre dÃ©partement et rejoignez l'Ã©quipe ENVOL 2027.", image: IMG("hero5") },
    { title: "Atelier Leadership : servir avec vision", date: "2027-03-12", lieu: "Salle polyvalente, Ã‰glise Gloire de Dieu", tag: "Leadership", description: "Une aprÃ¨s-midi pour dÃ©couvrir son appel, apprendre Ã  diriger une petite Ã©quipe et prÃ©parer le service pendant la confÃ©rence.", image: IMG("hero4") },
    { title: "Nuit de louange et d'intercession", date: "2027-04-09", lieu: "Temple principal, Goma", tag: "Louange", description: "Une soirÃ©e de priÃ¨re pour porter la confÃ©rence, la ville de Goma et chaque jeune qui viendra en aoÃ»t.", image: IMG("hero3") },
    { title: "Formation des Ã©quipes d'accueil", date: "2027-05-15", lieu: "Ã‰glise Gloire de Dieu", tag: "Formation", description: "Protocoles d'accueil, orientation des participants et gestion des flux : une session pratique pour les ouvriers inscrits.", image: IMG("hero2") },
    { title: "Sortie Ã©vangÃ©lisation au marchÃ©", date: "2027-06-05", lieu: "MarchÃ© de Virunga, Goma", tag: "Ã‰vangÃ©lisation", description: "Distribution d'invitations Ã  la confÃ©rence et partage de l'Ã‰vangile en Ã©quipe, dans le respect et la bienveillance.", image: IMG("act-evang") },
    { title: "Retraite de prÃ©paration spirituelle", date: "2027-07-17", lieu: "Bord du lac Kivu", tag: "Retraite", description: "Un week-end de priÃ¨re, de jeÃ»ne et de communion pour les ouvriers avant la grande semaine ENVOL 2027.", image: IMG("act-retraite") },
    { title: "ConfÃ©rence ENVOL 2027 â€“ ouverture", date: "2027-08-12", lieu: "Ã‰glise Gloire de Dieu, Goma", tag: "ConfÃ©rence", description: "CÃ©rÃ©monie d'ouverture de la confÃ©rence : louange, accueil des dÃ©lÃ©gations et message inaugural. EntrÃ©e gratuite.", image: IMG("hero1") },
  ];
  ann.forEach((a) => storage.createAnnouncement({ ...a, published: true }));

  const g = (...n: string[]) => JSON.stringify(n.map(IMG));
  const acts = [
    { title: "Culte des Jeunes", category: "culte", description: "Chaque semaine, la jeunesse se retrouve pour louer, Ã©couter la Parole et partager. Un moment pour grandir ensemble, poser ses questions et prier les uns pour les autres.", date: "", lieu: "Ã‰glise Gloire de Dieu, Goma", image: IMG("act-culte"), fbPhotos: "https://www.facebook.com/", fbVideos: "https://www.youtube.com/", schedule: "Chaque samedi Â· 14h00 â€“ 17h00", theme: "", speakers: "", programUrl: "", gallery: g("act-culte", "hero3", "hero1"), upcoming: false, published: true },
    { title: "ConfÃ©rence ENVOL 2027", category: "conference", description: "La prochaine Ã©dition de la confÃ©rence de la jeunesse : enseignements, ateliers, louange et tÃ©moignages pendant quatre jours. EntrÃ©e gratuite.", date: "2027-08-12", lieu: "Ã‰glise Gloire de Dieu, Goma", image: IMG("hero1"), fbPhotos: "", fbVideos: "", schedule: "", theme: "Prendre son envol â€“ Ã‰saÃ¯e 40:31", speakers: "Orateurs Ã  annoncer", programUrl: "", gallery: "[]", upcoming: true, published: true },
    { title: "ConfÃ©rence ENVOL 2026", category: "conference", description: "Une Ã©dition marquÃ©e par la louange et les ateliers d'orientation. Revivez les meilleurs moments en photos et en vidÃ©os.", date: "2026-08-14", lieu: "Ã‰glise Gloire de Dieu, Goma", image: IMG("conf-2026"), fbPhotos: "https://www.facebook.com/", fbVideos: "https://www.youtube.com/", schedule: "", theme: "Debout pour ma gÃ©nÃ©ration", speakers: "Pasteurs et intervenants invitÃ©s", programUrl: "", gallery: "[]", upcoming: false, published: true },
    { title: "ConfÃ©rence ENVOL 2025", category: "conference", description: "La premiÃ¨re grande Ã©dition qui a rÃ©uni la jeunesse de plusieurs Ã©glises de Goma autour de la Parole.", date: "2025-08-15", lieu: "Ã‰glise Gloire de Dieu, Goma", image: IMG("hero2"), fbPhotos: "https://www.facebook.com/", fbVideos: "", schedule: "", theme: "Au seuil de la vie", speakers: "Pasteurs et intervenants invitÃ©s", programUrl: "", gallery: "[]", upcoming: false, published: true },
    { title: "Ã‰vangÃ©lisation au marchÃ©", category: "speciale", description: "Les jeunes ont partagÃ© l'Ã‰vangile et distribuÃ© des invitations dans les rues du centre-ville.", date: "2026-11-07", lieu: "Centre-ville, Goma", image: IMG("act-evang"), fbPhotos: "https://www.facebook.com/", fbVideos: "", schedule: "", theme: "", speakers: "", programUrl: "", gallery: "[]", upcoming: false, published: true },
    { title: "Action sociale : vivres et vÃªtements", category: "speciale", description: "Distribution de vivres et de vÃªtements aux familles dÃ©placÃ©es, en partenariat avec les familles de l'Ã©glise.", date: "2026-09-19", lieu: "Quartier Mugunga, Goma", image: IMG("act-social"), fbPhotos: "https://www.facebook.com/", fbVideos: "", schedule: "", theme: "", speakers: "", programUrl: "", gallery: "[]", upcoming: false, published: true },
    { title: "Retraite spirituelle au bord du lac", category: "speciale", description: "Deux jours de priÃ¨re, de mÃ©ditation et de communion fraternelle au lever du soleil sur le lac Kivu.", date: "2026-07-11", lieu: "Lac Kivu", image: IMG("act-retraite"), fbPhotos: "https://www.facebook.com/", fbVideos: "", schedule: "", theme: "", speakers: "", programUrl: "", gallery: "[]", upcoming: false, published: true },
  ];
  acts.forEach((a) => storage.createActivity(a as any));

  const sugg: [string, string, number][] = [
    ["Un atelier sur le choix d'Ã©tudes et d'orientation professionnelle avec des jeunes diplÃ´mÃ©s de Goma.", "Atelier", 42],
    ["PrÃ©voir un temps de tÃ©moignages de jeunes qui ont traversÃ© le deuil ou le dÃ©placement.", "TÃ©moignage", 37],
    ["Installer des points d'eau potable gratuits prÃ¨s de l'entrÃ©e.", "Logistique", 31],
    ["Atelier sur l'entrepreneuriat chrÃ©tien et la gestion de l'argent.", "Atelier", 29],
    ["Inviter un intervenant sur la santÃ© mentale et la foi.", "Atelier", 27],
    ["Une session spÃ©ciale pour les couples fiancÃ©s et les jeunes mariÃ©s.", "Atelier", 24],
    ["Diffuser les messages en direct sur Facebook pour ceux qui ne peuvent pas venir.", "Logistique", 22],
    ["Faire tÃ©moigner d'anciens participants d'ENVOL sur ce qui a changÃ© dans leur vie.", "TÃ©moignage", 21],
    ["PrÃ©voir un espace calme pour la priÃ¨re individuelle.", "Logistique", 19],
    ["Atelier pratique : apprendre Ã  lire et mÃ©diter la Bible seul.", "Atelier", 18],
    ["Une soirÃ©e louange en swahili, lingala et franÃ§ais.", "Autre", 17],
    ["Organiser le transport depuis Sake et Mugunga.", "Logistique", 16],
    ["Atelier sur l'usage responsable des rÃ©seaux sociaux.", "Atelier", 15],
    ["TÃ©moignage d'un jeune sorti de la drogue grÃ¢ce Ã  l'Ã‰vangile.", "TÃ©moignage", 14],
    ["PrÃ©voir des badges pour reconnaÃ®tre facilement les ouvriers.", "Logistique", 12],
    ["Atelier sur l'art oratoire et la prise de parole en public.", "Atelier", 11],
    ["Un temps de priÃ¨re pour la paix Ã  l'Est du pays.", "Autre", 11],
    ["Mettre en place une garderie pour les jeunes parents.", "Logistique", 9],
    ["Atelier musique : former de nouveaux chantres et instrumentistes.", "Atelier", 9],
    ["TÃ©moignages d'Ã©tudiants qui vivent leur foi Ã  l'universitÃ©.", "TÃ©moignage", 8],
    ["Partager le programme en PDF Ã  l'avance sur WhatsApp.", "Logistique", 7],
    ["Un match de football fraternel entre les Ã©glises invitÃ©es.", "Autre", 6],
    ["Atelier sur le service et l'engagement dans l'Ã©glise locale.", "Atelier", 5],
    ["Afficher les versets du jour sur grand Ã©cran Ã  l'entrÃ©e.", "Autre", 3],
  ];
  const now = Date.now();
  sugg.forEach(([c, cat, likes]) => {
    const sg = storage.createSuggestion(c, cat);
    storage.setSuggestionStatus(sg.id, "approved");
    storage.likeSuggestion(sg.id, likes);
  });
  // set relative dates
  const offsets = [2, 5, 9, 20, 26, 30, 48, 52, 70, 96, 120, 150, 170, 200, 240, 300, 330, 360, 400, 450, 500, 560, 620, 700];
  storage.listSuggestions("approved").forEach((sg, i) => storage.setCreatedAt(sg.id, now - offsets[i % offsets.length] * 3600 * 1000));

  ["PrÃ©voir un atelier sur la gestion des Ã©motions.", "Faire venir un chantre connu de Kinshasa."].forEach((c) => storage.createSuggestion(c, "Atelier"));
}