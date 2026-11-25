export const DEPARTEMENTS = ["Accueil", "Louange", "Technique", "Intercession", "Protocole", "Médias", "Nettoyage"] as const;
export const CONTRIB_TYPES = ["Financière", "Matérielle", "Prière", "Autre"] as const;
export const SUGG_CATS = ["Atelier", "Témoignage", "Logistique", "Autre"] as const;
export const ACT_CATS = {
  culte: "Culte de Jeunes Hebdomadaire",
  conference: "Conférences",
  speciale: "Activités Spéciales",
  formation: "Formation",
  banquet: "Banquet",
  sortie: "Sortie",
  evangelisation: "Évangélisation",
  autre: "Autre",
} as const;
export const WA_REGEX = /^\+?[0-9 ]{8,18}$/;
