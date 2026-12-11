p = "EspaceOuvrier.tsx"
s = open(p).read()

# 1. Etat du filtre
if "activiteFiltre" not in s:
    s = s.replace(
        'const [choraleSongs, setChoraleSongs] = useState<any[]>([]);',
        'const [choraleSongs, setChoraleSongs] = useState<any[]>([]);\n  const [activiteFiltre, setActiviteFiltre] = useState("");',
        1
    )

# 2. Selecteur de filtre + liste filtree
if 'Toutes les activités' not in s:
    s = s.replace(
        '{choraleSongs.map((song) => (',
        '''<select
                    style={{
                      padding: "10px 12px",
                      borderRadius: 12,
                      border: "1px solid #e5e7eb",
                      background: "#ffffff",
                      fontSize: 14,
                      color: "#0f172a",
                    }}
                    value={activiteFiltre}
                    onChange={(e) => setActiviteFiltre(e.target.value)}
                  >
                    <option value="">Toutes les activités</option>
                    {Array.from(new Set(choraleSongs.map((s2: any) => s2.activity_titre || "Sans activité"))).map((act) => (
                      <option key={act} value={act}>{act}</option>
                    ))}
                  </select>
                  {choraleSongs.filter((song: any) => !activiteFiltre || (song.activity_titre || "Sans activité") === activiteFiltre).map((song) => (''',
        1
    )

# 3. Message vide selon filtre
s = s.replace(
    '{choraleSongs.length === 0 && (',
    '{choraleSongs.filter((song: any) => !activiteFiltre || (song.activity_titre || "Sans activité") === activiteFiltre).length === 0 && (',
    1
)

# 4. Afficher l'activite sous le titre
if 'activity_titre' not in s:
    s = s.replace(
        '<p style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>{song.titre}</p>',
        '<p style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>{song.titre}</p>\n<p style={{ margin: "2px 0 0", fontSize: 12, color: "#64748b" }}>{song.activity_titre || "Sans activité"}</p>',
        1
    )

open(p, "w").write(s)
print("FILTRE OUVRIER OK")
