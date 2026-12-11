p = "server/storage.ts"
s = open(p).read()

ancien = '''  async listChoraleSongs(): Promise<any[]> {
    return raw(sql`SELECT * FROM chorale_songs ORDER BY id DESC`);
  }'''

nouveau = '''  async listChoraleSongs(activityId?: number): Promise<any[]> {
    if (activityId) {
      return raw(sql`SELECT cs.*, a.title AS activity_titre FROM chorale_songs cs LEFT JOIN activities a ON a.id = cs.activity_id WHERE cs.activity_id = ${activityId} ORDER BY cs.id DESC`);
    }
    return raw(sql`SELECT cs.*, a.title AS activity_titre FROM chorale_songs cs LEFT JOIN activities a ON a.id = cs.activity_id ORDER BY cs.id DESC`);
  }'''

if ancien in s:
    s = s.replace(ancien, nouveau, 1)
    open(p, "w").write(s)
    print("STORAGE OK")
else:
    print("STORAGE DEJA MODIFIE OU INTROUVABLE")

p2 = "server/routes.ts"
s2 = open(p2).read()

ancien2 = '''  app.get("/api/chorale/songs", requireWorker, async (_req, res) => {
    res.json(await storage.listChoraleSongs());
  });'''

nouveau2 = '''  app.get("/api/chorale/songs", requireWorker, async (req, res) => {
    const activityId = req.query.activityId ? Number(req.query.activityId) : undefined;
    res.json(await storage.listChoraleSongs(activityId));
  });'''

if ancien2 in s2:
    s2 = s2.replace(ancien2, nouveau2, 1)
    open(p2, "w").write(s2)
    print("ROUTES OK")
else:
    print("ROUTES DEJA MODIFIE OU INTROUVABLE")
