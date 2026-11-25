const fs = require('fs');

function replaceOrFail(file, code, from, to, label) {
  if (!code.includes(from)) {
    throw new Error(`Texte introuvable dans ${file} : ${label}`);
  }
  return code.replace(from, to);
}

let seed = fs.readFileSync('server/seed.ts', 'utf8');

seed = replaceOrFail(
  'server/seed.ts',
  seed,
  '  [\n    "https://res.cloudinary.com/evc9ur0g/image/upload/v1795114729/envol2027/hero/hero-nouveau-1.jpg",',
  '  const heroSlides = [\n    "https://res.cloudinary.com/evc9ur0g/image/upload/v1795114729/envol2027/hero/hero-nouveau-1.jpg",',
  'declaration heroSlides'
);

seed = replaceOrFail(
  'server/seed.ts',
  seed,
  `sugg.forEach(([c, cat, likes]) => {
      const sg = storage.createSuggestion(c, cat);
      storage.setSuggestionStatus(sg.id, "approved");
      storage.likeSuggestion(sg.id, likes);
    });`,
  `for (const [c, cat, likes] of sugg) {
      const sg = await storage.createSuggestion(c, cat);
      await storage.setSuggestionStatus(sg.id, "approved");
      await storage.likeSuggestion(sg.id, likes);
    }`,
  'bloc suggestions'
);

seed = replaceOrFail(
  'server/seed.ts',
  seed,
  `const approvedSuggestions = await storage.listSuggestions("approved");
  for (const [i, sg] of approvedSuggestions.entries()) {
    await storage.setCreatedAt(sg.id, now - offsets[i % offsets.length] * 3600 * 1000);
  }`,
  `const approvedSuggestions = await storage.listSuggestions("approved");
  for (let i = 0; i < approvedSuggestions.length; i++) {
    const sg = approvedSuggestions[i];
    await storage.setCreatedAt(sg.id, now - offsets[i % offsets.length] * 3600 * 1000);
  }`,
  'boucle suggestions approuvees'
);

fs.writeFileSync('server/seed.ts', seed);

let routes = fs.readFileSync('server/routes.ts', 'utf8');

routes = replaceOrFail(
  'server/routes.ts',
  routes,
  'seedIfEmpty(hashPassword);',
  'await seedIfEmpty(hashPassword);',
  'appel seedIfEmpty'
);

routes = replaceOrFail(
  'server/routes.ts',
  routes,
  `const out = departments
        .filter((d: any) => isChef([d]))
        .flatMap((d: any) =>
          (await storage.listDepartmentWorkers(d.name)).map((w: any) => ({
            ...w,
            departmentName: d.name,
          }))
        );`,
  `const out: any[] = [];
      for (const d of departments.filter((d: any) => isChef([d]))) {
        const departmentWorkers = await storage.listDepartmentWorkers(d.name);
        out.push(
          ...departmentWorkers.map((w: any) => ({
            ...w,
            departmentName: d.name,
          }))
        );
      }`,
  'equipe du chef'
);

routes = routes.replaceAll(
  `const target = departments
        .filter((d: any) => isChef([d]))
        .flatMap((d: any) => await storage.listDepartmentWorkers(d.name))
        .find((w: any) => w.id === Number(req.params.id));`,
  `const target = (await Promise.all(
        departments
          .filter((d: any) => isChef([d]))
          .map((d: any) => storage.listDepartmentWorkers(d.name))
      )).flat().find((w: any) => w.id === Number(req.params.id));`
);

routes = replaceOrFail(
  'server/routes.ts',
  routes,
  'const admin = await storage.getAdminByUsername(s.username)!;',
  `const admin = await storage.getAdminByUsername(s.username);
      if (!admin) {
        return res.status(404).json({ message: "Administrateur introuvable." });
      }`,
  'verification admin'
);

routes = replaceOrFail(
  'server/routes.ts',
  routes,
  `const activity = storage
        .listActivities(true)
        .find((a) => a.id === activityId);`,
  `const activity = (await storage.listActivities(true)).find(
        (a: any) => a.id === activityId
      );`,
  'recherche activite'
);

routes = replaceOrFail(
  'server/routes.ts',
  routes,
  'function requireAttendanceAccess(\n      req: Request, res: Response, next: NextFunction\n    ) {',
  'async function requireAttendanceAccess(\n      req: Request, res: Response, next: NextFunction\n    ) {',
  'middleware attendance'
);

fs.writeFileSync('server/routes.ts', routes);
console.log('Corrections appliquees avec succes.');
