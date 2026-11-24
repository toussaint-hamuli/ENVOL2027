from pathlib import Path

# --- Profil du chef ---
chef = Path("client/src/pages/chef.tsx")
texte = chef.read_text(encoding="utf-8")

if "Mon profil" not in texte:
    ancre = '''<div className="rounded-2xl border border-white/20 bg-white/10 p-4">
            <p className="text-sm text-white/70">Cochés à l’appel</p>'''

    profil = '''<div className="rounded-2xl border border-white/20 bg-white/10 p-4">
          <h2 className="text-lg font-bold">Mon profil</h2>
          <div className="mt-3 space-y-1 text-sm text-white/80">
            <p>
              <span className="font-semibold text-white">Nom :</span>{" "}
              {chef?.nom || "Chef de département"}
            </p>
            <p>
              <span className="font-semibold text-white">Département :</span>{" "}
              {chef?.departement || "Non renseigné"}
            </p>
            <p>
              <span className="font-semibold text-white">WhatsApp :</span>{" "}
              {chef?.whatsapp || "Non renseigné"}
            </p>
            <p>
              <span className="font-semibold text-white">Rôle :</span> Chef de département
            </p>
            <p>
              <span className="font-semibold text-white">Ouvriers :</span>{" "}
              {team.length}
            </p>
            <p>
              <span className="font-semibold text-white">Cochés à l’appel :</span>{" "}
              {checked.length}
            </p>
          </div>
        </div>

        ''' + ancre

    if ancre not in texte:
        raise SystemExit("Ancre du profil chef introuvable.")
    texte = texte.replace(ancre, profil, 1)
    chef.write_text(texte, encoding="utf-8")
    print("Profil du chef ajouté.")
else:
    print("Le profil du chef existe déjà.")

# --- Profil administrateur ---
admin = Path("client/src/pages/admin.tsx")
texte = admin.read_text(encoding="utf-8")

if "Profil administrateur" not in texte:
    ancre = '<div className="grid gap-4 grid-cols-2 xl:grid-cols-4">'
    profil = '''<div className="rounded-2xl bg-white border border-card-border p-4 sm:p-5 shadow-soft">
        <h2 className="text-lg font-bold text-nuit">Profil administrateur</h2>
        <div className="mt-3 grid gap-1 text-sm text-muted-foreground">
          <p>
            <span className="font-semibold text-nuit">Identifiant :</span> Administrateur
          </p>
          <p>
            <span className="font-semibold text-nuit">Rôle :</span> Administrateur général
          </p>
          <p>
            <span className="font-semibold text-nuit">Application :</span> ENVOL 2027
          </p>
          <p>
            <span className="font-semibold text-nuit">Date :</span>{" "}
            {new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(new Date())}
          </p>
        </div>
      </div>

      ''' + ancre

    if ancre not in texte:
        raise SystemExit("Ancre du profil administrateur introuvable.")
    texte = texte.replace(ancre, profil, 1)
    admin.write_text(texte, encoding="utf-8")
    print("Profil administrateur ajouté.")
else:
    print("Le profil administrateur existe déjà.")
