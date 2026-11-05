import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X, MapPin, Phone, Mail } from "lucide-react";
import { SiFacebook, SiYoutube, SiWhatsapp } from "@/components/SocialIcons";
import { Logo } from "./Logo";
import { ParticipateDialog } from "./Participate";
import { useSite, waLink, ext } from "@/lib/site";

type Tab = "ouvrier" | "contribution";
const Ctx = createContext<{ open: (t?: Tab) => void }>({ open: () => {} });
export const useParticipate = () => useContext(Ctx);

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/activites", label: "Activités" },
  { href: "/annonces", label: "Annonces" },
  { href: "/suggestions", label: "Suggestions" },
  { href: "/a-propos", label: "À propos" },
];

export function ParticipateButton({ className = "", tab, children, testId = "button-participer" }: { className?: string; tab?: Tab; children?: ReactNode; testId?: string }) {
  const { open } = useParticipate();
  return (
    <button
      onClick={() => open(tab)}
      data-testid={testId}
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-orange px-5 h-11 text-[15px] font-semibold text-white shadow-[0_6px_20px_-6px_rgba(255,107,0,0.7)] transition hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jaune focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A1931] ${className}`}
    >
      {children ?? "Participer"}
    </button>
  );
}

function Header() {
  const [loc] = useLocation();
  const [menu, setMenu] = useState(false);
  const { data } = useSite();
  useEffect(() => { setMenu(false); window.scrollTo({ top: 0 }); }, [loc]);
  const isActive = (h: string) => (h === "/" ? loc === "/" : loc.startsWith(h));
  return (
    <header className="sticky top-0 z-50 bg-nuit border-b border-white/10 shadow-[0_8px_24px_-12px_rgba(10,25,49,0.6)]">
      <div className="mx-auto flex h-16 lg:h-[72px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" data-testid="link-logo" className="min-w-0" aria-label="Accueil – ENVOL">
          <Logo year={data?.settings.annee} />
        </Link>
        <nav className="hidden lg:flex items-center gap-1" aria-label="Navigation principale">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} data-testid={`link-nav-${n.href.replace("/", "") || "accueil"}`}
              className={`relative rounded-full px-3.5 py-2 text-[15px] font-medium transition ${isActive(n.href) ? "text-jaune" : "text-white/80 hover:text-white"}`}>
              {n.label}
              {isActive(n.href) && <span className="absolute left-3.5 right-3.5 -bottom-0.5 h-0.5 rounded-full bg-orange" />}
            </Link>
          ))}
          <ParticipateButton className="ml-3" />
        </nav>
        <button className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-xl text-white hover:bg-white/10"
          onClick={() => setMenu((m) => !m)} aria-label={menu ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={menu} data-testid="button-menu">
          {menu ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {menu && (
        <nav className="lg:hidden border-t border-white/10 bg-nuit px-4 pb-5 pt-2" aria-label="Navigation mobile">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMenu(false)} data-testid={`link-mobile-${n.href.replace("/", "") || "accueil"}`}
              className={`flex items-center justify-between rounded-xl px-3 py-3.5 text-base font-medium ${isActive(n.href) ? "bg-white/10 text-jaune" : "text-white/90"}`}>
              {n.label}
            </Link>
          ))}
          <ParticipateButton className="mt-3 w-full h-12" testId="button-participer-mobile" />
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { data } = useSite();
  const s = data?.settings;
  return (
    <footer className="bg-nuit text-white/80">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 grid gap-10 md:grid-cols-3">
        <div>
          <Logo year={s?.annee} />
          <p className="mt-4 text-sm leading-relaxed max-w-xs">
            Département Jeunesse de l'Église Gloire de Dieu, Goma. « Ceux qui se confient en l'Éternel renouvellent leur force. Ils prennent le vol comme les aigles. » – Ésaïe 40:31
          </p>
          <p className="mt-4 inline-flex rounded-full bg-white/5 px-3 py-1 text-sm font-semibold text-jaune" data-testid="text-devise-footer">{s?.devise}</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Contact</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex gap-3"><MapPin className="h-4 w-4 mt-0.5 shrink-0 text-jaune" /><span data-testid="text-adresse">{s?.adresse}</span></li>
            {s?.whatsapp && <li><a href={waLink(s.whatsapp)} {...ext} className="flex gap-3 hover:text-white" data-testid="link-whatsapp-footer"><SiWhatsapp className="h-4 w-4 mt-0.5 shrink-0 text-jaune" />{s.whatsapp}</a></li>}
            {s?.email && <li><a href={`mailto:${s.email}`} className="flex gap-3 hover:text-white wrap-anywhere" data-testid="link-email-footer"><Mail className="h-4 w-4 mt-0.5 shrink-0 text-jaune" />{s.email}</a></li>}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Suivez-nous</h2>
          <div className="mt-4 flex gap-3">
            {s?.facebook && <a href={s.facebook} {...ext} aria-label="Facebook" data-testid="link-facebook" className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"><SiFacebook className="h-5 w-5" /></a>}
            {s?.youtube && <a href={s.youtube} {...ext} aria-label="YouTube" data-testid="link-youtube" className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"><SiYoutube className="h-5 w-5" /></a>}
            {s?.whatsapp && <a href={waLink(s.whatsapp)} {...ext} aria-label="WhatsApp" data-testid="link-whatsapp" className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"><SiWhatsapp className="h-5 w-5" /></a>}
          </div>
          <p className="mt-6 text-sm">Photos et vidéos de nos activités sont publiées sur notre page Facebook et notre chaîne YouTube.</p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5 flex flex-col sm:flex-row gap-2 justify-between text-xs text-white/60">
          <span>© {s?.annee || "2027"} Jeunesse Au Seuil de la Vie – Église Gloire de Dieu, Goma</span>
          <Link href="/admin" className="hover:text-white" data-testid="link-admin">Espace administrateur</Link>
        </div>
      </div>
    </footer>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; tab: Tab }>({ open: false, tab: "ouvrier" });
  const [loc] = useLocation();
  useEffect(() => { setState((s) => (s.open ? { ...s, open: false } : s)); }, [loc]);
  return (
    <Ctx.Provider value={{ open: (tab = "ouvrier") => setState({ open: true, tab }) }}>
      <div className="min-h-screen flex flex-col bg-oeuf">
        <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">Aller au contenu</a>
        <Header />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
        <Footer />
      </div>
      <ParticipateDialog open={state.open} tab={state.tab} onOpenChange={(o) => setState((s) => ({ ...s, open: o }))} onTab={(t) => setState((s) => ({ ...s, tab: t }))} />
    </Ctx.Provider>
  );
}

export function PageHero({ eyebrow, title, subtitle, image }: { eyebrow?: string; title: string; subtitle?: string; image?: string }) {
  return (
    <section className="relative overflow-hidden bg-nuit text-white">
      {image && <img src={image} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-25" />}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0A1931] via-[#0A1931]/90 to-[#0A1931]/50" />
      <div className="absolute right-0 top-0 h-full w-1/2 dots-pattern opacity-40 [mask-image:linear-gradient(to_left,black,transparent)]" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 py-14 md:py-20">
        {eyebrow && <p className="text-sm font-semibold uppercase tracking-[0.18em] text-jaune">{eyebrow}</p>}
        <h1 className="mt-2 text-3xl md:text-5xl font-bold" data-testid="text-page-title">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-base md:text-lg text-white/80">{subtitle}</p>}
      </div>
    </section>
  );
}
