from pathlib import Path

# --- Serveur ---
serveur = Path("server/routes.ts")
texte = serveur.read_text(encoding="utf-8")

if "/api/worker/appel/sauvegarder" not in texte:
    ancre = '  app.post("/api/worker/reject/:id", requireWorker, (req, res) => {'
    route = '''  app.post(
    "/api/worker/appel/sauvegarder",
    requireWorker,
    (req: any, res) => {
      const worker = req.worker;
      const checked = req.body?.checked;

      if (!Array.isArray(checked)) {
        return res.status(400).json({
          message: "Liste des présences invalide.",
        });
      }

      const ids = checked
        .map(Number)
        .filter((id: number) => Number.isSafeInteger(id) && id > 0);

      try {
        const fs = require("fs");
        const path = require("path");
        const dossier = path.join(process.cwd(), "data");

        fs.mkdirSync(dossier, { recursive: true });
        fs.writeFileSync(
          path.join(dossier, "appel-" + worker.id + ".json"),
          JSON.stringify(
            {
              workerId: worker.id,
              checked: ids,
              savedAt: new Date().toISOString(),
            },
            null,
            2
          )
        );

        return res.json({ ok: true, total: ids.length });
      } catch {
        return res.status(500).json({
          message: "Sauvegarde de l’appel impossible.",
        });
      }
    }
  );

'''
    if ancre not in texte:
        raise SystemExit("Ancre du serveur introuvable.")
    texte = texte.replace(ancre, route + ancre, 1)
    serveur.write_text(texte, encoding="utf-8")
    print("Route de synchronisation ajoutée au serveur.")
else:
    print("La route de synchronisation existe déjà.")

# --- Client ---
client = Path("client/src/pages/chef.tsx")
texte = client.read_text(encoding="utf-8")

if "synchroniserAppel" not in texte:
    ancre_etat = '''const [online, setOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );'''
    nouveau_etat = ancre_etat + '''
  const [syncStatus, setSyncStatus] = useState("");'''

    if ancre_etat not in texte:
        raise SystemExit("État online introuvable dans chef.tsx.")
    texte = texte.replace(ancre_etat, nouveau_etat, 1)

    ancre_effet = '''    return () => {
      window.removeEventListener("online", passerEnLigne);
      window.removeEventListener("offline", passerHorsLigne);
    };
  }, []);'''
    ajout = ancre_effet + '''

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

    if ancre_effet not in texte:
        raise SystemExit("Effet réseau introuvable dans chef.tsx.")
    texte = texte.replace(ancre_effet, ajout, 1)

    ancre_affichage = '''              {online
                ? "En ligne"
                : "Hors ligne — l’appel est sauvegardé sur ce téléphone"}
            </p>'''
    nouvelle_affichage = ancre_affichage + '''

            {syncStatus ? (
              <p className="text-xs font-semibold text-sky-300">
                {syncStatus}
              </p>
            ) : null}'''

    if ancre_affichage not in texte:
        raise SystemExit("Indicateur hors ligne introuvable dans chef.tsx.")
    texte = texte.replace(ancre_affichage, nouvelle_affichage, 1)

    client.write_text(texte, encoding="utf-8")
    print("Synchronisation automatique ajoutée au client.")
else:
    print("La synchronisation existe déjà dans chef.tsx.")
