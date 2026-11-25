import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Search, CalendarX, Ticket } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHero } from "@/components/Layout";
import { dateBadge, img } from "@/lib/site";
import type { Announcement } from "@shared/schema";

export function AnnouncementCard({ a }: { a: Announcement }) {
  const b = dateBadge(a.date);
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-soft border border-card-border transition hover:-translate-y-1 hover:shadow-soft-lg" data-testid={`card-annonce-${a.id}`}>
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        {a.image && <img src={img(a.image)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
        <div className="absolute left-3 top-3 rounded-xl bg-white/95 px-3 py-1.5 text-center shadow-soft leading-none" data-testid={`badge-date-${a.id}`}>
          <span className="block text-xl font-extrabold text-nuit">{b.day}</span>
          <span className="block mt-0.5 text-[11px] font-bold tracking-wider text-orange">{b.month} {b.year}</span>
        </div>
        <span className="absolute right-3 top-3 rounded-full bg-jaune px-3 py-1 text-xs font-bold text-nuit">{a.tag}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold text-nuit leading-snug">{a.title}</h3>
        {a.lieu && <p className="mt-2 flex items-start gap-1.5 text-sm text-muted-foreground"><MapPin className="h-4 w-4 mt-0.5 shrink-0 text-orange" />{a.lieu}</p>}
        <p className="mt-2 text-[15px] text-muted-foreground line-clamp-2">{a.description}</p>
        {a.registrationOpen && a.activityId && (
          <div className="mt-4">
            <Link
              href={`/participer-activite/${a.activityId}`}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange px-6 font-bold text-white transition hover:brightness-110"
              data-testid={`button-participer-annonce-${a.id}`}
            >
              <Ticket className="h-5 w-5" />
              {a.isPaid ? "Réserver ma place" : "Participer"}
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}

const PAGE = 6;

export default function AnnoncesPage() {
  const { data, isLoading } = useQuery<Announcement[]>({ queryKey: ["/api/public/announcements"] });
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [when, setWhen] = useState<"avenir" | "toutes" | "passees">("avenir");
  const [month, setMonth] = useState("");
  const [shown, setShown] = useState(PAGE);
  const today = new Date().toISOString().slice(0, 10);
  const tags = useMemo(() => Array.from(new Set((data ?? []).map((a) => a.tag))).sort(), [data]);
  const months = useMemo(() => Array.from(new Set((data ?? []).map((a) => a.date.slice(0, 7)))).sort(), [data]);
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    let l = (data ?? []).filter((a) =>
      (!tag || a.tag === tag) && (!month || a.date.startsWith(month)) &&
      (when === "toutes" || (when === "avenir" ? a.date >= today : a.date < today)) &&
      (!n || `${a.title} ${a.description} ${a.lieu} ${a.tag}`.toLowerCase().includes(n)));
    if (when === "passees") l = [...l].reverse();
    return l;
  }, [data, q, tag, when, month, today]);
  const fmtMonth = (m: string) => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }); };
  const sel = "h-12 rounded-xl border border-input bg-white px-3 text-[15px] text-nuit focus:outline-none focus:ring-2 focus:ring-orange";
  return (
    <>
      <PageHero eyebrow="Agenda" title="Annonces" subtitle="Toutes les activités de la jeunesse à venir : formations, louange, évangélisation et préparation d'ENVOL." image="images/hero4-sm.webp" />
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 md:py-14">
        <div className="rounded-2xl bg-white p-3 sm:p-4 shadow-soft border border-card-border grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
          <label className="relative block">
            <span className="sr-only">Rechercher une annonce</span>
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} placeholder="Rechercher (titre, lieu…)" data-testid="input-search"
              className="h-12 w-full rounded-xl border border-input bg-white pl-11 pr-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-orange" />
          </label>
          <select aria-label="Période" value={when} onChange={(e) => { setWhen(e.target.value as any); setShown(PAGE); }} className={sel} data-testid="select-when">
            <option value="avenir">À venir</option><option value="toutes">Toutes les dates</option><option value="passees">Passées</option>
          </select>
          <select aria-label="Mois" value={month} onChange={(e) => { setMonth(e.target.value); setShown(PAGE); }} className={sel} data-testid="select-month">
            <option value="">Tous les mois</option>{months.map((m) => <option key={m} value={m}>{fmtMonth(m)}</option>)}
          </select>
          <select aria-label="Catégorie" value={tag} onChange={(e) => { setTag(e.target.value); setShown(PAGE); }} className={sel} data-testid="select-tag">
            <option value="">Toutes catégories</option>{tags.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <p className="mt-5 text-sm text-muted-foreground" data-testid="text-count">{isLoading ? "Chargement…" : `${filtered.length} annonce${filtered.length > 1 ? "s" : ""}`}</p>
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading ? [0, 1, 2, 3, 4, 5].map((k) => <Skeleton key={k} className="h-80 rounded-2xl" />)
            : filtered.slice(0, shown).map((a) => <AnnouncementCard key={a.id} a={a} />)}
        </div>
        {!isLoading && filtered.length === 0 && (
          <div className="mt-6 rounded-2xl border border-dashed border-border bg-white/60 p-10 text-center" data-testid="status-empty">
            <CalendarX className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-semibold text-nuit">Aucune annonce ne correspond</p>
            <p className="text-sm text-muted-foreground">Essayez « Toutes les dates » ou une autre catégorie.</p>
          </div>
        )}
        {filtered.length > shown && (
          <div className="mt-10 text-center">
            <button onClick={() => setShown((s) => s + PAGE)} className="rounded-full border border-nuit/20 bg-white px-6 h-12 font-semibold text-nuit hover:bg-nuit hover:text-white transition" data-testid="button-more">
              Voir plus d'annonces ({filtered.length - shown})
            </button>
          </div>
        )}
      </section>
    </>
  );
}
