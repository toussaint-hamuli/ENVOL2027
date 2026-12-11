import re
p = "EspaceOuvrier.tsx"
s = open(p).read()

# 1. Ajouter l'état vueChorale
if "vueChorale" not in s:
    s = s.replace(
        'const [choraleRepetitions, setChoraleRepetitions] = useState<any[]>([]);',
        'const [choraleRepetitions, setChoraleRepetitions] = useState<any[]>([]);\n  const [vueChorale, setVueChorale] = useState<"repertoire" | "repetitions" | "excuse">("repertoire");'
    )

# 2. Remplacer toute la section Chorale par une version à onglets
pattern = re.compile(
    r'\{appartenances\.some\(\(a\) => \(\(a as any\)\.departmentName === "Chorale" \|\| \(a as any\)\.name === "Chorale"\)\) && \(.*?</section>\s*\n\s*\)\}',
    re.S
)
nouvelle = '''{appartenances.some((a) => ((a as any).departmentName === "Chorale" || (a as any).name === "Chorale")) && (
        <section className="mb-8 rounded-2xl border border-white/20 bg-white/10 p-5">
          <h2 className="text-lg font-bold">Chorale</h2>
          <p className="mt-1 text-sm text-white/70">Espace réservé aux choristes.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {([["repertoire", "Répertoire"], ["repetitions", "Répétitions"], ["excuse", "Excuse d’absence"]] as const).map(([cle, label]) => (
              <button
                key={cle}
                type="button"
                onClick={() => setVueChorale(cle)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${vueChorale === cle ? "bg-amber-400 text-gray-900" : "bg-white/10 text-white"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {vueChorale === "repertoire" && (
            <div className="mt-4 space-y-3">
              {choraleSongs.map((song) => (
                <div key={song.id} className="rounded-xl border border-white/20 bg-white/5 p-3">
                  <p className="font-semibold">{song.titre}</p>
                  <p className="text-sm text-white/70">
                    {song.artiste || "Artiste non renseigné"} — {song.tonalite || "Tonalité non renseignée"}
                  </p>
                  {song.audioUrl && (
                    <a href={song.audioUrl} target="_blank" rel="noreferrer" className="text-sm text-amber-400 underline">Écouter</a>
                  )}
                  {song.parolesUrl && (
                    <a href={song.parolesUrl} target="_blank" rel="noreferrer" className="ml-3 text-sm text-amber-400 underline">Paroles</a>
                  )}
                </div>
              ))}
              {choraleSongs.length === 0 && (
                <p className="text-sm text-white/70">Aucun chant pour le moment.</p>
              )}
            </div>
          )}
          {vueChorale === "repetitions" && (
            <div className="mt-4 space-y-3">
              {choraleRepetitions.map((rep) => (
                <div key={rep.id} className="rounded-xl border border-white/20 bg-white/5 p-3">
                  <p className="font-semibold">{rep.titre}</p>
                  <p className="text-sm text-white/70">
                    {rep.date} {rep.heure ? `à ${rep.heure}` : ""} — {rep.lieu || "Lieu non renseigné"}
                  </p>
                </div>
              ))}
              {choraleRepetitions.length === 0 && (
                <p className="text-sm text-white/70">Aucune répétition programmée.</p>
              )}
            </div>
          )}
          {vueChorale === "excuse" && (
            <p className="mt-4 text-sm text-white/70">
              {"Pour toute excuse d’absence, contactez un responsable."}
            </p>
          )}
        </section>
      )}'''
s2, n = pattern.subn(nouvelle, s, count=1)
if n == 0:
    raise SystemExit("SECTION CHORALE INTROUVABLE")
open(p, "w").write(s2)
print("OK")
