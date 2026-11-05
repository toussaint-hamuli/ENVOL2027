import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, CalendarDays, Clock, MapPin, Mic2, FileText, PlayCircle, Images } from "lucide-react";
import { SiFacebook, SiYoutube } from "@/components/SocialIcons";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHero, ParticipateButton } from "@/components/Layout";
import { img, longDate, ext } from "@/lib/site";
import type { Activity } from "@shared/schema";

type Cat = "culte" | "conference" | "speciale";
const TABS: { id: Cat; label: string }[] = [
  { id: "culte", label: "Culte de Jeunes" },
  { id: "conference", label: "Conférences" },
  { id: "speciale", label: "Activités spéciales" },
];

function FbBtn({ href, label = "Voir photos & vidéos", id }: { href: string; label?: string; id: string }) {
  if (!href) return null;
  return (
    <a href={href} {...ext} data-testid={`link-fb-${id}`} className="inline-flex items-center gap-2 rounded-full bg-[#1877F2] px-4 h-11 text-sm font-semibold text-white hover:brightness-110">
      <SiFacebook className="h-4 w-4" /> {label} <ArrowUpRight className="h-4 w-4" />
    </a>
  );
}
function VideoBtn({ href, id }: { href: string; id: string }) {
  if (!href) return null;
  const yt = /youtu/.test(href);
  return (
    <a href={href} {...ext} data-testid={`link-video-${id}`} className="inline-flex items-center gap-2 rounded-full border border-nuit/15 bg-white px-4 h-11 text-sm font-semibold text-nuit hover:bg-nuit/5">
      {yt ? <SiYoutube className="h-4 w-4 text-[#FF0000]" /> : <PlayCircle className="h-4 w-4" />} Vidéos
    </a>
  );
}

function CulteCard({ a }: { a: Activity }) {
  const gallery: string[] = (() => { try { return JSON.parse(a.gallery); } catch { return []; } })();
  const photos = gallery.length ? gallery : a.image ? [a.image] : [];
  return (
    <article className="overflow-hidden rounded-3xl bg-white shadow-soft border border-card-border grid lg:grid-cols-2" data-testid={`card-activite-${a.id}`}>
      <div className="grid grid-cols-3 grid-rows-2 gap-1.5 p-1.5 min-h-[280px]">
        {photos.slice(0, 3).map((p, k) => (
          <img key={k} src={img(p)} alt={`${a.title} – aperçu ${k + 1}`} loading="lazy" decoding="async"
            className={`h-full w-full object-cover rounded-2xl ${k === 0 ? "col-span-2 row-span-2" : ""}`} />
        ))}
      </div>
      <div className="p-6 sm:p-8 flex flex-col">
        <span className="w-fit rounded-full bg-jaune/25 px-3 py-1 text-xs font-bold text-nuit">Chaque semaine</span>
        <h2 className="mt-3 text-2xl md:text-3xl font-bold text-nuit">{a.title}</h2>
        <p className="mt-3 text-muted-foreground leading-relaxed">{a.description}</p>
        <ul className="mt-5 space-y-2 text-[15px] text-nuit">
          {a.schedule && <li className="flex gap-2.5"><Clock className="h-5 w-5 text-orange shrink-0" />{a.schedule}</li>}
          {a.lieu && <li className="flex gap-2.5"><MapPin className="h-5 w-5 text-orange shrink-0" />{a.lieu}</li>}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3 lg:mt-auto lg:pt-6">
          <FbBtn href={a.fbPhotos} id={String(a.id)} label="Voir photos & vidéos →" />
          <VideoBtn href={a.fbVideos} id={String(a.id)} />
        </div>
      </div>
    </article>
  );
}

function ConferenceUpcoming({ a }: { a: Activity }) {
  return (
    <article className="relative overflow-hidden rounded-3xl bg-nuit text-white" data-testid={`card-activite-${a.id}`}>
      {a.image && <img src={img(a.image)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-35" />}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0A1931] via-[#0A1931]/85 to-[#0A1931]/30" />
      <div className="relative p-6 sm:p-10 md:p-12 max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-orange px-3 py-1 text-xs font-bold">À venir</span>
        <h2 className="mt-4 text-3xl md:text-4xl font-extrabold">{a.title}</h2>
        {a.theme && <p className="mt-2 text-xl font-semibold text-jaune">Thème : {a.theme}</p>}
        <p className="mt-3 text-white/80">{a.description}</p>
        <ul className="mt-5 grid gap-2 text-[15px]">
          {a.date && <li className="flex gap-2.5"><CalendarDays className="h-5 w-5 text-jaune shrink-0" />À partir du {longDate(a.date)}</li>}
          {a.lieu && <li className="flex gap-2.5"><MapPin className="h-5 w-5 text-jaune shrink-0" />{a.lieu}</li>}
          {a.speakers && <li className="flex gap-2.5"><Mic2 className="h-5 w-5 text-jaune shrink-0" />{a.speakers}</li>}
        </ul>
        <div className="mt-7 flex flex-wrap gap-3">
          <ParticipateButton className="h-12 px-6" testId="button-participer-conf" />
          {a.programUrl && <a href={a.programUrl} {...ext} className="inline-flex items-center gap-2 rounded-full border border-white/40 px-5 h-12 font-semibold hover:bg-white/10" data-testid={`link-programme-${a.id}`}><FileText className="h-4 w-4" />Programme (PDF)</a>}
        </div>
      </div>
    </article>
  );
}

function ConferencePast({ a }: { a: Activity }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-soft border border-card-border" data-testid={`card-activite-${a.id}`}>
      <div className="relative aspect-[4/3] bg-muted">
        {a.image && <img src={img(a.image)} alt={`Affiche ${a.title}`} loading="lazy" decoding="async" className="h-full w-full object-cover" />}
        <span className="absolute left-3 top-3 rounded-full bg-nuit/90 px-3 py-1 text-xs font-bold text-jaune">Édition {a.date.slice(0, 4)}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold text-nuit">{a.title}</h3>
        {a.theme && <p className="mt-1 font-semibold text-orange">« {a.theme} »</p>}
        {a.speakers && <p className="mt-2 flex gap-2 text-sm text-muted-foreground"><Mic2 className="h-4 w-4 mt-0.5 shrink-0" />{a.speakers}</p>}
        <p className="mt-2 text-[15px] text-muted-foreground line-clamp-3">{a.description}</p>
        <div className="mt-5 flex flex-wrap gap-2 pt-1 mt-auto">
          <FbBtn href={a.fbPhotos} id={String(a.id)} label="Revivre en images" />
          <VideoBtn href={a.fbVideos} id={String(a.id)} />
          {a.programUrl && <a href={a.programUrl} {...ext} className="inline-flex items-center gap-2 rounded-full border border-nuit/15 px-4 h-11 text-sm font-semibold text-nuit hover:bg-nuit/5"><FileText className="h-4 w-4" />PDF</a>}
        </div>
      </div>
    </article>
  );
}

function SpecialCard({ a }: { a: Activity }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-soft border border-card-border" data-testid={`card-activite-${a.id}`}>
      <div className="aspect-[16/10] bg-muted">{a.image && <img src={img(a.image)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />}</div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {a.date && <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-orange" />{longDate(a.date)}</span>}
          {a.lieu && <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-orange" />{a.lieu}</span>}
        </div>
        <h3 className="mt-2 text-lg font-bold text-nuit">{a.title}</h3>
        <p className="mt-2 text-[15px] text-muted-foreground line-clamp-3">{a.description}</p>
        <div className="mt-auto pt-5 flex flex-wrap gap-2">
          <FbBtn href={a.fbPhotos} id={String(a.id)} label="Photos sur Facebook" />
          <VideoBtn href={a.fbVideos} id={String(a.id)} />
        </div>
      </div>
    </article>
  );
}

export default function ActivitesPage() {
  const { data, isLoading } = useQuery<Activity[]>({ queryKey: ["/api/public/activities"] });
  const [tab, setTab] = useState<Cat>("culte");
  const list = (data ?? []).filter((a) => a.category === tab);
  const upcoming = list.filter((a) => a.upcoming);
  const past = list.filter((a) => !a.upcoming);
  return (
    <>
      <PageHero eyebrow="Ce que nous vivons" title="Activités" subtitle="Cultes, conférences et actions spéciales de la jeunesse. Les photos et vidéos complètes sont sur notre page Facebook." image="images/act-culte.webp" />
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 md:py-14">
        <div role="tablist" aria-label="Catégories d'activités" className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} data-testid={`tab-${t.id}`}
              className={`shrink-0 rounded-full px-5 h-11 text-[15px] font-semibold transition ${tab === t.id ? "bg-nuit text-white" : "bg-white text-nuit border border-border hover:border-nuit/40"}`}>
              {t.label} <span className={`ml-1.5 text-xs ${tab === t.id ? "text-jaune" : "text-muted-foreground"}`}>{(data ?? []).filter((a) => a.category === t.id).length}</span>
            </button>
          ))}
        </div>
        <div className="mt-8">
          {isLoading ? <Skeleton className="h-96 rounded-3xl" /> : list.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-white/60 p-10 text-center text-muted-foreground" data-testid="status-empty"><Images className="mx-auto h-10 w-10" /><p className="mt-3">Aucune activité publiée dans cette catégorie pour le moment.</p></div>
          ) : tab === "culte" ? (
            <div className="grid gap-6">{list.map((a) => <CulteCard key={a.id} a={a} />)}</div>
          ) : tab === "conference" ? (
            <div className="grid gap-10">
              {upcoming.map((a) => <ConferenceUpcoming key={a.id} a={a} />)}
              {past.length > 0 && (
                <div>
                  <h2 className="text-2xl font-bold text-nuit">Éditions précédentes</h2>
                  <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{past.map((a) => <ConferencePast key={a.id} a={a} />)}</div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((a) => <SpecialCard key={a.id} a={a} />)}</div>
          )}
        </div>
      </section>
    </>
  );
}
