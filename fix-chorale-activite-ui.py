p = "client/src/pages/chef.tsx"
s = open(p).read()

# 1. Etat activites
if "choraleActivities" not in s:
    s = s.replace(
        'const [choraleSongs, setChoraleSongs] = useState<any[]>([]);',
        'const [choraleSongs, setChoraleSongs] = useState<any[]>([]);\n  const [choraleActivities, setChoraleActivities] = useState<any[]>([]);',
        1
    )

# 2. Fetch activites dans le useEffect
if 'fetch("/api/activities")' not in s:
    s = s.replace(
        '}, [token, estChorale]);',
        '''fetch("/api/activities")
        .then((r) => r.json())
        .then((d) => setChoraleActivities(Array.isArray(d) ? d : []))
        .catch(() => {});
  }, [token, estChorale]);''',
        1
    )

# 3. activityId dans l'etat nouveauChant (initial + reset)
s = s.replace(
    'titre: "", artiste: "", tonalite: ""',
    'titre: "", activityId: "", artiste: "", tonalite: ""'
)

# 4. Envoi de activityId a l'API
s = s.replace(
    'body: JSON.stringify(nouveauChant),',
    'body: JSON.stringify({ ...nouveauChant, activityId: nouveauChant.activityId ? Number(nouveauChant.activityId) : null }),',
    1
)

# 5. Selecteur d'activite dans le formulaire
if 'Activité liée' not in s:
    s = s.replace(
        '<button type="button" onClick={ajouterChant}',
        '''<select className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" value={nouveauChant.activityId || ""} onChange={(e) => setNouveauChant({ ...nouveauChant, activityId: e.target.value })}>
              <option value="">— Activité liée —</option>
              {choraleActivities.map((a) => (
                <option key={a.id} value={a.id}>{a.title}</option>
              ))}
            </select>
          <button type="button" onClick={ajouterChant}''',
        1
    )

# 6. Afficher l'activite dans la liste des chants
if 'activity_titre' not in s:
    s = s.replace(
        '<p className="font-semibold">{song.titre}</p>',
        '<p className="font-semibold">{song.titre}</p>\n                <p className="text-xs text-white/60">{song.activity_titre || "Sans activité"}</p>',
        1
    )

open(p, "w").write(s)
print("CHEF UI OK")
