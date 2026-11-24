from pathlib import Path

p = Path("client/src/components/Participate.tsx")
s = p.read_text()

ancien = '''export function ParticipateForms({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const [showTicket, setShowTicket] = useState(false);'''

nouveau = '''export function ParticipateForms({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const [showTicket, setShowTicket] = useState((tab as string) === "billet");'''

if ancien in s:
    s = s.replace(ancien, nouveau, 1)
    p.write_text(s)
    print("La page Participer ouvrira directement le billet.")
elif 'useState((tab as string) === "billet")' in s:
    print("Le billet est déjà l’onglet par défaut.")
else:
    print("Bloc à modifier non trouvé.")
