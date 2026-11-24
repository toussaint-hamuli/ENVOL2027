from pathlib import Path
import re

p = Path("EspaceOuvrier.tsx")
s = p.read_text()

def corriger(m):
    bloc = m.group(0)
    return bloc.replace("required", "", 1)

nouveau = re.sub(
    r'value=\{departement\}[\s\S]*?</select>',
    corriger,
    s,
    count=1,
)

if nouveau == s:
    print("Le champ Département n'a pas été trouvé.")
else:
    p.write_text(nouveau)
    print("Le champ Département est maintenant facultatif.")
