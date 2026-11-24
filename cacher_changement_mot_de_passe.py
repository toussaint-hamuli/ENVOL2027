from pathlib import Path

p = Path("client/src/pages/admin-login.tsx")
s = p.read_text()

if 'const [afficherChangement, setAfficherChangement] = useState(false);' not in s:
    s = s.replace(
        'const [chargementMotDePasse, setChargementMotDePasse] = useState(false);',
        'const [chargementMotDePasse, setChargementMotDePasse] = useState(false);\n  const [afficherChangement, setAfficherChangement] = useState(false);',
        1,
    )

ancien = '''        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="mb-2 text-center text-xl font-bold text-slate-900">
            Changer le mot de passe administrateur
          </h2>'''

nouveau = '''        {afficherChangement ? (
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="mb-2 text-center text-xl font-bold text-slate-900">
            Changer le mot de passe administrateur
          </h2>'''

if ancien in s:
    s = s.replace(ancien, nouveau, 1)

ancien_fin = '''          </form>
        </div>
      </div>
    </div>
  );
}'''

nouveau_fin = '''          </form>
        </div>
        ) : (
          <div className="text-center">
            <button
              type="button"
              onClick={() => setAfficherChangement(true)}
              style={{
                background: "none",
                border: "none",
                color: "#ea580c",
                fontWeight: "600",
                fontSize: "14px",
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              Changer le mot de passe administrateur
            </button>
          </div>
        )}
      </div>
    </div>
  );
}'''

if ancien_fin in s:
    s = s.replace(ancien_fin, nouveau_fin, 1)
    p.write_text(s)
    print("Changement de mot de passe caché derrière un lien.")
else:
    print("Bloc de fin non trouvé.")
