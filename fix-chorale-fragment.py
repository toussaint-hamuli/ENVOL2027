import re
p = "EspaceOuvrier.tsx"
s = open(p).read()

s = re.sub(
    r'\{!estChorale && \(\n\s*<button',
    '{!estChorale && (\n              <>\n              <button',
    s, count=1
)

s = re.sub(
    r'onClose=\{\(\) => setScanOuvert\(false\)\}\s*/>\s*\n\s*\)\}\n\s*\)\}',
    'onClose={() => setScanOuvert(false)}\n              />\n              )}\n              </>\n            )}',
    s, count=1
)

open(p, "w").write(s)
print("OK")
