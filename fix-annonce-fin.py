from pathlib import Path
p = Path('client/src/pages/admin.tsx')
s = p.read_text()

old = '''  activityId: null,
  registrationOpen: false,'''
new = '''  activityId: null,
  endDate: "",
  registrationOpen: false,'''
if old not in s:
    raise SystemExit('EMPTY ANNONCE INTROUVABLE')
s = s.replace(old, new, 1)

old = '''              <Field label="Date *"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} className="h-11 rounded-xl" data-testid="input-ann-date" /></Field>'''
new = '''              <Field label="Date de début *"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} className="h-11 rounded-xl" data-testid="input-ann-date" /></Field>
              <Field label="Date de fin (multi-jours)" hint="Laisse vide pour une activité d’un seul jour."><Input type="date" value={edit.endDate || ""} onChange={(e) => setEdit({ ...edit, endDate: e.target.value })} className="h-11 rounded-xl" data-testid="input-ann-end-date" /></Field>'''
if old not in s:
    raise SystemExit('DATE ANNONCE INTROUVABLE')
s = s.replace(old, new, 1)
p.write_text(s)
print('DATE DE FIN AJOUTEE')
