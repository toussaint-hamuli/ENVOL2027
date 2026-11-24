from pathlib import Path

fichier = Path("client/src/pages/admin.tsx")
texte = fichier.read_text(encoding="utf-8")

debut = texte.find(
    '<div className="rounded-2xl bg-white border border-card-border p-4 sm:p-5 shadow-soft">'
)

if debut == -1:
    print("Le profil administrateur n’est pas présent.")
else:
    ancre = '<div className="grid gap-4 grid-cols-2 xl:grid-cols-4">'
    fin = texte.find(ancre, debut)

    if fin == -1:
        raise SystemExit("Impossible de trouver la fin du profil administrateur.")

    texte = texte[:debut] + texte[fin:]
    fichier.write_text(texte, encoding="utf-8")
    print("Profil administrateur retiré temporairement.")
