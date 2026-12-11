p = "EspaceOuvrier.tsx"
s = open(p).read()

# 1. Sauvegarde du jeton + scroll en haut à la connexion
if 'localStorage.setItem("envol_ouvrier_token"' not in s:
    s = s.replace(
        "      setJeton(token);",
        '      setJeton(token);\n      localStorage.setItem("envol_ouvrier_token", token);\n      window.scrollTo(0, 0);',
        1
    )

# 2. Restauration de session au chargement
if "envol_ouvrier_token" in s and "Restauration de session" not in s:
    restore = '''  // Restauration de session au chargement
  useEffect(() => {
    const token = localStorage.getItem("envol_ouvrier_token");
    if (!token) return;
    setJeton(token);
    fetch("/api/ouvriers/profil", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const profil = await r.json();
        setOuvrier(profil.ouvrier);
        setAppartenances(profil.departements || []);
        await chargerAnnonces(token);
        await chargerMessages(token);
      })
      .catch(() => localStorage.removeItem("envol_ouvrier_token"));
  }, []);

'''
    s = s.replace("  async function seConnecter(e: FormEvent) {", restore + "  async function seConnecter(e: FormEvent) {", 1)

# 3. Suppression du jeton à la déconnexion
if 'localStorage.removeItem("envol_ouvrier_token")' not in s:
    s = s.replace(
        '      setJeton("");',
        '      setJeton("");\n      localStorage.removeItem("envol_ouvrier_token");',
        1
    )

open(p, "w").write(s)
print("OK")
