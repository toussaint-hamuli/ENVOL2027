import re
p = "EspaceOuvrier.tsx"
s = open(p).read()

# 1. Ajouter estChorale avant marquerAnnoncesLues
if "const estChorale" not in s:
    s = s.replace(
        "function marquerAnnoncesLues()",
        'const estChorale = appartenances.some((a) => (a as any).departmentName === "Chorale");\n\n  function marquerAnnoncesLues()'
    )

# 2. Encadrer le bloc scanner avec !estChorale (regex souple)
pattern = re.compile(
    r'<button type="button"\s*\n\s*onClick=\{\(\) => setScanOuvert\(true\)\}.*?onClose=\{\(\) => setScanOuvert\(false\)\}\s*/>\s*\n\s*\)\}',
    re.S
)
m = pattern.search(s)
if not m:
    raise SystemExit("BLOC SCANNER INTROUVABLE")
block = m.group(0)
wrapped = '{!estChorale && (\n              ' + block + '\n            )}'
s = s[:m.start()] + wrapped + s[m.end():]

open(p, "w").write(s)
print("OK")
