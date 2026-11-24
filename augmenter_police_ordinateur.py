from pathlib import Path

candidats = [
    Path("client/src/index.css"),
    Path("client/src/main.css"),
    Path("client/src/App.css"),
]

fichier = None

for candidat in candidats:
    if candidat.exists():
        fichier = candidat
        break

if fichier is None:
    raise SystemExit("Aucun fichier CSS principal trouvé.")

texte = fichier.read_text(encoding="utf-8")

if "ENVOL AGRANDISSEMENT ORDINATEUR" in texte:
    print("L’agrandissement pour ordinateur est déjà présent.")
else:
    texte += '''

/* ENVOL AGRANDISSEMENT ORDINATEUR */
@media (min-width: 1024px) {
  :root {
    font-size: 112.5%;
  }

  body {
    line-height: 1.6;
  }

  .max-w-md {
    max-width: 36rem;
  }

  .max-w-xl {
    max-width: 44rem;
  }

  .max-w-2xl {
    max-width: 48rem;
  }

  .max-w-3xl {
    max-width: 56rem;
  }

  .max-w-4xl {
    max-width: 64rem;
  }

  .max-w-5xl {
    max-width: 72rem;
  }

  .max-w-6xl {
    max-width: 80rem;
  }

  .max-w-7xl {
    max-width: 88rem;
  }
}
'''
    fichier.write_text(texte, encoding="utf-8")
    print("Police et dimensions augmentées pour ordinateur.")
