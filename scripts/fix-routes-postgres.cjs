const fs = require('fs');
let routes = fs.readFileSync('server/routes.ts', 'utf8');

function replaceOnce(from, to, label) {
  if (!routes.includes(from)) {
    throw new Error(`Texte introuvable dans routes.ts : ${label}`);
  }
  routes = routes.replace(from, to);
}

replaceOnce(
  'seedIfEmpty(hashPassword);',
  'await seedIfEmpty(hashPassword);',
  'appel seedIfEmpty'
);

replaceOnce(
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

const targetFrom = `const target = departments
        .filter((d: any) => isChef([d]))
        .flatMap((d: any) => await storage.listDepartmentWorkers(d.name))
        .find((w: any) => w.id === Number(req.params.id));`;
const targetTo = `const target = (await Promise.all(
        departments
          .filter((d: any) => isChef([d]))
          .map((d: any) => storage.listDepartmentWorkers(d.name))
      )).flat().find((w: any) => w.id === Number(req.params.id));`;

if (!routes.includes(targetFrom)) {
  throw new Error('Bloc cible ouvrier introuvable dans routes.ts');
}
routes = routes.replaceAll(targetFrom, targetTo);

replaceOnce(
  'const admin = await storage.getAdminByUsername(s.username)!;',
  `const admin = await storage.getAdminByUsername(s.username);
      if (!admin) {
        return res.status(404).json({ message: "Administrateur introuvable." });
      }`,
  'verification admin'
);

replaceOnce(
  `const activity = storage
        .listActivities(true)
        .find((a) => a.id === activityId);`,
  `const activity = (await storage.listActivities(true)).find(
        (a: any) => a.id === activityId
      );`,
  'recherche activite'
);

replaceOnce(
  'function requireAttendanceAccess(\n      req: Request, res: Response, next: NextFunction\n    ) {',
  'async function requireAttendanceAccess(\n      req: Request, res: Response, next: NextFunction\n    ) {',
  'middleware attendance'
);

fs.writeFileSync('server/routes.ts', routes);
console.log('routes.ts corrige.');
