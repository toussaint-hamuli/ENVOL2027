from pathlib import Path

p = Path("client/src/pages/participer.tsx")
s = p.read_text()

ancien = '''  const initial = window.location.hash.includes("contribution") ? "contribution" : "ouvrier";
  const [tab, setTab] = useState<"ouvrier" | "contribution">(initial);'''

nouveau = '''  const initial = window.location.hash.includes("contribution") ? "contribution" : "billet";
  const [tab, setTab] = useState<"billet" | "ouvrier" | "contribution">(initial);'''

if ancien in s:
    s = s.replace(ancien, nouveau, 1)
    p.write_text(s)
    print("La page Participer commence maintenant par le billet.")
elif 'const [tab, setTab] = useState<"billet" | "ouvrier" | "contribution">' in s:
    print("La page Participer commence déjà par le billet.")
else:
    print("Bloc à modifier non trouvé.")
