from pathlib import Path

fichier = Path("EspaceOuvrier.tsx")
texte = fichier.read_text(encoding="utf-8")

if "nouvellesAnnonces" in texte:
    print("Les notifications sont déjà présentes.")
else:
    texte = texte.replace(
        'import { useState } from "react";',
        'import { useEffect, useState } from "react";',
        1
    )

    ancre_etat = 'const [annonces, setAnnonces] = useState<Announcement[]>([]);'
    ajout_etat = ancre_etat + '''
  const [nouvellesAnnonces, setNouvellesAnnonces] = useState<number[]>([]);'''

    if ancre_etat not in texte:
        raise SystemExit("État annonces introuvable.")
    texte = texte.replace(ancre_etat, ajout_etat, 1)

    ancre_effet = 'const [envoiMessage, setEnvoiMessage] = useState(false);'
    ajout_effet = ancre_effet + '''

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);'''

    if ancre_effet not in texte:
        raise SystemExit("État envoiMessage introuvable.")
    texte = texte.replace(ancre_effet, ajout_effet, 1)

    ancien_chargement = "setAnnonces(resultat);"
    nouveau_chargement = '''const cleVues = "envol_annonces_vues";
      const brutVues = localStorage.getItem(cleVues);
      const premierChargement = brutVues === null;
      const annoncesVues: number[] = brutVues ? JSON.parse(brutVues) : [];

      const nouvelles = premierChargement
        ? []
        : resultat.filter(
            (annonce: Announcement) => !annoncesVues.includes(annonce.id)
          );

      setAnnonces(resultat);
      setNouvellesAnnonces(nouvelles.map((annonce: Announcement) => annonce.id));

      if (
        nouvelles.length > 0 &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        nouvelles.slice(0, 3).forEach((annonce: Announcement) => {
          new Notification("ENVOL 2027 — Nouvelle annonce", {
            body: annonce.title,
          });
        });
      }'''

    if ancien_chargement not in texte:
        raise SystemExit("Chargement des annonces introuvable.")
    texte = texte.replace(ancien_chargement, nouveau_chargement, 1)

    ancre_fonction = 'async function chargerAnnonces(token: string) {'
    ajout_fonction = '''function marquerAnnoncesLues() {
    localStorage.setItem(
      "envol_annonces_vues",
      JSON.stringify(annonces.map((annonce) => annonce.id))
    );
    setNouvellesAnnonces([]);
  }

  ''' + ancre_fonction

    if ancre_fonction not in texte:
        raise SystemExit("Fonction chargerAnnonces introuvable.")
    texte = texte.replace(ancre_fonction, ajout_fonction, 1)

    ancre_section = '<section id="annonces" className="rounded-2xl bg-white p-6 text-gray-900 shadow-xl">'
    ajout_section = ancre_section + '''
              {nouvellesAnnonces.length > 0 ? (
                <button
                  type="button"
                  onClick={marquerAnnoncesLues}
                  className="mb-4 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  Marquer {nouvellesAnnonces.length} nouvelle(s) annonce(s) comme lue(s)
                </button>
              ) : null}'''

    if ancre_section not in texte:
        raise SystemExit("Section annonces introuvable.")
    texte = texte.replace(ancre_section, ajout_section, 1)

    fichier.write_text(texte, encoding="utf-8")
    print("Notifications et badge des annonces ajoutés avec succès.")
