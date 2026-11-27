import { storage } from "./storage";
import type { SiteSettings } from "@shared/schema";

const IMG = (n: string) => `images/${n}.webp`;

export async function seedIfEmpty(hash: (pw: string) => string) {
  if ((await storage.countAdmins()) === 0) {
    await storage.createAdmin(process.env.ADMIN_USER || "admin", hash(process.env.ADMIN_PASSWORD || "Envol2027!"));
  }
  if (await storage.isEmpty()) return;

  const s: SiteSettings = {
    homePresentationEnabled: false,
    homePresentationTitle: "",
    homePresentationContent: "",
    homePresentationImage: "",
    devise: "nafsi juu nafsi",
    annee: "2027",
    editionTitle: "Conférence ENVOL 2027",
    conferenceDates: "12 – 15 août 2027",
    conferenceLieu: "Église Gloire de Dieu, Goma",
    facebook: "https://www.facebook.com/",
    youtube: "https://www.youtube.com/",
    whatsapp: "+243 970 000 000",
    email: "jeunesse@envol-gloirededieu.com",
    adresse: "Église Gloire de Dieu, Goma, Nord-Kivu, RD Congo",
    mapsQuery: "Goma, Nord-Kivu, RD Congo",
    airtelMoney: "+243 990 000 000",
    mpesa: "+243 810 000 000",
    paiementNom: "Église Gloire de Dieu – Département Jeunesse",
    vision: "Voir une jeunesse qui s'élève comme l'aigle : enracinée dans la Parole, debout dans sa génération et porteuse d'espérance pour Goma et au-delà.",
    mission: "Rassembler, former et envoyer les jeunes à travers la louange, l'enseignement, la fraternité et le service concret dans l'Église et la cité.",
    objectif: "Réunir la jeunesse autour d'une conférence gratuite, mobiliser des ouvriers engagés et accompagner chaque jeune dans un pas de foi concret.",
    valeurs: "Foi, intégrité, unité, excellence dans le service et amour du prochain – nafsi juu nafsi, chacun pour relever l'autre.",
    histoireJeunesse: "Né de la conviction qu'une génération peut se lever ensemble, le Département Jeunesse Au Seuil de la Vie accompagne les jeunes à un moment décisif : celui des choix d'études, de vocation, de famille et de foi.\n\nCultes hebdomadaires, retraites, actions sociales et évangélisation rythment l'année. La Conférence ENVOL en est le point culminant : quelques jours pour prendre de la hauteur, comme l'aigle d'Ésaïe 40:31.",
    histoireEglise: "L'Église Gloire de Dieu de Goma est une communauté chrétienne attachée à la Parole, à la prière et au service. Au cœur du Nord-Kivu, elle porte un message d'espérance et de restauration pour les familles et la ville.\n\nLa jeunesse y occupe une place centrale : elle sert dans la louange, l'accueil, la technique et les médias, et prépare la relève de l'Église.",
    team: [
      { name: "Responsable Jeunesse", role: "Coordination générale", photo: "" },
      { name: "Adjoint(e) Jeunesse", role: "Organisation & logistique", photo: "" },
      { name: "Chargé(e) de la louange", role: "Louange & adoration", photo: "" },
      { name: "Chargé(e) des médias", role: "Communication & médias", photo: "" },
    ],
    suggestionGoal: 100,
  };
  await storage.setSettings(s);

  const heroSlides = [
  "https://res.cloudinary.com/evc9ur0g/image/upload/v1795114729/envol2027/hero/hero-nouveau-1.jpg",
  "https://res.cloudinary.com/evc9ur0g/image/upload/v1795114730/envol2027/hero/hero-nouveau-2.jpg",
  "https://res.cloudinary.com/evc9ur0g/image/upload/v1795114732/envol2027/hero/hero-nouveau-3.jpg",
  "https://res.cloudinary.com/evc9ur0g/image/upload/v1795114733/envol2027/hero/hero-nouveau-4.jpg",
  "https://res.cloudinary.com/evc9ur0g/image/upload/v1795114734/envol2027/hero/hero-nouveau-5.jpg"
];
  const existingSlides = await storage.listSlides();
  const existingSlideImages = new Set(existingSlides.map((slide) => slide.image));

  for (let i = 0; i < heroSlides.length; i++) {
    const url = heroSlides[i];
    if (existingSlideImages.has(url)) continue;
    await storage.addSlide(url, existingSlides.length + i);
  }

  const ann = [
    { title: "Ouverture des inscriptions des ouvriers", date: "2027-03-01", lieu: "En ligne & secrétariat jeunesse", tag: "Inscriptions", description: "Accueil, louange, technique, intercession, protocole, médias, nettoyage : choisissez votre département et rejoignez l'équipe ENVOL 2027.", image: IMG("hero5") },
    { title: "Atelier Leadership : servir avec vision", date: "2027-03-12", lieu: "Salle polyvalente, Église Gloire de Dieu", tag: "Leadership", description: "Une après-midi pour découvrir son appel, apprendre à diriger une petite équipe et préparer le service pendant la conférence.", image: IMG("hero4") },
    { title: "Nuit de louange et d'intercession", date: "2027-04-09", lieu: "Temple principal, Goma", tag: "Louange", description: "Une soirée de prière pour porter la conférence, la ville de Goma et chaque jeune qui viendra en août.", image: IMG("hero3") },
    { title: "Formation des équipes d'accueil", date: "2027-05-15", lieu: "Église Gloire de Dieu", tag: "Formation", description: "Protocoles d'accueil, orientation des participants et gestion des flux : une session pratique pour les ouvriers inscrits.", image: IMG("hero2") },
    { title: "Sortie évangélisation au marché", date: "2027-06-05", lieu: "Marché de Virunga, Goma", tag: "Évangélisation", description: "Distribution d'invitations à la conférence et partage de l'Évangile en équipe, dans le respect et la bienveillance.", image: IMG("act-evang") },
    { title: "Retraite de préparation spirituelle", date: "2027-07-17", lieu: "Bord du lac Kivu", tag: "Retraite", description: "Un week-end de prière, de jeûne et de communion pour les ouvriers avant la grande semaine ENVOL 2027.", image: IMG("act-retraite") },
    { title: "Conférence ENVOL 2027 – ouverture", date: "2027-08-12", lieu: "Église Gloire de Dieu, Goma", tag: "Conférence", description: "Cérémonie d'ouverture de la conférence : louange, accueil des délégations et message inaugural. Entrée gratuite.", image: IMG("hero1") },
  ];
  const existingAnnouncements = await storage.listAnnouncements(true);
  const existingAnnouncementKeys = new Set(
    existingAnnouncements.map((a) => `${a.title}|${a.date}`)
  );

  for (const a of ann) {
    const key = `${a.title}|${a.date}`;
    if (existingAnnouncementKeys.has(key)) continue;
    await storage.createAnnouncement({ ...a, published: true });
  }

  const g = (...n: string[]) => JSON.stringify(n.map(IMG));
  const acts = [
    { title: "Culte des Jeunes", category: "culte", description: "Chaque semaine, la jeunesse se retrouve pour louer, écouter la Parole et partager. Un moment pour grandir ensemble, poser ses questions et prier les uns pour les autres.", date: "", lieu: "Église Gloire de Dieu, Goma", image: IMG("act-culte"), fbPhotos: "https://www.facebook.com/", fbVideos: "https://www.youtube.com/", schedule: "Chaque samedi · 14h00 – 17h00", theme: "", speakers: "", programUrl: "", gallery: g("act-culte", "hero3", "hero1"), upcoming: false, published: true },
    { title: "Conférence ENVOL 2027", category: "conference", description: "La prochaine édition de la conférence de la jeunesse : enseignements, ateliers, louange et témoignages pendant quatre jours. Entrée gratuite.", date: "2027-08-12", lieu: "Église Gloire de Dieu, Goma", image: IMG("hero1"), fbPhotos: "", fbVideos: "", schedule: "", theme: "Prendre son envol – Ésaïe 40:31", speakers: "Orateurs à annoncer", programUrl: "", gallery: "[]", upcoming: true, published: true },
    { title: "Conférence ENVOL 2026", category: "conference", description: "Une édition marquée par la louange et les ateliers d'orientation. Revivez les meilleurs moments en photos et en vidéos.", date: "2026-08-14", lieu: "Église Gloire de Dieu, Goma", image: IMG("conf-2026"), fbPhotos: "https://www.facebook.com/", fbVideos: "https://www.youtube.com/", schedule: "", theme: "Debout pour ma génération", speakers: "Pasteurs et intervenants invités", programUrl: "", gallery: "[]", upcoming: false, published: true },
    { title: "Conférence ENVOL 2025", category: "conference", description: "La première grande édition qui a réuni la jeunesse de plusieurs églises de Goma autour de la Parole.", date: "2025-08-15", lieu: "Église Gloire de Dieu, Goma", image: IMG("hero2"), fbPhotos: "https://www.facebook.com/", fbVideos: "", schedule: "", theme: "Au seuil de la vie", speakers: "Pasteurs et intervenants invités", programUrl: "", gallery: "[]", upcoming: false, published: true },
    { title: "Évangélisation au marché", category: "speciale", description: "Les jeunes ont partagé l'Évangile et distribué des invitations dans les rues du centre-ville.", date: "2026-11-07", lieu: "Centre-ville, Goma", image: IMG("act-evang"), fbPhotos: "https://www.facebook.com/", fbVideos: "", schedule: "", theme: "", speakers: "", programUrl: "", gallery: "[]", upcoming: false, published: true },
    { title: "Action sociale : vivres et vêtements", category: "speciale", description: "Distribution de vivres et de vêtements aux familles déplacées, en partenariat avec les familles de l'église.", date: "2026-09-19", lieu: "Quartier Mugunga, Goma", image: IMG("act-social"), fbPhotos: "https://www.facebook.com/", fbVideos: "", schedule: "", theme: "", speakers: "", programUrl: "", gallery: "[]", upcoming: false, published: true },
    { title: "Retraite spirituelle au bord du lac", category: "speciale", description: "Deux jours de prière, de méditation et de communion fraternelle au lever du soleil sur le lac Kivu.", date: "2026-07-11", lieu: "Lac Kivu", image: IMG("act-retraite"), fbPhotos: "https://www.facebook.com/", fbVideos: "", schedule: "", theme: "", speakers: "", programUrl: "", gallery: "[]", upcoming: false, published: true },
  ];
  const existingActivities = await storage.listActivities(true);
  const existingActivityTitles = new Set(existingActivities.map((a) => a.title));

  for (const a of acts) {
    if (existingActivityTitles.has(a.title)) continue;
    await storage.createActivity(a as any);
  }

  const sugg: [string, string, number][] = [
    ["Un atelier sur le choix d'études et d'orientation professionnelle avec des jeunes diplômés de Goma.", "Atelier", 42],
    ["Prévoir un temps de témoignages de jeunes qui ont traversé le deuil ou le déplacement.", "Témoignage", 37],
    ["Installer des points d'eau potable gratuits près de l'entrée.", "Logistique", 31],
    ["Atelier sur l'entrepreneuriat chrétien et la gestion de l'argent.", "Atelier", 29],
    ["Inviter un intervenant sur la santé mentale et la foi.", "Atelier", 27],
    ["Une session spéciale pour les couples fiancés et les jeunes mariés.", "Atelier", 24],
    ["Diffuser les messages en direct sur Facebook pour ceux qui ne peuvent pas venir.", "Logistique", 22],
    ["Faire témoigner d'anciens participants d'ENVOL sur ce qui a changé dans leur vie.", "Témoignage", 21],
    ["Prévoir un espace calme pour la prière individuelle.", "Logistique", 19],
    ["Atelier pratique : apprendre à lire et méditer la Bible seul.", "Atelier", 18],
    ["Une soirée louange en swahili, lingala et français.", "Autre", 17],
    ["Organiser le transport depuis Sake et Mugunga.", "Logistique", 16],
    ["Atelier sur l'usage responsable des réseaux sociaux.", "Atelier", 15],
    ["Témoignage d'un jeune sorti de la drogue grâce à l'Évangile.", "Témoignage", 14],
    ["Prévoir des badges pour reconnaître facilement les ouvriers.", "Logistique", 12],
    ["Atelier sur l'art oratoire et la prise de parole en public.", "Atelier", 11],
    ["Un temps de prière pour la paix à l'Est du pays.", "Autre", 11],
    ["Mettre en place une garderie pour les jeunes parents.", "Logistique", 9],
    ["Atelier musique : former de nouveaux chantres et instrumentistes.", "Atelier", 9],
    ["Témoignages d'étudiants qui vivent leur foi à l'université.", "Témoignage", 8],
    ["Partager le programme en PDF à l'avance sur WhatsApp.", "Logistique", 7],
    ["Un match de football fraternel entre les églises invitées.", "Autre", 6],
    ["Atelier sur le service et l'engagement dans l'église locale.", "Atelier", 5],
    ["Afficher les versets du jour sur grand écran à l'entrée.", "Autre", 3],
  ];
  const now = Date.now();
  for (const [c, cat, likes] of sugg) {
  const sg = await storage.createSuggestion(c, cat);
  await storage.setSuggestionStatus(sg.id, "approved");
  await storage.likeSuggestion(sg.id, likes);
}
  // set relative dates
  const offsets = [2, 5, 9, 20, 26, 30, 48, 52, 70, 96, 120, 150, 170, 200, 240, 300, 330, 360, 400, 450, 500, 560, 620, 700];
  const approvedSuggestions = await storage.listSuggestions("approved");
for (let i = 0; i < approvedSuggestions.length; i++) {
  const sg = approvedSuggestions[i];
  await storage.setCreatedAt(sg.id, now - offsets[i % offsets.length] * 3600 * 1000);
}

  for (const c of [
    "Prévoir un atelier sur la gestion des émotions.",
    "Faire venir un chantre connu de Kinshasa."
  ]) {
    await storage.createSuggestion(c, "Atelier");
  }
}
