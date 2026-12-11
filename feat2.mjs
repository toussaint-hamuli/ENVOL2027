import fs from "fs";
const f = "client/src/pages/home.tsx";
let src = fs.readFileSync(f, "utf8");
const edits = [
  [
    '  const upcoming = Array.isArray(acts.data) ? acts.data.find((a) => a.upcoming) : undefined;',
    '  const upcoming = Array.isArray(acts.data) ? acts.data.find((a) => a.upcoming) : undefined;\n  const anns = useQuery<Announcement[]>({ queryKey: ["/api/public/announcements"] });\n  const featured = Array.isArray(anns.data) ? anns.data.find((a) => (a as any).featured) : undefined;\n  const heroHref = featured && (featured as any).registrationOpen\n    ? `/participer-annonce/${featured.id}`\n    : upcoming\n    ? `/participer-activite/${upcoming.id}`\n    : null;',
  ],
  [
    '{upcoming ? upcoming.date : `Entrée gratuite · ${s?.conferenceDates ?? ""}`}',
    '{featured ? featured.date : upcoming ? upcoming.date : `Entrée gratuite · ${s?.conferenceDates ?? ""}`}',
  ],
  [
    '{upcoming?.title ?? s?.editionTitle ?? "Conférence ENVOL 2027"}',
    '{featured?.title ?? upcoming?.title ?? s?.editionTitle ?? "Conférence ENVOL 2027"}',
  ],
  ['{upcoming ? (', '{heroHref ? ('],
  ['href={`/participer-activite/${upcoming.id}`}', 'href={heroHref}'],
];
for (const [a, b] of edits) {
  if (!src.includes(a)) { console.error("INTROUVABLE: " + a.slice(0, 60)); process.exit(1); }
  src = src.replace(a, b);
}
fs.writeFileSync(f, src);
console.log("OK etape 2");
