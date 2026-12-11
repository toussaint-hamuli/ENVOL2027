from pathlib import Path
p = Path('shared/schema.ts')
s = p.read_text()

old = '''  date: z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/, "Date invalide"),
  lieu: opt(140),'''
new = '''  date: z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/, "Date invalide"),
  endDate: z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/, "Date de fin invalide").nullable().optional(),
  lieu: opt(140),'''
if old not in s:
    raise SystemExit('SCHEMA ANNONCE INTROUVABLE')
s = s.replace(old, new, 1)
p.write_text(s)
print('ENDDATE ZOD AJOUTE')
