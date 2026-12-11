p = "EspaceOuvrier.tsx"
s = open(p).read()

start_marker = '<section className="mb-8 overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-lg">'
start = s.index(start_marker)
end = s.index('</section>', start) + len('</section>')

nouvelle = '''<section style={{
          marginBottom: 32,
          borderRadius: 24,
          overflow: "hidden",
          border: "1px solid #e5e7eb",
          background: "#ffffff",
          boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
        }}>
          <div style={{
            background: "linear-gradient(90deg, #4f46e5, #7c3aed, #c026d3)",
            padding: "20px 24px",
            color: "#ffffff",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 44,
                height: 44,
                borderRadius: 16,
                background: "rgba(255,255,255,0.2)",
              }}>
                <Music aria-hidden="true" size={24} />
              </span>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Chorale</h2>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "rgba(255,255,255,0.85)" }}>
                  Répertoire, répétitions et absences
                </p>
              </div>
            </div>
          </div>
          <div style={{ padding: 20 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {([["repertoire", "Répertoire"], ["repetitions", "Répétitions"], ["excuse", "Excuse d’absence"]] as const).map(([cle, label]) => (
                <button
                  key={cle}
                  type="button"
                  onClick={() => setVueChorale(cle)}
                  style={{
                    borderRadius: 999,
                    padding: "8px 16px",
                    fontSize: 14,
                    fontWeight: 700,
                    border: "none",
                    cursor: "pointer",
                    background: vueChorale === cle ? "#4f46e5" : "#f1f5f9",
                    color: vueChorale === cle ? "#ffffff" : "#334155",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {vueChorale === "repertoire" && (
              <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 12 }}>
                {choraleSongs.map((song) => (
                  <div key={song.id} style={{
                    borderRadius: 16,
                    border: "1px solid #e5e7eb",
                    background: "#f8fafc",
                    padding: 16,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                      <div>
                        <p style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>{song.titre}</p>
                        <p style={{ margin: "4px 0 0", fontSize: 13, color: "#475569" }}>
                          {song.artiste || "Artiste non renseigné"}
                        </p>
                      </div>
                      {song.tonalite && (
                        <span style={{
                          borderRadius: 999,
                          background: "#e0e7ff",
                          color: "#4338ca",
                          padding: "4px 12px",
                          fontSize: 12,
                          fontWeight: 700,
                        }}>
                          {song.tonalite}
                        </span>
                      )}
                    </div>
                    <div style={{ marginTop: 12, display: "flex", gap: 16 }}>
                      {song.audioUrl && (
                        <a href={song.audioUrl} target="_blank" rel="noreferrer" style={{ color: "#4f46e5", fontWeight: 700, fontSize: 13 }}>
                          Écouter
                        </a>
                      )}
                      {song.parolesUrl && (
                        <a href={song.parolesUrl} target="_blank" rel="noreferrer" style={{ color: "#4f46e5", fontWeight: 700, fontSize: 13 }}>
                          Paroles
                        </a>
                      )}
                    </div>
                  </div>
                ))}
                {choraleSongs.length === 0 && (
                  <p style={{ margin: 0, color: "#475569", fontSize: 14 }}>Aucun chant pour le moment.</p>
                )}
              </div>
            )}
            {vueChorale === "repetitions" && (
              <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 12 }}>
                {choraleRepetitions.map((rep) => (
                  <div key={rep.id} style={{
                    borderRadius: 16,
                    border: "1px solid #e5e7eb",
                    background: "#f8fafc",
                    padding: 16,
                  }}>
                    <p style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>{rep.titre}</p>
                    <p style={{ margin: "4px 0 0", fontSize: 13, color: "#475569" }}>
                      {rep.date} {rep.heure ? `à ${rep.heure}` : ""} — {rep.lieu || "Lieu non renseigné"}
                    </p>
                  </div>
                ))}
                {choraleRepetitions.length === 0 && (
                  <p style={{ margin: 0, color: "#475569", fontSize: 14 }}>Aucune répétition programmée.</p>
                )}
              </div>
            )}
            {vueChorale === "excuse" && (
              <div style={{
                marginTop: 20,
                borderRadius: 16,
                border: "1px solid #fcd34d",
                background: "#fffbeb",
                padding: 16,
              }}>
                <p style={{ margin: 0, fontSize: 14, color: "#92400e" }}>
                  Pour toute excuse d’absence, contactez un responsable de la chorale.
                </p>
              </div>
            )}
          </div>
        </section>'''

s = s[:start] + nouvelle + s[end:]
open(p, "w").write(s)
print("OK")
