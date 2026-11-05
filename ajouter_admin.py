from pathlib import Path
import re

# --- server/routes.ts ---
p = Path("server/routes.ts")
s = p.read_text()

new_login = '''app.post("/api/ouvriers/connexion", (req, res) => {
  const { telephone = "", motDePasse = "", departement = "" } = req.body || {};

  const adminWhatsapp = String(process.env.ADMIN_WHATSAPP || "").trim();
  const numero = String(telephone).trim();

  if (adminWhatsapp && numero === adminWhatsapp) {
    const adminWorker: any = storage.getWorkerByWhatsapp(numero);

    if (!adminWorker || !adminWorker.password_hash) {
      return res.status(401).json({
        message: "Crée d'abord un compte ouvrier avec ce numéro administrateur.",
      });
    }

    if (!verifyPassword(String(motDePasse), adminWorker.password_hash)) {
      return res.status(401).json({
        message: "Numero ou code incorrect.",
      });
    }

    return res.json({
      requiresAdminLogin: true,
      telephone: numero,
    });
  }

  const worker: any = storage.findWorkerByWhatsappAndDepartment(
    numero,
    String(departement).trim()
  );

  if (!worker || !worker.password_hash) {
    return res.status(401).json({ message: "Numero, departement ou code incorrect." });
  }

  if (!worker.account_enabled) {
    return res.status(403).json({ message: "Ton compte n'est pas encore valide par ton chef." });
  }

  if (!verifyPassword(String(motDePasse), worker.password_hash)) {
    return res.status(401).json({ message: "Numero, departement ou code incorrect." });
  }

  const departments = storage.getWorkerDepartments(worker.id);
  const token = crypto.randomBytes(24).toString("hex");

  workerSessions.set(token, {
    workerId: worker.id,
    nom: worker.nom,
    departments,
    exp: Date.now() + SESSION_TTL,
  });

  res.json({
    token,
    ouvrier: {
      id: worker.id,
      nom: worker.nom,
      whatsapp: worker.whatsapp,
      departement: worker.departement,
    },
  });
});

'''

s = re.sub(
    r'app\.post\("/api/ouvriers/connexion".*?\n// Profil de l\'ouvrier connecte',
    new_login + "// Profil de l'ouvrier connecte",
    s,
    count=1,
    flags=re.S,
)
p.write_text(s)

# --- EspaceOuvrier.tsx ---
p = Path("EspaceOuvrier.tsx")
s = p.read_text()

if 'from "./client/src/lib/queryClient"' not in s:
    s = 'import { setAuthToken } from "./client/src/lib/queryClient";\n' + s

s = s.replace(
    "const [chargement, setChargement] = useState(false);",
    """const [chargement, setChargement] = useState(false);
  const [needsAdminLogin, setNeedsAdminLogin] = useState(false);
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");""",
    1,
)

s = s.replace(
    "const resultat = await reponse.json();",
    """const resultat = await reponse.json();

      if (resultat.requiresAdminLogin) {
        setNeedsAdminLogin(true);
        return;
      }""",
    1,
)

admin_fn = '''async function seConnecterAdmin(e: FormEvent) {
    e.preventDefault();
    setErreur("");
    setChargement(true);

    try {
      const reponse = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: adminUsername,
          password: adminPassword,
        }),
      });

      const resultat = await reponse.json();

      if (!reponse.ok) {
        throw new Error(resultat.message || "Identifiants administrateur incorrects.");
      }

      setAuthToken(resultat.token);
      window.location.hash = "#/admin";
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Erreur lors de la connexion administrateur."
      );
    } finally {
      setChargement(false);
    }
  }

  async function publierAnnonce'''

s = s.replace("async function publierAnnonce", admin_fn, 1)

s = re.sub(
    r'(value=\{departement\}[\s\S]*?onChange=\{\(e\) => setDepartement\(e\.target\.value\)\})(\s*)required',
    r"\1\2",
    s,
    count=1,
)

admin_form = '''{needsAdminLogin && (
              <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
                <h3 className="mb-3 font-bold text-orange-700">
                  Deuxième authentification administrateur
                </h3>

                <form onSubmit={seConnecterAdmin} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Identifiant administrateur
                    </label>
                    <input
                      value={adminUsername}
                      onChange={(e) => setAdminUsername(e.target.value)}
                      required
                      className="w-full rounded-lg border p-3"
                      placeholder="Identifiant administrateur"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Mot de passe administrateur
                    </label>
                    <input
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      required
                      className="w-full rounded-lg border p-3"
                      placeholder="Mot de passe administrateur"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={chargement}
                    className="w-full rounded-lg bg-orange-600 p-3 font-bold text-white"
                  >
                    Accéder à l’administration
                  </button>
                </form>
              </div>
            )}

              <button
                type="submit"'''

s = s.replace('<button\n                type="submit"', admin_form, 1)

p.write_text(s)
print("Modifications ajoutées avec succès.")
