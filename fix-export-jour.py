from pathlib import Path
p = Path('server/routes.ts')
s = p.read_text()

old = '''        ws.columns = [
          { width: 7 },
          { width: 18 },
          { width: 22 },'''
new = '''        ws.columns = [
          { width: 7 },
          { width: 18 },
          { width: 10 },
          { width: 22 },'''
if old not in s:
    raise SystemExit('COLONNES INTROUVABLES')
s = s.replace(old, new, 1)

old = '''          ws.mergeCells(rowNumber, 1, rowNumber, 10);'''
new = '''          ws.mergeCells(rowNumber, 1, rowNumber, 11);'''
if old not in s:
    raise SystemExit('MERGE INTROUVABLE')
s = s.replace(old, new, 1)

old = '''          "N°", "Code du billet", "Nom", "Postnom", "Prénom",
          "Téléphone", "Quartier", "Église",
          "Date / heure du scan — CAT", "Scanné par",'''
new = '''          "N°", "Code du billet", "Jour", "Nom", "Postnom", "Prénom",
          "Téléphone", "Quartier", "Église",
          "Date / heure du scan — CAT", "Scanné par",'''
if old not in s:
    raise SystemExit('ENTETES INTROUVABLES')
s = s.replace(old, new, 1)

old = '''            index + 1,
            String(r.ticketCode || ""),
            String(r.nom || ""),'''
new = '''            index + 1,
            String(r.ticketCode || ""),
            "Jour " + Number(r.dayNumber || 1),
            String(r.nom || ""),'''
if old not in s:
    raise SystemExit('LIGNES INTROUVABLES')
s = s.replace(old, new, 1)

old = '''          to: { row: Math.max(10, ws.rowCount), column: 10 },'''
new = '''          to: { row: Math.max(10, ws.rowCount), column: 11 },'''
if old not in s:
    raise SystemExit('AUTOFILTER INTROUVABLE')
s = s.replace(old, new, 1)

p.write_text(s)
print('EXPORT JOUR AJOUTE')
