from pathlib import Path

p = Path("client/src/pages/admin.tsx")
s = p.read_text()

ancien = '''<button className="mr-1 h-8 rounded-full border border-border px-2 text-xs font-semibold text-nuit" onClick={() => { setPwWorker(w); setNewPw(""); }}>Nommer chef</button><button className="mr-1 h-8 rounded-full border border-border px-2 text-xs font-semibold text-nuit" onClick={() => { setChiefWorker(w); setChiefPosition("Chef principal"); }}>Mot de passe</button>'''

nouveau = '''<button className="mr-1 h-8 rounded-full border border-border px-2 text-xs font-semibold text-nuit" onClick={() => { setChiefWorker(w); setChiefPosition("Chef principal"); }}>Nommer comme chef</button><button className="mr-1 h-8 rounded-full border border-border px-2 text-xs font-semibold text-nuit" onClick={() => { setPwWorker(w); setNewPw(""); }}>Mot de passe</button>'''

if ancien in s:
    s = s.replace(ancien, nouveau, 1)
    p.write_text(s)
    print("Boutons corrigés.")
elif "Nommer comme chef" in s:
    print("Les boutons sont déjà corrigés.")
else:
    print("Boutons non trouvés.")
