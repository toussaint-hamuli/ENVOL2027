from pathlib import Path
import re

p = Path("EspaceOuvrier.tsx")
s = p.read_text()

# 1. Transforme le formulaire admin imbriqué en simple bloc
s = s.replace(
    '<form onSubmit={seConnecterAdmin} className="space-y-3">',
    '<div className="space-y-3">',
    1,
)

# 2. Ferme ce bloc au lieu du formulaire imbriqué
s = re.sub(
    r'(Accéder à l’administration\s*</button>\s*)</form>',
    r"\1</div>",
    s,
    count=1,
)

# 3. Le bouton admin ne doit plus soumettre le formulaire ouvrier
s = re.sub(
    r'(seConnecterAdmin[\s\S]*?<button\s*)type="submit"',
    r'\1type="button" onClick={(e) => seConnecterAdmin(e)}',
    s,
    count=1,
)

p.write_text(s)
print("Formulaire administrateur corrigé.")
