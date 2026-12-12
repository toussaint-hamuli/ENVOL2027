import re, shutil

p = "server/routes.ts"
shutil.copy(p, p + ".bak-annonces-ouvrier")
s = open(p, encoding="utf-8").read()

block = """
  // Annonces accessibles a l'ouvrier
  app.get("/api/ouvriers/annonces", requireWorker, async (req, res) => {
    const w = (req as any).worker;
    res.json(await storage.listDepartmentAnnouncements(w.workerId));
  });

  // Consulter les messages de tous les ouvriers
  app.get("/api/ouvriers/messages", requireWorker, async (_req, res) => {
    const messages = await storage.listWorkerMessages(100);
    res.json(messages.reverse());
  });

  // Envoyer un message dans la discussion generale
  app.post("/api/ouvriers/messages", requireWorker, async (req, res) => {
    const w = (req as any).worker;
    const message = String(req.body?.message || "").trim();
    if (!message) {
      return res.status(400).json({ message: "Le message ne peut pas etre vide." });
    }
    if (message.length > 2000) {
      return res.status(400).json({ message: "Le message ne doit pas depasser 2000 caracteres." });
    }
    await storage.addWorkerMessage(w.workerId, message);
    return res.status(201).json({ ok: true, message: "Message envoye." });
  });

  // Publication d'une annonce par un responsable de departement
  app.post("/api/ouvriers/annonces", requireWorker, async (req, res) => {
    const w = (req as any).worker;
    const departmentId = Number(req.body?.departmentId);
    const title = String(req.body?.title || "").trim();
    const content = String(req.body?.content || "").trim();
    if (!Number.isInteger(departmentId) || departmentId <= 0 || !title || !content) {
      return res.status(400).json({ message: "Informations invalides." });
    }
    if (title.length > 120 || content.length > 5000) {
      return res.status(400).json({ message: "Le titre ou le contenu est trop long." });
    }
    const departments = await storage.getWorkerDepartments(w.workerId);
    const membership = departments.find((d: any) => d.id === departmentId);
    if (!membership || membership.role !== "responsable" || !["principal", "adjoint"].includes(membership.chief_position)) {
      return res.status(403).json({ message: "Tu n'es pas autorise a publier dans ce departement." });
    }
    await storage.createDepartmentAnnouncement(departmentId, title, content, w.nom);
    return res.status(201).json({ ok: true, message: "Annonce publiee." });
  });

"""

anchor = 'app.post("/api/ouvriers/deconnexion"'
assert anchor in s, "ancre deconnexion introuvable"
if "/api/ouvriers/annonces" not in s:
    s = s.replace(anchor, block + anchor, 1)

s = s.replace("const SESSION_TTL = 1000 * 60 * 60 * 8;", "const SESSION_TTL = 1000 * 60 * 60 * 24 * 30;")
open(p, "w", encoding="utf-8").write(s)

p2 = "EspaceOuvrier.tsx"
shutil.copy(p2, p2 + ".bak-session-ouvrier")
s2 = open(p2, encoding="utf-8").read()

new = """      fetch("/api/ouvriers/profil", {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (r) => {
          if (r.status === 401) {
            localStorage.removeItem("envol_ouvrier_token");
            setJeton("");
            return;
          }
          if (!r.ok) return;
          const profil = await r.json();
          setOuvrier(profil.ouvrier);
          setAppartenances(profil.departements || []);
          await chargerAnnonces(token);
          await chargerMessages(token);
        })
        .catch(() => {});"""

s2b, n = re.subn(
    r'fetch\("/api/ouvriers/profil".*?\.catch\(\(\) => localStorage\.removeItem\("envol_ouvrier_token"\)\);',
    new, s2, count=1, flags=re.S
)
assert n == 1, "bloc session non trouve"
open(p2, "w", encoding="utf-8").write(s2b)

print("OK annonces:", "/api/ouvriers/annonces" in s)
print("OK TTL:", "1000 * 60 * 60 * 24 * 30" in s)
print("OK session:", n)
