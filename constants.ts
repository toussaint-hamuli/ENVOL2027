export const DEPARTEMENTS = ["Accueil", "Louange", "Technique", "Intercession", "Protocole", "MÃ©dias", "Nettoyage"] as const;
export const CONTRIB_TYPES = ["FinanciÃ¨re", "MatÃ©rielle", "PriÃ¨re", "Autre"] as const;
export const SUGG_CATS = ["Atelier", "TÃ©moignage", "Logistique", "Autre"] as const;
export const ACT_CATS = { culte: "Culte de Jeunes Hebdomadaire", conference: "ConfÃ©rences", speciale: "ActivitÃ©s SpÃ©ciales" } as const;
export const WA_REGEX = /^\+?[0-9 ]{8,18}$/;