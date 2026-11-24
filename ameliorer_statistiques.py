from pathlib import Path

# --- Serveur ---
serveur = Path("server/storage.ts")
texte = serveur.read_text(encoding="utf-8")

if "workersConfirmed" not in texte:
    ancre = "      byDepartement: db.select({"
    ajout = '''      workersConfirmed: count(
        workers,
        eq(workers.statut, "confirme")
      ),
      workersPending:
        count(workers) -
        count(workers, eq(workers.statut, "confirme")),
''' + ancre

    if ancre not in texte:
        raise SystemExit("Ancre stats() introuvable dans storage.ts.")
    texte = texte.replace(ancre, ajout, 1)
    serveur.write_text(texte, encoding="utf-8")
    print("Statistiques serveur améliorées.")
else:
    print("Les statistiques serveur sont déjà améliorées.")

# --- Client ---
client = Path("client/src/pages/admin.tsx")
texte = client.read_text(encoding="utf-8")

if "workersConfirmed" not in texte:
    ancien_type = 'type Stats = { workers: number; contributions: number; announcements: number; activities: number; suggestionsPending: number; suggestionsApproved: number; byDepartement: { departement: string; c: number }[] };'
    nouveau_type = 'type Stats = { workers: number; workersConfirmed: number; workersPending: number; contributions: number; announcements: number; activities: number; attendance: number; suggestionsPending: number; suggestionsApproved: number; byDepartement: { departement: string; c: number }[] };'

    if ancien_type not in texte:
        raise SystemExit("Type Stats introuvable dans admin.tsx.")
    texte = texte.replace(ancien_type, nouveau_type, 1)

    ancre_cartes = '{ k: "contributions", label: "Contributions", v: data?.contributions, icon: HandHeart, s: "contributions" as SectionId, tone: "bg-jaune text-nuit" },'
    nouvelles_cartes = ancre_cartes + '''
    { k: "workersConfirmed", label: "Ouvriers confirmés", v: data?.workersConfirmed, icon: Users, s: "ouvriers" as SectionId, tone: "bg-emerald-600 text-white" },
    { k: "workersPending", label: "Ouvriers en attente", v: data?.workersPending, icon: Users, s: "ouvriers" as SectionId, tone: "bg-amber-500 text-white" },
    { k: "attendance", label: "Présences enregistrées", v: data?.attendance, icon: ScanLine, s: "activites" as SectionId, tone: "bg-sky-600 text-white" },'''

    if ancre_cartes not in texte:
        raise SystemExit("Carte contributions introuvable dans admin.tsx.")
    texte = texte.replace(ancre_cartes, nouvelles_cartes, 1)

    client.write_text(texte, encoding="utf-8")
    print("Tableau de bord administrateur amélioré.")
else:
    print("Les statistiques avancées sont déjà présentes dans admin.tsx.")
