from pathlib import Path

fichier = Path("client/src/pages/chef.tsx")
texte = fichier.read_text(encoding="utf-8")

if "synchroniserAppel" in texte:
    print("La synchronisation est déjà présente dans chef.tsx.")
else:
    texte = texte.replace(
        'import { useState } from "react";',
        'import { useEffect, useState } from "react";',
        1
    )

    ancre_etats = 'const [checked, setChecked] = useState<number[]>([]);'

    ajout_etats = '''const [checked, setChecked] = useState<number[]>([]);
  const [online, setOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [syncStatus, setSyncStatus] = useState("");

  useEffect(() => {
    const sauvegarde = localStorage.getItem("envol_appel_checked");

    if (sauvegarde) {
      try {
        const ids = JSON.parse(sauvegarde);

        if (Array.isArray(ids)) {
          setChecked(ids);
        }
      } catch {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "envol_appel_checked",
      JSON.stringify(checked)
    );
  }, [checked]);

  useEffect(() => {
    const passerEnLigne = () => setOnline(true);
    const passerHorsLigne = () => setOnline(false);

    window.addEventListener("online", passerEnLigne);
    window.addEventListener("offline", passerHorsLigne);

    return () => {
      window.removeEventListener("online", passerEnLigne);
      window.removeEventListener("offline", passerHorsLigne);
    };
  }, []);

  async function synchroniserAppel() {
    if (!online || !token || checked.length === 0) {
      return;
    }

    setSyncStatus("Synchronisation…");

    try {
      const reponse = await fetch("/api/worker/appel/sauvegarder", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ checked }),
      });

      if (!reponse.ok) {
        throw new Error("Synchronisation impossible.");
      }

      setSyncStatus("Synchronisation terminée");
    } catch {
      setSyncStatus("Synchronisation en attente");
    }
  }

  useEffect(() => {
    if (!online || !token || checked.length === 0) {
      return;
    }

    const delai = setTimeout(() => {
      synchroniserAppel();
    }, 1500);

    return () => clearTimeout(delai);
  }, [online, token, checked]);'''

    if ancre_etats not in texte:
        raise SystemExit("Impossible de trouver l'état checked.")

    texte = texte.replace(ancre_etats, ajout_etats, 1)

    ancre_affichage = '''<p className="text-sm text-white/70">Cochés à l’appel</p>
            <p className="mt-1 text-2xl font-bold">{checked.length}</p>'''

    nouvelle_affichage = '''<p className="text-sm text-white/70">Cochés à l’appel</p>
            <p className="mt-1 text-2xl font-bold">{checked.length}</p>
            <p
              className={
                online
                  ? "text-xs font-semibold text-emerald-300"
                  : "text-xs font-semibold text-amber-300"
              }
            >
              {online
                ? "En ligne"
                : "Hors ligne — l’appel est sauvegardé sur ce téléphone"}
            </p>
            {syncStatus ? (
              <p className="text-xs font-semibold text-sky-300">
                {syncStatus}
              </p>
            ) : null}'''

    if ancre_affichage not in texte:
        raise SystemExit("Impossible de trouver la carte 'Cochés à l’appel'.")

    texte = texte.replace(ancre_affichage, nouvelle_affichage, 1)
    fichier.write_text(texte, encoding="utf-8")
    print("Mode hors ligne et synchronisation ajoutés avec succès.")
