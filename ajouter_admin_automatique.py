from pathlib import Path

p = Path("server/index.ts")
s = p.read_text()

if 'from "./storage"' not in s:
    s = s.replace(
        'import { registerRoutes } from "./routes";',
        'import { registerRoutes, hashPassword } from "./routes";\nimport { storage } from "./storage";',
        1,
    )

marqueur = "await registerRoutes(httpServer, app);"
position = s.find(marqueur)

if position == -1:
    raise SystemExit("Impossible de trouver registerRoutes.")

fin = position + len(marqueur)

bloc = '''

  const adminUsername = process.env.ADMIN_USERNAME;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (adminUsername && adminPassword && !storage.getAdminByUsername(adminUsername)) {
    storage.createAdmin(adminUsername, hashPassword(adminPassword));
    log(`Administrateur ${adminUsername} créé.`);
  }
'''

if "ADMIN_USERNAME" not in s:
    s = s[:fin] + bloc + s[fin:]
    p.write_text(s)
    print("Création automatique de l'administrateur ajoutée.")
else:
    print("La création automatique existe déjà.")
