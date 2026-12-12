import re, shutil
p = "client/src/pages/chef.tsx"
shutil.copy(p, p + ".bak-session-ouvrier")
s = open(p, encoding="utf-8").read()
new = """    const t = localStorage.getItem("envol_chef_token") || localStorage.getItem("envol_ouvrier_token");
    if (!t) return;
    setToken(t);
    setPhoto(localStorage.getItem("envol_chef_photo") || "");
    (async () => {
      try {
        let utilisateur: any = null;
        try {
          utilisateur = JSON.parse(localStorage.getItem("envol_chef_user") || "null");
        } catch {}
        if (!utilisateur) {
          const profil = await fetch("/api/ouvriers/profil", {
            headers: { Authorization: "Bearer " + t },
          });
          if (profil.ok) {
            const p = await profil.json();
            const deps = p.departements || [];
            utilisateur = {
              id: p.ouvrier?.id,
              nom: p.ouvrier?.nom,
              departement: deps[0]?.name || "",
              departments: deps,
            };
            localStorage.setItem("envol_chef_user", JSON.stringify(utilisateur));
          }
        }
        if (utilisateur) setChef(utilisateur);
        await charger(t);
        await chargerAnnonces(t);
      } catch {
        localStorage.removeItem("envol_chef_token");
        localStorage.removeItem("envol_chef_user");
        localStorage.removeItem("envol_chef_photo");
        setToken("");
        setChef(null);
        setTeam([]);
      }
    })();"""
s2, n = re.subn(r'const t = localStorage\.getItem\("envol_chef_token"\);.*?\}\)\(\);', new, s, count=1, flags=re.S)
assert n == 1, "bloc non trouve"
open(p, "w", encoding="utf-8").write(s2)
print("OK, bloc remplace :", n)
