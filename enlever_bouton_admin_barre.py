from pathlib import Path

p = Path("client/src/components/AddToHomeScreen.tsx")
s = p.read_text()

ancien = '''      <button
        onClick={allerAdmin}
        aria-label="Espace administrateur"
        title="Espace administrateur"
        style={{
          backgroundColor: "rgba(255,255,255,0.12)",
          color: "#ffffff",
          border: "1px solid rgba(255,255,255,0.2)",
          borderRadius: "10px",
          padding: "10px",
          fontSize: "14px",
          cursor: "pointer",
        }}
      >
        🔐
      </button>

'''

if ancien in s:
    s = s.replace(ancien, "", 1)
    p.write_text(s)
    print("Bouton administrateur supprimé de la barre publique.")
elif "allerAdmin" not in s:
    print("Le bouton administrateur est déjà supprimé.")
else:
    print("Bouton administrateur non trouvé.")
