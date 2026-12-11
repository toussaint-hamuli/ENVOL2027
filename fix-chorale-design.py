import re
p = "EspaceOuvrier.tsx"
s = open(p).read()

# 1. Ajouter l'icône Music
if "Music," not in s:
    s = s.replace(
        'import { MessageCircle, Megaphone, ScanLine, ArrowLeft } from "lucide-react";',
        'import { MessageCircle, Megaphone, ScanLine, ArrowLeft, Music } from "lucide-react";'
    )

# 2. Remplacer la section Chorale par une version design
start_marker = '<section className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 shadow">'
start = s.index(start_marker)
end = s.index('</section>', start) + len('</section>')

nouvelle = '''<section className="mb-8 overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-lg">
          <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-5 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20">
                <Music aria-hidden="true" size={24} />
              </span>
              <div>
                <h2 className="text-lg font-bold">Chorale</h2>
                <p className="text-sm text-white/80">Répertoire, répétitions et absences</p>
              </div>
            </div>
          </div>
          <div className="p-5">
            <div className="flex flex-wrap gap-2">
              {([["repertoire", "Répertoire"], ["repetitions", "Répétitions"], ["excuse", "Excuse d’absence"]] as const).map(([cle, label]) => (
                <button
                  key={cle}
                  type="button"
                  onClick={() => setVueChorale(cle)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                    vueChorale === cle
                      ? "bg-indigo-600 text-white shadow"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {vueChorale === "repertoire" && (
              <div className="mt-5 space-y-3">
                {choraleSongs.map((song) => (
                  <div key={song.id} className="rounded-2xl border border-gray-100 bg-gray-50 p-4 transition hover:shadow-md">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-gray-900">{song.titre}</p>
                        <p className="text-sm text-gray-600">
                          {song.artiste || "Artiste non renseigné"}
                        </p>
                      </div>
                      {song.tonalite && (
                        <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                          {song.tonalite}
                        </span>
                      )}
                    </div>
                    <div className="mt-3 flex gap-4">
                      {song.audioUrl && (
                        <a href={song.audioUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-indigo-600 underline">
                          Écouter
                        </a>
                      )}
                      {song.parolesUrl && (
                        <a href={song.parolesUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-indigo-600 underline">
                          Paroles
                        </a>
                      )}
                    </div>
                  </div>
                ))}
                {choraleSongs.length === 0 && (
                  <p className="rounded-2xl bg-gray-50 p-4 text-sm text-gray-600">Aucun chant pour le moment.</p>
                )}
              </div>
            )}
            {vueChorale === "repetitions" && (
              <div className="mt-5 space-y-3">
                {choraleRepetitions.map((rep) => (
                  <div key={rep.id} className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                    <p className="font-semibold text-gray-900">{rep.titre}</p>
                    <p className="mt-1 text-sm text-gray-600">
                      {rep.date} {rep.heure ? `à ${rep.heure}` : ""} — {rep.lieu || "Lieu non renseigné"}
                    </p>
                  </div>
                ))}
                {choraleRepetitions.length === 0 && (
                  <p className="rounded-2xl bg-gray-50 p-4 text-sm text-gray-600">Aucune répétition programmée.</p>
                )}
              </div>
            )}
            {vueChorale === "excuse" && (
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm text-amber-900">
                  Pour toute excuse d’absence, contactez un responsable de la chorale.
                </p>
              </div>
            )}
          </div>
        </section>'''

s = s[:start] + nouvelle + s[end:]
open(p, "w").write(s)
print("OK")
