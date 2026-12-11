from pathlib import Path
p = Path('client/src/pages/admin.tsx')
s = p.read_text()

old = '''    mutationFn: (a: any) => { const { id, ...body } = a; return id ? apiRequest("PATCH", `/api/admin/announcements/${id}`, body) : apiRequest("POST", "/api/admin/announcements", body); },'''
new = '''    mutationFn: (a: any) => { const { id, ...body } = a; body.endDate = body.endDate || null; return id ? apiRequest("PATCH", `/api/admin/announcements/${id}`, body) : apiRequest("POST", "/api/admin/announcements", body); },'''
if old not in s:
    raise SystemExit('MUTATION ANNONCE INTROUVABLE')
s = s.replace(old, new, 1)
p.write_text(s)
print('ENDDATE NULL CORRIGE')
