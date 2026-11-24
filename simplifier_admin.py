from pathlib import Path

p = Path("server/routes.ts")
s = p.read_text()

ancien = '''  if (adminWhatsapp && numero === adminWhatsapp) {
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
  }'''

nouveau = '''  if (adminWhatsapp && numero === adminWhatsapp) {
    return res.json({
      requiresAdminLogin: true,
      telephone: numero,
    });
  }'''

if ancien in s:
    s = s.replace(ancien, nouveau, 1)
    p.write_text(s)
    print("L'administrateur peut maintenant se connecter sans compte ouvrier.")
else:
    print("Le bloc à modifier n'a pas été trouvé.")
