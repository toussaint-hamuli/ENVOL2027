const fs = require('fs');
let routes = fs.readFileSync('server/routes.ts', 'utf8');

function replaceRegex(regex, to, label) {
  if (!regex.test(routes)) {
    throw new Error(`Bloc introuvable dans routes.ts : ${label}`);
  }
  routes = routes.replace(regex, to);
}

replaceRegex(
  /(?<!await )seedIfEmpty\(hashPassword\);/,
  'await seedIfEmpty(hashPassword);',
  'appel seedIfEmpty'
);

replaceRegex(
  /const out = departments\s*\n\s*\.filter\(\(d: any\) => isChef\(\[d\]\)\)\s*\n\s*\.flatMap\(\(d: any\) =>\s*\n\s*\(await storage\.listDepartmentWorkers\(d\.name\)\)\.map\(\(w: any\) => \(\{\s*\n\s*\.\.\.w,\s*\n\s*departmentName: d\.name,\s*\n\s*\}\)\)\s*\n\s*\);/,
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

replaceRegex(
  /const target = departments\s*\n\s*\.filter\(\(d: any\) => isChef\(\[d\]\)\)\s*\n\s*\.flatMap\(\(d: any\) => await storage\.listDepartmentWorkers\(d\.name\)\)\s*\n\s*\.find\(\(w: any\) => w\.id === Number\(req\.params\.id\)\);/g,
  `const target = (await Promise.all(
        departments
          .filter((d: any) => isChef([d]))
          .map((d: any) => storage.listDepartmentWorkers(d.name))
      )).flat().find((w: any) => w.id === Number(req.params.id));`,
  'cible ouvrier'
);

replaceRegex(
  /const admin = await storage\.getAdminByUsername\(s\.username\)!;/,
  `const admin = await storage.getAdminByUsername(s.username);
      if (!admin) {
        return res.status(404).json({ message: "Administrateur introuvable." });
      }`,
  'verification admin'
);

replaceRegex(
  /const activity = storage\s*\n\s*\.listActivities\(true\)\s*\n\s*\.find\(\(a\) => a\.id === activityId\);/,
  `const activity = (await storage.listActivities(true)).find(
        (a: any) => a.id === activityId
      );`,
  'recherche activite'
);

replaceRegex(
  /function requireAttendanceAccess\(\s*\n\s*req: Request, res: Response, next: NextFunction\s*\n\s*\) \{/,
  `async function requireAttendanceAccess(
      req: Request, res: Response, next: NextFunction
    ) {`,
  'middleware attendance'
);

fs.writeFileSync('server/routes.ts', routes);
console.log('routes.ts corrige.');
