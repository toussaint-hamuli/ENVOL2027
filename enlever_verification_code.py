from pathlib import Path

p = Path("server/routes.ts")
s = p.read_text()

ancien = '''    if (!verifyPassword(String(code), worker.password_hash)) {
      return res.status(401).json({
        message: "Nom, département ou code incorrect.",
      });
    }

'''

if ancien in s:
    s = s.replace(ancien, "", 1)
    p.write_text(s)
    print("Vérification du code ouvrier supprimée.")
else:
    print("La vérification du code est déjà supprimée ou non trouvée.")
