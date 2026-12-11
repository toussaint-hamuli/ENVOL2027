from pathlib import Path
p = Path('client/src/pages/participer-annonce.tsx')
s = p.read_text()

old = '''        subtitle={`${announcement.date || ""}${announcement.lieu ? ` · ${announcement.lieu}` : ""}`}'''
new = '''        subtitle={`${(() => {
          const start = announcement.date;
          const end = (announcement as any).endDate;
          if (!start) return "";
          if (!end || end === start) return start;
          return `Du ${start} au ${end}`;
        })()}${announcement.lieu ? ` · ${announcement.lieu}` : ""}`}'''
if old not in s:
    raise SystemExit('LIGNE SUBTITLE INTROUVABLE')
s = s.replace(old, new, 1)
p.write_text(s)
print('PERIODE AJOUTEE')
