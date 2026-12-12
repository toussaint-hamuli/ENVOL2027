import re, shutil
p = "client/src/pages/chef.tsx"
shutil.copy(p, p + ".bak-annonces-departement")
s = open(p, encoding="utf-8").read()

s, n1 = re.subn(r'(async function chargerAnnonces\(t: string\)[\s\S]*?fetch\("/)api/worker/messages', r'\1api/ouvriers/annonces', s, count=1)
assert n1 == 1, "chargerAnnonces introuvable"

s, n2 = re.subn(r'(async function publierAnnonce\(\)[\s\S]*?fetch\("/)api/worker/messages', r'\1api/ouvriers/annonces', s, count=1)
assert n2 == 1, "publierAnnonce introuvable"

old = 'body: JSON.stringify(announcement),'
new = """body: JSON.stringify({
          departmentId: (((chef?.departments || []).find((d: any) => String(d.chief_position || "").trim() !== "") || (chef?.departments || [])[0] || {}) as any).id,
          title: announcement.title,
          content: announcement.content,
        }),"""
assert old in s, "body introuvable"
s = s.replace(old, new, 1)

open(p, "w", encoding="utf-8").write(s)
print("OK charger:", n1, "publier:", n2)
