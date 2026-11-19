import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, MapPin, Eye, Target, Flag, Heart, Sparkles, Users, HandHeart } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ParticipateButton, useParticipate } from "@/components/Layout";
import { useSite, img, smImg } from "@/lib/site";
import { AnnouncementCard } from "./annonces";
import type { Activity, Announcement } from "@shared/schema";

function HeroSlider() {
  const { data } = useSite();
  const slides = data?.slides ?? [];
  const s = data?.settings;
  const acts = useQuery<Activity[]>({ queryKey: ["/api/public/activities"] });
  const upcoming = Array.isArray(acts.data) ? acts.data.find((a) => a.upcoming) : undefined;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (slides.length < 2 || paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % slides.length), 4000);
    return () => clearInterval(t);
  }, [slides.length, paused]);
  return (
    <section className="relative isolate overflow-hidden bg-nuit text-white" aria-roledescription="carrousel" aria-label="Images de la jeunesse"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="absolute inset-0 -z-10">
        {slides.map((sl, k) => (
          <picture key={sl.id}>
            <source media="(max-width: 767px)" srcSet={smImg(sl.image)} />
            <img src={img(sl.image)} alt="" aria-hidden={k !== i}
              loading={k === 0 ? "eager" : "lazy"} {...(k === 0 ? { fetchpriority: "high" } : {})} decoding="async"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1200ms] ease-out ${k === i ? "opacity-100" : "opacity-0"}`} data-testid={`img-slide-${k}`} />
          </picture>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1931] via-[#0A1931]/70 to-[#0A1931]/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A1931]/85 via-[#0A1931]/30 to-transparent" />
      </div>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 min-h-[560px] md:min-h-[640px] flex flex-col justify-end pb-16 md:pb-24 pt-24">
        <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 backdrop-blur px-3 py-1.5 text-xs sm:text-sm font-semibold">
          <span className="h-2 w-2 rounded-full bg-jaune" /> {upcoming ? upcoming.date : `Entrée gratuite · ${s?.conferenceDates ?? ""}`}
        </p>
        <h1 className="mt-4 text-[40px] leading-[1.05] sm:text-6xl md:text-7xl font-extrabold max-w-3xl" data-testid="text-hero-title">
          {upcoming?.title ?? s?.editionTitle ?? "Conférence ENVOL 2027"}
        </h1>
        <p className="mt-3 text-xl sm:text-2xl font-semibold text-white/90">
          Jeunesse <span className="text-orange">·</span> Au Seuil de la Vie
        </p>
        <p className="mt-2 text-lg font-semibold text-jaune" data-testid="text-devise">« {s?.devise ?? "nafsi juu nafsi"} »</p>
        <div className="mt-7 flex flex-col sm:flex-row gap-3">
          <Link href="/activites" data-testid="link-programme"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/40 bg-white/5 backdrop-blur px-6 h-12 font-semibold hover:bg-white/15">
            Découvrir le programme <ArrowRight className="h-4 w-4" />
          </Link>
          <ParticipateButton className="h-12 px-7" testId="button-participer-hero" />
          <a
            href="#/ouvrier"
            data-testid="link-ouvrier-hero"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-jaune px-6 h-12 font-semibold text-nuit"
          >
            Se connecter en tant qu'ouvrier
          </a>
        </div>
        <div className="mt-10 flex gap-2" role="tablist" aria-label="Choisir une image">
          {slides.map((_, k) => (
            <button key={k} role="tab" aria-selected={k === i} aria-label={`Image ${k + 1}`} onClick={() => setI(k)} data-testid={`button-dot-${k}`}
              className="group p-2 -m-2">
              <span className={`block h-1.5 rounded-full transition-all ${k === i ? "w-8 bg-jaune" : "w-3 bg-white/40 group-hover:bg-white/70"}`} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function InfoStrip() {
  const { data } = useSite();
  const s = data?.settings;
  const items = [
    { icon: CalendarDays, label: "Dates", value: s?.conferenceDates },
    { icon: MapPin, label: "Lieu", value: s?.conferenceLieu },
    { icon: Sparkles, label: "Accès", value: "Gratuit, sans billet" },
  ];
  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 -mt-8">
      <div className="grid sm:grid-cols-3 gap-px overflow-hidden rounded-2xl bg-border shadow-soft-lg">
        {items.map((it) => (
          <div key={it.label} className="flex items-center gap-3 bg-white p-4 sm:p-5 min-w-0">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-jaune/20 text-orange"><it.icon className="h-5 w-5" /></span>
            <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{it.label}</p><p className="font-semibold text-nuit truncate">{it.value ?? "…"}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Presentation() {
  const { data, isLoading } = useSite();
  const s = data?.settings;
  const cards = [
    { k: "vision", t: "Vision", icon: Eye, v: s?.vision },
    { k: "mission", t: "Mission", icon: Flag, v: s?.mission },
    { k: "objectif", t: "Objectif", icon: Target, v: s?.objectif },
    { k: "valeurs", t: "Valeurs", icon: Heart, v: s?.valeurs },
  ];
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-24">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange">Présentation</p>
        <h2 className="mt-2 text-3xl md:text-4xl font-bold text-nuit">Prendre son envol, ensemble</h2>
        <p className="mt-3 text-muted-foreground text-lg">« Ils prennent le vol comme les aigles ; ils courent, et ne se lassent point. » – Ésaïe 40:31</p>
      </div>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c, idx) => (
          <article key={c.k} className="group rounded-2xl bg-white p-6 shadow-soft border border-card-border transition hover:-translate-y-1 hover:shadow-soft-lg" data-testid={`card-${c.k}`}>
            <span className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${idx % 2 ? "bg-jaune text-nuit" : "bg-nuit text-jaune"}`}><c.icon className="h-6 w-6" /></span>
            <h3 className="mt-5 text-xl font-bold text-nuit">{c.t}</h3>
            {isLoading ? <div className="mt-3 space-y-2"><Skeleton className="h-4" /><Skeleton className="h-4 w-4/5" /></div>
              : <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{c.v}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}

function LatestAnnouncements() {
  const { data, isLoading } = useQuery<Announcement[]>({ queryKey: ["/api/public/announcements"] });
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = (data ?? []).filter((a) => a.date >= today);
  const list = (upcoming.length ? upcoming : [...(data ?? [])].reverse()).slice(0, 3);
  return (
    <section className="bg-white/60 border-y border-border">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange">Annonces</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold text-nuit">Quelques annonces</h2>
          </div>
          <Link href="/annonces" className="inline-flex items-center gap-2 font-semibold text-nuit hover:text-orange" data-testid="link-all-annonces">Voir toutes les annonces <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading ? [0, 1, 2].map((k) => <Skeleton key={k} className="h-80 rounded-2xl" />)
            : list.map((a) => <AnnouncementCard key={a.id} a={a} />)}
        </div>
      </div>
    </section>
  );
}

function Publications() {
  const { data, isLoading } = useQuery<Announcement[]>({ queryKey: ["/api/public/announcements"] });
  const list = (data ?? []).slice(0, 2);

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange">Publications</p>
          <h2 className="mt-2 text-3xl md:text-4xl font-bold text-nuit">Actualités de la jeunesse</h2>
          <p className="mt-2 text-muted-foreground">Les deux publications les plus récentes.</p>
        </div>
        <Link href="/annonces" className="inline-flex items-center gap-2 font-semibold text-nuit hover:text-orange" data-testid="link-publications">
          Voir toutes les publications <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {isLoading ? [0, 1].map((k) => <Skeleton key={k} className="h-96 rounded-2xl" />)
          : list.map((a) => (
            <article key={a.id} className="overflow-hidden rounded-2xl bg-white shadow-soft border border-card-border">
              {a.image ? (
                <img src={img(a.image)} alt={a.title} loading="lazy" decoding="async" className="h-64 w-full object-cover" />
              ) : (
                <div className="h-32 w-full bg-jaune/20" />
              )}
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <span className="rounded-full bg-jaune/20 px-3 py-1 text-orange">{a.tag}</span>
                  <span>{a.date}</span>
                  {a.lieu ? <span>· {a.lieu}</span> : null}
                </div>
                <h3 className="mt-3 text-xl font-bold text-nuit">{a.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{a.description}</p>
              </div>
            </article>
          ))}
      </div>
    </section>
  );
}

function CtaParticipate() {
  const { open } = useParticipate();
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-24">
      <div className="relative overflow-hidden rounded-3xl bg-nuit text-white p-7 sm:p-10 md:p-14">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-orange/30 blur-3xl" />
        <div className="absolute right-0 bottom-0 h-full w-1/2 dots-pattern opacity-30" />
        <div className="relative grid gap-8 md:grid-cols-[1.2fr_1fr] items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-jaune">Engagement</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold">La conférence est gratuite. Elle vit grâce à vous.</h2>
            <p className="mt-3 text-white/80 text-lg">Servez dans une équipe ou soutenez ENVOL par un don, du matériel ou la prière. Nafsi juu nafsi : chacun relève l'autre.</p>
          </div>
          <div className="grid gap-3">
            <button onClick={() => open("ouvrier")} data-testid="button-cta-ouvrier" className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 text-left hover:bg-white/15 transition">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange"><Users className="h-6 w-6" /></span>
              <span className="min-w-0"><span className="block font-semibold text-lg">Devenir ouvrier</span><span className="block text-sm text-white/70">Accueil, louange, technique, médias…</span></span>
              <ArrowRight className="ml-auto h-5 w-5 shrink-0" />
            </button>
            <button onClick={() => open("contribution")} data-testid="button-cta-contribution" className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 text-left hover:bg-white/15 transition">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-jaune text-nuit"><HandHeart className="h-6 w-6" /></span>
              <span className="min-w-0"><span className="block font-semibold text-lg">Donner sa contribution</span><span className="block text-sm text-white/70">Financière, matérielle ou prière</span></span>
              <ArrowRight className="ml-auto h-5 w-5 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <HeroSlider />
      <InfoStrip />
      <Presentation />
      <LatestAnnouncements />
      <Publications />
      <CtaParticipate />
    </>
  );
}
