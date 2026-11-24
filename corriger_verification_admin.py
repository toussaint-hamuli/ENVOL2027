from pathlib import Path

p = Path("EspaceOuvrier.tsx")
s = p.read_text()

# Retire la vérification mal placée dans chargerAnnonces
mauvais = '''
      if (resultat.requiresAdminLogin) {
        setNeedsAdminLogin(true);
        return;
      }'''

s = s.replace(mauvais, "", 1)

# Ajoute la vérification au bon endroit : dans seConnecter
marqueur = "async function seConnecter"
position = s.find(marqueur)

if position == -1:
    raise SystemExit("Fonction seConnecter introuvable.")

ligne = s.find("const resultat = await reponse.json();", position)

if ligne == -1:
    raise SystemExit("Réponse de connexion introuvable dans seConnecter.")

fin_ligne = s.find("\n", ligne) + 1

verification = '''
      if (resultat.requiresAdminLogin) {
        setNeedsAdminLogin(true);
        return;
      }
'''

s = s[:fin_ligne] + verification + s[fin_ligne:]

p.write_text(s)
print("Vérification administrateur déplacée au bon endroit.")
