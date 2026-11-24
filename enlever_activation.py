from pathlib import Path
import re

p = Path("server/routes.ts")
s = p.read_text()

avant = s

# Retire la vérification d'activation dans la connexion avec département
s = re.sub(
    r"\n\s*if \(!worker\.account_enabled\) \{\s*return res\.status\(403\)\.json\(\{ message: \"Ton compte n'est pas encore valide par ton chef\.\" \}\);\s*\}",
    "",
    s,
)

# Retire la vérification d'activation dans la connexion sans département
s = re.sub(
    r"\n\s*if \(!worker\.account_enabled\) \{\s*return res\.status\(403\)\.json\(\{ message: \"Ton compte n'est pas encore activé par l'administration\.\" \}\);\s*\}",
    "",
    s,
)

if s == avant:
    print("Aucune condition d'activation trouvée.")
else:
    p.write_text(s)
    print("La condition d'activation a été retirée.")
