from pathlib import Path

p = Path("server/routes.ts")
s = p.read_text()

debut = s.find('app.post("/api/ouvriers/connexion"')
fin = s.find("// Profil de l'ouvrier connecte", debut)

if debut == -1 or fin == -1:
    raise SystemExit("Impossible de trouver la route de connexion ouvrier.")

nouvelle_route = '''app.post("/api/ouvriers/connexion", (req, res) => {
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

s = s[:debut] + nouvelle_route + s[fin:]
p.write_text(s)

print("Route serveur corrigée avec succès.")
