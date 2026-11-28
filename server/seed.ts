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

  // set relative dates
  const offsets = [2, 5, 9, 20, 26, 30, 48, 52, 70, 96, 120, 150, 170, 200, 240, 300, 330, 360, 400, 450, 500, 560, 620, 700];
const now = Date.now();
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
