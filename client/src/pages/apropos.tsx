import { MapPin, Mail, BookOpen, Church, Eye, Flag, Target, Heart } from "lucide-react";
import { SiWhatsapp } from "@/components/SocialIcons";
import { PageHero } from "@/components/Layout";
import { Skeleton } from "@/components/ui/skeleton";
import { useSite, img, waLink, ext } from "@/lib/site";

function initials(n: string) { return n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase(); }

export default function AProposPage() {
  const { data, isLoading } = useSite();
  const s = data?.settings;
  const para = (t?: string) => (t ?? "").split(/\n+/).filter(Boolean).map((p, k) => <p key={k} className="mt-3 text-muted-foreground leading-relaxed">{p}</p>);
  return (
    <>
      <PageHero eyebrow="Qui sommes-nous" title="À propos" subtitle="La jeunesse de l'Église Gloire de Dieu, à Goma : une génération qui prend son envol." image="images/hero2-sm.webp" />
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 md:py-16 grid gap-6 md:grid-cols-2">
        {[{ t: "Jeunesse Au Seuil de la Vie", icon: BookOpen, v: s?.histoireJeunesse, img: "images/act-retraite.webp" }, { t: "Église Gloire de Dieu", icon: Church, v: s?.histoireEglise, img: "images/act-culte.webp" }].map((b) => (
          <article key={b.t} className="overflow-hidden rounded-3xl bg-white shadow-soft border border-card-border" data-testid={`card-histoire-${b.icon === BookOpen ? "jeunesse" : "eglise"}`}>
            <img src={b.img} alt="" loading="lazy" className="h-48 w-full object-cover" />
            <div className="p-6 sm:p-8">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-nuit text-jaune"><b.icon className="h-5 w-5" /></span>
              <h2 className="mt-4 text-2xl font-bold text-nuit">Histoire – {b.t}</h2>
              {isLoading ? <Skeleton className="mt-3 h-24" /> : para(b.v)}
            </div>
          </article>
        ))}
      </section>
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 md:py-16">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange">ENVOL</p>
          <h2 className="mt-2 text-3xl md:text-4xl font-bold text-nuit">La plus grande activité de l’année</h2>
          <p className="mt-3 text-lg text-muted-foreground">La conférence ENVOL est le moment fort de la Jeunesse Au Seuil de la Vie : quelques jours pour prendre de la hauteur, comme l’aigle d’Ésaïe 40:31.</p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { t: "Vision", icon: Eye, v: s?.vision },
            { t: "Mission", icon: Flag, v: s?.mission },
            { t: "Objectif", icon: Target, v: s?.objectif },
            { t: "Valeurs", icon: Heart, v: s?.valeurs },
          ].map((c, idx) => (
            <article key={c.t} className="rounded-2xl bg-white p-6 shadow-soft border border-card-border" data-testid={`card-envol-${idx}`}>
              <span className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${idx % 2 ? "bg-jaune text-nuit" : "bg-nuit text-jaune"}`}><c.icon className="h-6 w-6" /></span>
              <h3 className="mt-5 text-xl font-bold text-nuit">{c.t}</h3>
              {isLoading ? <Skeleton className="mt-3 h-4" /> : <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{c.v}</p>}
            </article>
          ))}
        </div>
        <div className="mt-8 rounded-2xl bg-nuit p-6 text-white">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-jaune">Conférence ENVOL</p>
          <p className="mt-2 text-xl font-bold">{s?.editionTitle}</p>
          <p className="mt-2 text-white/80">{s?.conferenceDates} · {s?.conferenceLieu}</p>
          <p className="mt-3 text-jaune font-semibold">« {s?.devise} »</p>
        </div>
      </section>
      <section className="bg-white/60 border-y border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 md:py-16">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange">Leadership</p>
          <h2 className="mt-2 text-3xl font-bold text-nuit">Équipe dirigeante</h2>
          <div className="mt-8 grid gap-5 grid-cols-2 lg:grid-cols-4">
            {(s?.team ?? []).map((m, k) => (
              <div key={k} className="rounded-2xl bg-white p-5 text-center shadow-soft border border-card-border" data-testid={`card-team-${k}`}>
                {m.photo ? <img src={img(m.photo)} alt={m.name} loading="lazy" className="mx-auto h-24 w-24 sm:h-28 sm:w-28 rounded-full object-cover" />
                  : <div className="mx-auto flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full bg-nuit text-2xl font-bold text-jaune">{initials(m.name)}</div>}
                <p className="mt-4 font-bold text-nuit leading-snug">{m.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{m.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 md:py-16 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="rounded-3xl bg-nuit p-6 sm:p-8 text-white">
          <h2 className="text-2xl font-bold">Contact</h2>
          <ul className="mt-6 space-y-4">
            {s?.whatsapp && <li><a href={waLink(s.whatsapp, "Bonjour, je vous contacte au sujet de la conférence ENVOL.")} {...ext} className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 hover:bg-white/15" data-testid="link-contact-whatsapp"><SiWhatsapp className="h-6 w-6 text-[#25D366] shrink-0" /><span><span className="block text-xs text-white/60">WhatsApp</span><span className="font-semibold">{s.whatsapp}</span></span></a></li>}
            {s?.email && <li><a href={`mailto:${s.email}`} className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 hover:bg-white/15 min-w-0" data-testid="link-contact-email"><Mail className="h-6 w-6 text-jaune shrink-0" /><span className="min-w-0"><span className="block text-xs text-white/60">E-mail</span><span className="font-semibold wrap-anywhere">{s.email}</span></span></a></li>}
            <li className="flex items-center gap-4 rounded-2xl bg-white/10 p-4"><MapPin className="h-6 w-6 text-orange shrink-0" /><span><span className="block text-xs text-white/60">Adresse</span><span className="font-semibold">{s?.adresse}</span></span></li>
          </ul>
        </div>
        <div className="relative overflow-hidden rounded-3xl border border-card-border bg-muted min-h-[320px]">
          {s && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.mapsQuery)}`} {...ext} className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white px-4 h-10 text-sm font-semibold text-nuit shadow-soft" data-testid="link-open-maps"><MapPin className="h-4 w-4 text-orange" />Ouvrir dans Google Maps</a>}
          {s && <iframe title="Carte Google Maps – Église Gloire de Dieu, Goma" src={`https://maps.google.com/maps?q=${encodeURIComponent(s.mapsQuery)}&z=14&output=embed`} loading="lazy" className="h-full min-h-[320px] w-full border-0" referrerPolicy="no-referrer-when-downgrade" data-testid="map" />}
        </div>
      </section>
    </>
  );
}
