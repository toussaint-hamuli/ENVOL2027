import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Facebook, Images, Instagram, MapPin, Music2, Youtube } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHero } from "@/components/Layout";
import { img, longDate, ext } from "@/lib/site";
import type { Activity } from "@shared/schema";

type Cat = "culte" | "conference" | "speciale";

const TABS: { id: Cat; label: string }[] = [
  { id: "culte", label: "Culte de Jeunes" },
  { id: "conference", label: "Conférences" },
  { id: "speciale", label: "Activités spéciales" },
];

function SocialLink({ href, label, icon, className, testId }: {
  href?: string | null;
  label: string;
  icon: React.ReactNode;
  className?: string;
  testId: string;
}) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-testid={testId}
      className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition ${className || "border border-nuit/15 bg-white text-nuit hover:bg-nuit/5"}`}
    >
      {icon}
      {label}
    </a>
  );
}

function AlbumCard({ a }: { a: Activity }) {
  let photos: string[] = [];
  try {
    photos = JSON.parse(a.gallery || "[]");
  } catch {
    photos = [];
  }

  const visiblePhotos = photos.length ? photos : a.image ? [a.image] : [];

  return (
    <article className="overflow-hidden rounded-3xl border border-card-border bg-white shadow-soft" data-testid={`card-activite-${a.id}`}>
      <div className="grid grid-cols-2 gap-1.5 p-1.5 sm:grid-cols-4">
        {visiblePhotos.slice(0, 10).map((photo, index) => (
          <div
            key={`${photo}-${index}`}
            className={`overflow-hidden rounded-2xl bg-muted ${index === 0 ? "col-span-2 row-span-2 aspect-square sm:col-span-2 sm:row-span-2" : "aspect-square"}`}
          >
            <img
              src={img(photo)}
              alt={`${a.title} – photo ${index + 1}`}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>
        ))}
      </div>

      <div className="p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {a.date && (
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 text-orange" />
              {longDate(a.date)}
            </span>
          )}
          {a.lieu && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-orange" />
              {a.lieu}
            </span>
          )}
        </div>

        <h2 className="mt-3 text-2xl font-bold text-nuit">{a.title}</h2>
        {a.description && (
          <p className="mt-2 leading-relaxed text-muted-foreground">{a.description}</p>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          <SocialLink
            href={a.fbPhotos}
            label="Facebook"
            icon={<Facebook className="h-4 w-4" />}
            className="bg-[#1877F2] text-white hover:brightness-110"
            testId={`link-facebook-${a.id}`}
          />
          <SocialLink
            href={a.instagramUrl}
            label="Instagram"
            icon={<Instagram className="h-4 w-4" />}
            className="bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#FCB045] text-white hover:brightness-110"
            testId={`link-instagram-${a.id}`}
          />
          <SocialLink
            href={a.tiktokUrl}
            label="TikTok"
            icon={<Music2 className="h-4 w-4" />}
            className="bg-black text-white hover:bg-black/85"
            testId={`link-tiktok-${a.id}`}
          />
          <SocialLink
            href={a.fbVideos}
            label="YouTube"
            icon={<Youtube className="h-4 w-4" />}
            className="bg-[#FF0000] text-white hover:brightness-110"
            testId={`link-youtube-${a.id}`}
          />
        </div>
      </div>
    </article>
  );
}

export default function ActivitesPage() {
  const { data, isLoading } = useQuery<Activity[]>({ queryKey: ["/api/public/activities"] });
  const [tab, setTab] = useState<Cat>("culte");
  const list = (data ?? []).filter((a) => a.category === tab);

  return (
    <>
      <PageHero
        eyebrow="Ce que nous vivons"
        title="Activités"
        subtitle="Revivez nos cultes, conférences et activités spéciales à travers les photos et publications de la jeunesse."
        image="images/act-culte.webp"
      />

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
        <div
          role="tablist"
          aria-label="Catégories d'activités"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
        >
          {TABS.map((item) => (
            <button
              key={item.id}
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              data-testid={`tab-${item.id}`}
              className={`shrink-0 rounded-full px-5 h-11 text-[15px] font-semibold transition ${
                tab === item.id
                  ? "bg-nuit text-white"
                  : "border border-border bg-white text-nuit hover:border-nuit/40"
              }`}
            >
              {item.label}
              <span className={`ml-1.5 text-xs ${tab === item.id ? "text-jaune" : "text-muted-foreground"}`}>
                {(data ?? []).filter((a) => a.category === item.id).length}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-8">
          {isLoading ? (
            <Skeleton className="h-96 rounded-3xl" />
          ) : list.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-white/60 p-10 text-center text-muted-foreground" data-testid="status-empty">
              <Images className="mx-auto h-10 w-10" />
              <p className="mt-3">Aucun album publié dans cette catégorie pour le moment.</p>
            </div>
          ) : (
            list.map((a) => <AlbumCard key={a.id} a={a} />)
          )}
        </div>
      </section>
    </>
  );
}
