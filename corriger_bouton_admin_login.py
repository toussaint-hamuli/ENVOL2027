from pathlib import Path

p = Path("client/src/pages/admin-login.tsx")
s = p.read_text()

ancien = '''          <button
            type="submit"
            disabled={chargement}
            className="w-full rounded-lg bg-orange-600 p-3 font-bold text-white disabled:opacity-60"
          >
            {chargement ? "Connexion..." : "Se connecter"}
          </button>'''

nouveau = '''          <button
            type="submit"
            disabled={chargement}
            style={{
              width: "100%",
              backgroundColor: "#ea580c",
              color: "#ffffff",
              padding: "12px",
              borderRadius: "8px",
              fontWeight: "700",
              border: "none",
              opacity: chargement ? 0.6 : 1,
            }}
          >
            {chargement ? "Connexion..." : "Se connecter"}
          </button>'''

if ancien in s:
    s = s.replace(ancien, nouveau, 1)
    p.write_text(s)
    print("Bouton Se connecter corrigé.")
elif 'backgroundColor: "#ea580c"' in s:
    print("Le bouton est déjà corrigé.")
else:
    print("Bouton non trouvé.")
