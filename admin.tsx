import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard, Images, FileText, Megaphone, CalendarRange, MessageSquareText, Users, HandHeart, Info, Settings,
  LogOut, Plus, Pencil, Trash2, Upload, Loader2, Check, X, Download, Eye, EyeOff, ExternalLink, Lock, ArrowLeft, ImagePlus,
} from "lucide-react";
import { SiWhatsapp } from "@/components/SocialIcons";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { EagleMark } from "@/components/Logo";
import { apiRequest, queryClient, setAuthToken, API_BASE, getAuthToken } from "@/lib/queryClient";
import { img, compressImage, dateBadge, longDate, relTime, waLink, ext } from "@/lib/site";
import { DEPARTEMENTS, ACT_CATS } from "@shared/constants";
import type { Announcement, Activity, Suggestion, Worker, Contribution, Slide, SiteSettings, TeamMember } from "@shared/schema";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard, Images, FileText, Megaphone, CalendarRange, MessageSquareText, Users, HandHeart, Info, Settings,
  LogOut, Plus, Pencil, Trash2, Upload, Loader2, Check, X, Download, Eye, EyeOff, ExternalLink, Lock, ArrowLeft, ImagePlus,
} from "lucide-react";
import { SiWhatsapp } from "@/components/SocialIcons";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { EagleMark } from "@/components/Logo";
import { apiRequest, queryClient, setAuthToken, API_BASE, getAuthToken } from "@/lib/queryClient";
import { img, compressImage, dateBadge, longDate, relTime, waLink, ext } from "@/lib/site";
import { DEPARTEMENTS, ACT_CATS } from "@shared/constants";
import type { Announcement, Activity, Suggestion, Worker, Contribution, Slide, SiteSettings, TeamMember } from "@shared/schema";

// ---------- small UI helpers ----------
const btn = "inline-flex items-center justify-center gap-2 rounded-xl h-10 px-4 text-sm font-semibold transition disabled:opacity-60";
const btnPrimary = `${btn} bg-orange text-white hover:brightness-110`;
const btnDark = `${btn} bg-nuit text-white hover:bg-nuit/90`;
const btnGhost = `${btn} border border-border bg-white text-nuit hover:bg-muted`;
const iconBtn = "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white text-nuit hover:bg-muted";

function Field({ label, children, hint, className = "" }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-sm font-semibold text-nuit">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}
function Panel({ title, actions, children, desc }: { title: string; actions?: ReactNode; children: ReactNode; desc?: string }) {
  return (
    <section className="rounded-2xl bg-white border border-card-border shadow-soft">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 sm:px-5 py-4">
        <div className="min-w-0"><h2 className="text-lg font-bold text-nuit">{title}</h2>{desc && <p className="text-sm text-muted-foreground">{desc}</p>}</div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </header>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}
function useErrToast() {
  const { toast } = useToast();
  return {
    ok: (t: string) => toast({ title: t }),
    err: (e: Error) => toast({ title: "Erreur", description: e.message, variant: "destructive" }),
  };
}
function ConfirmDelete({ open, onOpenChange, onConfirm, what }: { open: boolean; onOpenChange: (o: boolean) => void; onConfirm: () => void; what: string }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader><AlertDialogTitle>Supprimer {what} ?</AlertDialogTitle><AlertDialogDescription>Cette action est définitive.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel data-testid="button-cancel-delete">Annuler</AlertDialogCancel><AlertDialogAction onClick={onConfirm} className="bg-destructive text-white hover:bg-destructive/90" data-testid="button-confirm-delete">Supprimer</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ImagePicker({ value, onChange, label = "Image", maxW = 1600, maxH = 1000, testId = "input-image" }: { value: string; onChange: (url: string) => void; label?: string; maxW?: number; maxH?: number; testId?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const t = useErrToast();
  async function pick(f?: File) {
    if (!f) return;
    setBusy(true);
    try {
      const dataUrl = await compressImage(f, maxW, maxH);
      const r = await (await apiRequest("POST", "/api/admin/upload", { dataUrl })).json();
      onChange(r.url);
    } catch (e) { t.err(e as Error); } finally { setBusy(false); if (ref.current) ref.current.value = ""; }
  }
  return (
    <div>
      <span className="text-sm font-semibold text-nuit">{label}</span>
      <div className="mt-1.5 flex items-center gap-3">
        <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-muted border border-border">{value && <img src={img(value)} alt="" className="h-full w-full object-cover" />}</div>
        <div className="flex flex-col gap-1.5">
          <button type="button" onClick={() => ref.current?.click()} className={btnGhost} disabled={busy} data-testid={`button-${testId}`}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{value ? "Remplacer" : "Choisir une image"}
          </button>
          <span className="text-xs text-muted-foreground">Compressée automatiquement en WebP</span>
        </div>
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} data-testid={testId} />
      </div>
    </div>
  );
}

// ---------- Login ----------
function Login({ onLogged }: { onLogged: (u: string) => void }) {
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");
  const m = useMutation({
    mutationFn: async () => (await apiRequest("POST", "/api/auth/login", { username: u, password: p })).json(),
    onSuccess: (r: { token: string; username: string }) => { setAuthToken(r.token); onLogged(r.username); },
    onError: (e: Error) => setErr(e.message),
  });
  return (
    <div className="min-h-screen bg-nuit flex items-center justify-center p-4">
      <form onSubmit={(e) => { e.preventDefault(); setErr(""); m.mutate(); }} className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-soft-lg" data-testid="form-login">
        <EagleMark className="h-14 w-14" />
        <h1 className="mt-4 text-xl font-bold text-nuit">Espace administrateur</h1>
        <p className="text-sm text-muted-foreground">ENVOL – Jeunesse Au Seuil de la Vie</p>
        <div className="mt-6 grid gap-4">
          <Field label="Identifiant"><Input value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" className="h-11 rounded-xl" data-testid="input-username" /></Field>
          <Field label="Mot de passe"><Input type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" className="h-11 rounded-xl" data-testid="input-password" /></Field>
        </div>
        {err && <p className="mt-3 text-sm text-destructive" role="alert" data-testid="text-login-error">{err}</p>}
        <button className={`${btnPrimary} mt-6 w-full h-11`} disabled={m.isPending} data-testid="button-login">{m.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}Se connecter</button>
        <Link href="/" className="mt-4 flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-nuit" data-testid="link-back-site"><ArrowLeft className="h-4 w-4" />Retour au site</Link>
      </form>
    </div>
  );
}

// ---------- Dashboard ----------
type Stats = { workers: number; contributions: number; announcements: number; activities: number; suggestionsPending: number; suggestionsApproved: number; byDepartement: { departement: string; c: number }[] };
function Dashboard({ go }: { go: (s: SectionId) => void }) {
  const { data } = useQuery<Stats>({ queryKey: ["/api/admin/stats"], staleTime: 0 });
  const cards = [
    { k: "workers", label: "Ouvriers inscrits", v: data?.workers, icon: Users, s: "ouvriers" as SectionId, tone: "bg-orange text-white" },
    { k: "contributions", label: "Contributions", v: data?.contributions, icon: HandHeart, s: "contributions" as SectionId, tone: "bg-jaune text-nuit" },
    { k: "announcements", label: "Annonces", v: data?.announcements, icon: Megaphone, s: "annonces" as SectionId, tone: "bg-nuit text-jaune" },
    { k: "pending", label: "Suggestions en attente", v: data?.suggestionsPending, icon: MessageSquareText, s: "suggestions" as SectionId, tone: "bg-[#E8F0FF] text-nuit" },
  ];
  const max = Math.max(1, ...(data?.byDepartement ?? []).map((d) => d.c));
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <button key={c.k} onClick={() => go(c.s)} className="rounded-2xl bg-white border border-card-border p-4 sm:p-5 text-left shadow-soft hover:shadow-soft-lg transition" data-testid={`stat-${c.k}`}>
            <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${c.tone}`}><c.icon className="h-5 w-5" /></span>
            <p className="mt-3 text-3xl font-extrabold text-nuit tabular-nums">{data ? c.v : "–"}</p>
            <p className="text-sm text-muted-foreground">{c.label}</p>
          </button>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Ouvriers par département">
          <ul className="grid gap-3">
            {DEPARTEMENTS.map((d) => {
              const c = data?.byDepartement.find((x) => x.departement === d)?.c ?? 0;
              return (
                <li key={d} className="grid grid-cols-[110px_1fr_32px] items-center gap-3 text-sm">
                  <span className="font-medium text-nuit">{d}</span>
                  <span className="h-2.5 rounded-full bg-muted overflow-hidden"><span className="block h-full rounded-full bg-orange" style={{ width: `${(c / max) * 100}%` }} /></span>
                  <span className="text-right tabular-nums font-semibold">{c}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Raccourcis">
          <div className="grid gap-2 sm:grid-cols-2">
            <button className={btnGhost + " justify-start"} onClick={() => go("annonces")}><Plus className="h-4 w-4" />Nouvelle annonce</button>
            <button className={btnGhost + " justify-start"} onClick={() => go("slider")}><ImagePlus className="h-4 w-4" />Image du slider</button>
            <button className={btnGhost + " justify-start"} onClick={() => go("suggestions")}><Check className="h-4 w-4" />Valider des suggestions</button>
            <button className={btnGhost + " justify-start"} onClick={() => go("activites")}><Plus className="h-4 w-4" />Nouvelle activité</button>
            <a className={btnGhost + " justify-start"} href={`${API_BASE}/api/admin/export/workers?token=${getAuthToken()}`} {...ext}><Download className="h-4 w-4" />Export ouvriers (Excel)</a>
            <Link href="/" className={btnGhost + " justify-start"}><ExternalLink className="h-4 w-4" />Voir le site</Link>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{data?.suggestionsApproved ?? 0} suggestions publiées · {data?.activities ?? 0} activités.</p>
        </Panel>
      </div>
    </div>
  );
}

// ---------- Slider ----------
function SliderAdmin() {
  const { data, isLoading } = useQuery<Slide[]>({ queryKey: ["/api/admin/slides"] });
  const t = useErrToast();
  const [del, setDel] = useState<Slide | null>(null);
  const inv = () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/slides"] }); queryClient.invalidateQueries({ queryKey: ["/api/public/site"] }); };
  const add = useMutation({ mutationFn: (image: string) => apiRequest("POST", "/api/admin/slides", { image }), onSuccess: () => { inv(); t.ok("Image ajoutée au slider"); }, onError: t.err });
  const rep = useMutation({ mutationFn: ({ id, image }: { id: number; image: string }) => apiRequest("PATCH", `/api/admin/slides/${id}`, { image }), onSuccess: () => { inv(); t.ok("Image remplacée"); }, onError: t.err });
  const rm = useMutation({ mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/slides/${id}`), onSuccess: () => { inv(); t.ok("Image supprimée"); }, onError: t.err });
  const list = data ?? [];
  return (
    <Panel title="Slider d'accueil" desc={`${list.length}/5 images · taille conseillée 1920×1080 · compression automatique`}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading && <Skeleton className="aspect-video rounded-xl" />}
        {list.map((s, k) => (
          <div key={s.id} className="overflow-hidden rounded-xl border border-border bg-muted" data-testid={`slide-${s.id}`}>
            <img src={img(s.image)} alt={`Slide ${k + 1}`} className="aspect-video w-full object-cover" />
            <div className="flex items-center justify-between gap-2 bg-white p-2.5">
              <span className="text-sm font-semibold text-nuit">Image {k + 1}</span>
              <div className="flex gap-1.5">
                <UploadIconButton label="Remplacer" onUrl={(url) => rep.mutate({ id: s.id, image: url })} testId={`button-replace-slide-${s.id}`} />
                <button className={iconBtn} aria-label="Supprimer" onClick={() => setDel(s)} data-testid={`button-delete-slide-${s.id}`}><Trash2 className="h-4 w-4 text-destructive" /></button>
              </div>
            </div>
          </div>
        ))}
        {list.length < 5 && (
          <UploadTile onUrl={(url) => add.mutate(url)} />
        )}
      </div>
      <ConfirmDelete open={!!del} onOpenChange={(o) => !o && setDel(null)} what="cette image" onConfirm={() => { del && rm.mutate(del.id); setDel(null); }} />
    </Panel>
  );
}
function useUploader(onUrl: (u: string) => void, maxW = 1920, maxH = 1080) {
  const [busy, setBusy] = useState(false);
  const t = useErrToast();
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { const dataUrl = await compressImage(f, maxW, maxH); const r = await (await apiRequest("POST", "/api/admin/upload", { dataUrl })).json(); onUrl(r.url); }
    catch (e) { t.err(e as Error); } finally { setBusy(false); }
  };
  return { busy, pick };
}
function UploadIconButton({ onUrl, label, testId }: { onUrl: (u: string) => void; label: string; testId: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const { busy, pick } = useUploader(onUrl);
  return (<>
    <button className={iconBtn} aria-label={label} onClick={() => ref.current?.click()} data-testid={testId}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}</button>
    <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
  </>);
}
function UploadTile({ onUrl }: { onUrl: (u: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const { busy, pick } = useUploader(onUrl);
  return (<>
    <button onClick={() => ref.current?.click()} className="flex aspect-video flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-oeuf text-nuit hover:border-orange" data-testid="button-add-slide">
      {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-7 w-7 text-orange" />}<span className="text-sm font-semibold">Ajouter une image</span>
    </button>
    <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} data-testid="input-add-slide" />
  </>);
}

// ---------- Settings-based editors ----------
function useSettingsEditor() {
  const { data } = useQuery<SiteSettings>({ queryKey: ["/api/admin/settings"] });
  const t = useErrToast();
  const save = useMutation({
    mutationFn: (patch: Partial<SiteSettings>) => apiRequest("PATCH", "/api/admin/settings", patch),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] }); queryClient.invalidateQueries({ queryKey: ["/api/public/site"] }); queryClient.invalidateQueries({ queryKey: ["/api/public/suggestions"] }); t.ok("Modifications enregistrées"); },
    onError: t.err,
  });
  return { data, save };
}
function SettingsForm({ title, desc, fields, extra }: { title: string; desc?: string; fields: { k: keyof SiteSettings; label: string; long?: boolean; hint?: string; type?: string }[]; extra?: (draft: any, set: (p: any) => void) => ReactNode }) {
  const { data, save } = useSettingsEditor();
  const [draft, setDraft] = useState<any>(null);
  useEffect(() => { if (data && !draft) setDraft(data); }, [data, draft]);
  if (!draft) return <Skeleton className="h-80 rounded-2xl" />;
  const set = (p: any) => setDraft((d: any) => ({ ...d, ...p }));
  const submit = () => {
    const patch: any = {};
    fields.forEach((f) => (patch[f.k] = f.type === "number" ? Number(draft[f.k]) || 0 : draft[f.k]));
    if (extra) patch.team = draft.team;
    save.mutate(patch);
  };
  return (
    <Panel title={title} desc={desc} actions={<button className={btnPrimary} onClick={submit} disabled={save.isPending} data-testid="button-save-settings">{save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Enregistrer</button>}>
      <div className="grid gap-4 md:grid-cols-2">
        {fields.map((f) => (
          <Field key={String(f.k)} label={f.label} hint={f.hint} className={f.long ? "md:col-span-2" : ""}>
            {f.long ? <Textarea rows={5} value={draft[f.k] ?? ""} onChange={(e) => set({ [f.k]: e.target.value })} className="rounded-xl" data-testid={`input-setting-${String(f.k)}`} />
              : <Input type={f.type || "text"} value={draft[f.k] ?? ""} onChange={(e) => set({ [f.k]: e.target.value })} className="h-11 rounded-xl" data-testid={`input-setting-${String(f.k)}`} />}
          </Field>
        ))}
      </div>
      {extra && <div className="mt-6">{extra(draft, set)}</div>}
    </Panel>
  );
}
function TeamEditor({ team, onChange }: { team: TeamMember[]; onChange: (t: TeamMember[]) => void }) {
  const upd = (i: number, p: Partial<TeamMember>) => onChange(team.map((m, k) => (k === i ? { ...m, ...p } : m)));
  return (
    <div>
      <div className="flex items-center justify-between"><h3 className="font-bold text-nuit">Équipe dirigeante</h3>
        <button className={btnGhost} onClick={() => onChange([...team, { name: "", role: "", photo: "" }])} data-testid="button-add-member"><Plus className="h-4 w-4" />Ajouter</button></div>
      <div className="mt-3 grid gap-3">
        {team.map((m, i) => (
          <div key={i} className="grid gap-3 rounded-xl border border-border p-3 md:grid-cols-[auto_1fr_1fr_auto] md:items-end" data-testid={`row-member-${i}`}>
            <ImagePicker label="Photo" value={m.photo} onChange={(url) => upd(i, { photo: url })} maxW={500} maxH={500} testId={`input-member-photo-${i}`} />
            <Field label="Nom"><Input value={m.name} onChange={(e) => upd(i, { name: e.target.value })} className="h-11 rounded-xl" /></Field>
            <Field label="Rôle"><Input value={m.role} onChange={(e) => upd(i, { role: e.target.value })} className="h-11 rounded-xl" /></Field>
            <button className={iconBtn} aria-label="Retirer" onClick={() => onChange(team.filter((_, k) => k !== i))}><Trash2 className="h-4 w-4 text-destructive" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
function PasswordChange() {
  const [cur, setCur] = useState(""); const [nx, setNx] = useState("");
  const t = useErrToast();
  const m = useMutation({ mutationFn: () => apiRequest("POST", 

// ---------- small UI helpers ----------
const btn = "inline-flex items-center justify-center gap-2 rounded-xl h-10 px-4 text-sm font-semibold transition disabled:opacity-60";
const btnPrimary = `${btn} bg-orange text-white hover:brightness-110`;
const btnDark = `${btn} bg-nuit text-white hover:bg-nuit/90`;
const btnGhost = `${btn} border border-border bg-white text-nuit hover:bg-muted`;
const iconBtn = "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white text-nuit hover:bg-muted";

function Field({ label, children, hint, className = "" }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-sm font-semibold text-nuit">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}
function Panel({ title, actions, children, desc }: { title: string; actions?: ReactNode; children: ReactNode; desc?: string }) {
  return (
    <section className="rounded-2xl bg-white border border-card-border shadow-soft">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 sm:px-5 py-4">
        <div className="min-w-0"><h2 className="text-lg font-bold text-nuit">{title}</h2>{desc && <p className="text-sm text-muted-foreground">{desc}</p>}</div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </header>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}
function useErrToast() {
  const { toast } = useToast();
  return {
    ok: (t: string) => toast({ title: t }),
    err: (e: Error) => toast({ title: "Erreur", description: e.message, variant: "destructive" }),
  };
}
function ConfirmDelete({ open, onOpenChange, onConfirm, what }: { open: boolean; onOpenChange: (o: boolean) => void; onConfirm: () => void; what: string }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader><AlertDialogTitle>Supprimer {what} ?</AlertDialogTitle><AlertDialogDescription>Cette action est définitive.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel data-testid="button-cancel-delete">Annuler</AlertDialogCancel><AlertDialogAction onClick={onConfirm} className="bg-destructive text-white hover:bg-destructive/90" data-testid="button-confirm-delete">Supprimer</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ImagePicker({ value, onChange, label = "Image", maxW = 1600, maxH = 1000, testId = "input-image" }: { value: string; onChange: (url: string) => void; label?: string; maxW?: number; maxH?: number; testId?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const t = useErrToast();
  async function pick(f?: File) {
    if (!f) return;
    setBusy(true);
    try {
      const dataUrl = await compressImage(f, maxW, maxH);
      const r = await (await apiRequest("POST", "/api/admin/upload", { dataUrl })).json();
      onChange(r.url);
    } catch (e) { t.err(e as Error); } finally { setBusy(false); if (ref.current) ref.current.value = ""; }
  }
  return (
    <div>
      <span className="text-sm font-semibold text-nuit">{label}</span>
      <div className="mt-1.5 flex items-center gap-3">
        <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-muted border border-border">{value && <img src={img(value)} alt="" className="h-full w-full object-cover" />}</div>
        <div className="flex flex-col gap-1.5">
          <button type="button" onClick={() => ref.current?.click()} className={btnGhost} disabled={busy} data-testid={`button-${testId}`}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{value ? "Remplacer" : "Choisir une image"}
          </button>
          <span className="text-xs text-muted-foreground">Compressée automatiquement en WebP</span>
        </div>
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} data-testid={testId} />
      </div>
    </div>
  );
}

// ---------- Login ----------
function Login({ onLogged }: { onLogged: (u: string) => void }) {
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");
  const m = useMutation({
    mutationFn: async () => (await apiRequest("POST", "/api/auth/login", { username: u, password: p })).json(),
    onSuccess: (r: { token: string; username: string }) => { setAuthToken(r.token); onLogged(r.username); },
    onError: (e: Error) => setErr(e.message),
  });
  return (
    <div className="min-h-screen bg-nuit flex items-center justify-center p-4">
      <form onSubmit={(e) => { e.preventDefault(); setErr(""); m.mutate(); }} className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-soft-lg" data-testid="form-login">
        <EagleMark className="h-14 w-14" />
        <h1 className="mt-4 text-xl font-bold text-nuit">Espace administrateur</h1>
        <p className="text-sm text-muted-foreground">ENVOL – Jeunesse Au Seuil de la Vie</p>
        <div className="mt-6 grid gap-4">
          <Field label="Identifiant"><Input value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" className="h-11 rounded-xl" data-testid="input-username" /></Field>
          <Field label="Mot de passe"><Input type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" className="h-11 rounded-xl" data-testid="input-password" /></Field>
        </div>
        {err && <p className="mt-3 text-sm text-destructive" role="alert" data-testid="text-login-error">{err}</p>}
        <button className={`${btnPrimary} mt-6 w-full h-11`} disabled={m.isPending} data-testid="button-login">{m.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}Se connecter</button>
        <Link href="/" className="mt-4 flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-nuit" data-testid="link-back-site"><ArrowLeft className="h-4 w-4" />Retour au site</Link>
      </form>
    </div>
  );
}

// ---------- Dashboard ----------
type Stats = { workers: number; contributions: number; announcements: number; activities: number; suggestionsPending: number; suggestionsApproved: number; byDepartement: { departement: string; c: number }[] };
function Dashboard({ go }: { go: (s: SectionId) => void }) {
  const { data } = useQuery<Stats>({ queryKey: ["/api/admin/stats"], staleTime: 0 });
  const cards = [
    { k: "workers", label: "Ouvriers inscrits", v: data?.workers, icon: Users, s: "ouvriers" as SectionId, tone: "bg-orange text-white" },
    { k: "contributions", label: "Contributions", v: data?.contributions, icon: HandHeart, s: "contributions" as SectionId, tone: "bg-jaune text-nuit" },
    { k: "announcements", label: "Annonces", v: data?.announcements, icon: Megaphone, s: "annonces" as SectionId, tone: "bg-nuit text-jaune" },
    { k: "pending", label: "Suggestions en attente", v: data?.suggestionsPending, icon: MessageSquareText, s: "suggestions" as SectionId, tone: "bg-[#E8F0FF] text-nuit" },
  ];
  const max = Math.max(1, ...(data?.byDepartement ?? []).map((d) => d.c));
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <button key={c.k} onClick={() => go(c.s)} className="rounded-2xl bg-white border border-card-border p-4 sm:p-5 text-left shadow-soft hover:shadow-soft-lg transition" data-testid={`stat-${c.k}`}>
            <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${c.tone}`}><c.icon className="h-5 w-5" /></span>
            <p className="mt-3 text-3xl font-extrabold text-nuit tabular-nums">{data ? c.v : "–"}</p>
            <p className="text-sm text-muted-foreground">{c.label}</p>
          </button>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Ouvriers par département">
          <ul className="grid gap-3">
            {DEPARTEMENTS.map((d) => {
              const c = data?.byDepartement.find((x) => x.departement === d)?.c ?? 0;
              return (
                <li key={d} className="grid grid-cols-[110px_1fr_32px] items-center gap-3 text-sm">
                  <span className="font-medium text-nuit">{d}</span>
                  <span className="h-2.5 rounded-full bg-muted overflow-hidden"><span className="block h-full rounded-full bg-orange" style={{ width: `${(c / max) * 100}%` }} /></span>
                  <span className="text-right tabular-nums font-semibold">{c}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Raccourcis">
          <div className="grid gap-2 sm:grid-cols-2">
            <button className={btnGhost + " justify-start"} onClick={() => go("annonces")}><Plus className="h-4 w-4" />Nouvelle annonce</button>
            <button className={btnGhost + " justify-start"} onClick={() => go("slider")}><ImagePlus className="h-4 w-4" />Image du slider</button>
            <button className={btnGhost + " justify-start"} onClick={() => go("suggestions")}><Check className="h-4 w-4" />Valider des suggestions</button>
            <button className={btnGhost + " justify-start"} onClick={() => go("activites")}><Plus className="h-4 w-4" />Nouvelle activité</button>
            <a className={btnGhost + " justify-start"} href={`${API_BASE}/api/admin/export/workers?token=${getAuthToken()}`} {...ext}><Download className="h-4 w-4" />Export ouvriers (Excel)</a>
            <Link href="/" className={btnGhost + " justify-start"}><ExternalLink className="h-4 w-4" />Voir le site</Link>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{data?.suggestionsApproved ?? 0} suggestions publiées · {data?.activities ?? 0} activités.</p>
        </Panel>
      </div>
    </div>
  );
}

// ---------- Slider ----------
function SliderAdmin() {
  const { data, isLoading } = useQuery<Slide[]>({ queryKey: ["/api/admin/slides"] });
  const t = useErrToast();
  const [del, setDel] = useState<Slide | null>(null);
  const inv = () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/slides"] }); queryClient.invalidateQueries({ queryKey: ["/api/public/site"] }); };
  const add = useMutation({ mutationFn: (image: string) => apiRequest("POST", "/api/admin/slides", { image }), onSuccess: () => { inv(); t.ok("Image ajoutée au slider"); }, onError: t.err });
  const rep = useMutation({ mutationFn: ({ id, image }: { id: number; image: string }) => apiRequest("PATCH", `/api/admin/slides/${id}`, { image }), onSuccess: () => { inv(); t.ok("Image remplacée"); }, onError: t.err });
  const rm = useMutation({ mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/slides/${id}`), onSuccess: () => { inv(); t.ok("Image supprimée"); }, onError: t.err });
  const list = data ?? [];
  return (
    <Panel title="Slider d'accueil" desc={`${list.length}/5 images · taille conseillée 1920×1080 · compression automatique`}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading && <Skeleton className="aspect-video rounded-xl" />}
        {list.map((s, k) => (
          <div key={s.id} className="overflow-hidden rounded-xl border border-border bg-muted" data-testid={`slide-${s.id}`}>
            <img src={img(s.image)} alt={`Slide ${k + 1}`} className="aspect-video w-full object-cover" />
            <div className="flex items-center justify-between gap-2 bg-white p-2.5">
              <span className="text-sm font-semibold text-nuit">Image {k + 1}</span>
              <div className="flex gap-1.5">
                <UploadIconButton label="Remplacer" onUrl={(url) => rep.mutate({ id: s.id, image: url })} testId={`button-replace-slide-${s.id}`} />
                <button className={iconBtn} aria-label="Supprimer" onClick={() => setDel(s)} data-testid={`button-delete-slide-${s.id}`}><Trash2 className="h-4 w-4 text-destructive" /></button>
              </div>
            </div>
          </div>
        ))}
        {list.length < 5 && (
          <UploadTile onUrl={(url) => add.mutate(url)} />
        )}
      </div>
      <ConfirmDelete open={!!del} onOpenChange={(o) => !o && setDel(null)} what="cette image" onConfirm={() => { del && rm.mutate(del.id); setDel(null); }} />
    </Panel>
  );
}
function useUploader(onUrl: (u: string) => void, maxW = 1920, maxH = 1080) {
  const [busy, setBusy] = useState(false);
  const t = useErrToast();
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { const dataUrl = await compressImage(f, maxW, maxH); const r = await (await apiRequest("POST", "/api/admin/upload", { dataUrl })).json(); onUrl(r.url); }
    catch (e) { t.err(e as Error); } finally { setBusy(false); }
  };
  return { busy, pick };
}
function UploadIconButton({ onUrl, label, testId }: { onUrl: (u: string) => void; label: string; testId: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const { busy, pick } = useUploader(onUrl);
  return (<>
    <button className={iconBtn} aria-label={label} onClick={() => ref.current?.click()} data-testid={testId}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}</button>
    <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
  </>);
}
function UploadTile({ onUrl }: { onUrl: (u: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const { busy, pick } = useUploader(onUrl);
  return (<>
    <button onClick={() => ref.current?.click()} className="flex aspect-video flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-oeuf text-nuit hover:border-orange" data-testid="button-add-slide">
      {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-7 w-7 text-orange" />}<span className="text-sm font-semibold">Ajouter une image</span>
    </button>
    <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} data-testid="input-add-slide" />
  </>);
}

// ---------- Settings-based editors ----------
function useSettingsEditor() {
  const { data } = useQuery<SiteSettings>({ queryKey: ["/api/admin/settings"] });
  const t = useErrToast();
  const save = useMutation({
    mutationFn: (patch: Partial<SiteSettings>) => apiRequest("PATCH", "/api/admin/settings", patch),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] }); queryClient.invalidateQueries({ queryKey: ["/api/public/site"] }); queryClient.invalidateQueries({ queryKey: ["/api/public/suggestions"] }); t.ok("Modifications enregistrées"); },
    onError: t.err,
  });
  return { data, save };
}
function SettingsForm({ title, desc, fields, extra }: { title: string; desc?: string; fields: { k: keyof SiteSettings; label: string; long?: boolean; hint?: string; type?: string }[]; extra?: (draft: any, set: (p: any) => void) => ReactNode }) {
  const { data, save } = useSettingsEditor();
  const [draft, setDraft] = useState<any>(null);
  useEffect(() => { if (data && !draft) setDraft(data); }, [data, draft]);
  if (!draft) return <Skeleton className="h-80 rounded-2xl" />;
  const set = (p: any) => setDraft((d: any) => ({ ...d, ...p }));
  const submit = () => {
    const patch: any = {};
    fields.forEach((f) => (patch[f.k] = f.type === "number" ? Number(draft[f.k]) || 0 : draft[f.k]));
    if (extra) patch.team = draft.team;
    save.mutate(patch);
  };
  return (
    <Panel title={title} desc={desc} actions={<button className={btnPrimary} onClick={submit} disabled={save.isPending} data-testid="button-save-settings">{save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Enregistrer</button>}>
      <div className="grid gap-4 md:grid-cols-2">
        {fields.map((f) => (
          <Field key={String(f.k)} label={f.label} hint={f.hint} className={f.long ? "md:col-span-2" : ""}>
            {f.long ? <Textarea rows={5} value={draft[f.k] ?? ""} onChange={(e) => set({ [f.k]: e.target.value })} className="rounded-xl" data-testid={`input-setting-${String(f.k)}`} />
              : <Input type={f.type || "text"} value={draft[f.k] ?? ""} onChange={(e) => set({ [f.k]: e.target.value })} className="h-11 rounded-xl" data-testid={`input-setting-${String(f.k)}`} />}
          </Field>
        ))}
      </div>
      {extra && <div className="mt-6">{extra(draft, set)}</div>}
    </Panel>
  );
}
function TeamEditor({ team, onChange }: { team: TeamMember[]; onChange: (t: TeamMember[]) => void }) {
  const upd = (i: number, p: Partial<TeamMember>) => onChange(team.map((m, k) => (k === i ? { ...m, ...p } : m)));
  return (
    <div>
      <div className="flex items-center justify-between"><h3 className="font-bold text-nuit">Équipe dirigeante</h3>
        <button className={btnGhost} onClick={() => onChange([...team, { name: "", role: "", photo: "" }])} data-testid="button-add-member"><Plus className="h-4 w-4" />Ajouter</button></div>
      <div className="mt-3 grid gap-3">
        {team.map((m, i) => (
          <div key={i} className="grid gap-3 rounded-xl border border-border p-3 md:grid-cols-[auto_1fr_1fr_auto] md:items-end" data-testid={`row-member-${i}`}>
            <ImagePicker label="Photo" value={m.photo} onChange={(url) => upd(i, { photo: url })} maxW={500} maxH={500} testId={`input-member-photo-${i}`} />
            <Field label="Nom"><Input value={m.name} onChange={(e) => upd(i, { name: e.target.value })} className="h-11 rounded-xl" /></Field>
            <Field label="Rôle"><Input value={m.role} onChange={(e) => upd(i, { role: e.target.value })} className="h-11 rounded-xl" /></Field>
            <button className={iconBtn} aria-label="Retirer" onClick={() => onChange(team.filter((_, k) => k !== i))}><Trash2 className="h-4 w-4 text-destructive" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
function PasswordChange() {
  const [cur, setCur] = useState(""); const [nx, setNx] = useState("");
  const t = useErrToast();
  const m = useMutation({ mutationFn: () => apiRequest("POST", "/api/admin/password", { current: cur, next: nx }), onSuccess: () => { setCur(""); setNx(""); t.ok("Mot de passe modifié"); }, onError: t.err });
  return (
    <Panel title="Mot de passe administrateur" desc="Stocké de façon chiffrée (hash scrypt).">
      <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <Field label="Mot de passe actuel"><Input type="password" value={cur} onChange={(e) => setCur(e.target.value)} className="h-11 rounded-xl" data-testid="input-current-password" /></Field>
        <Field label="Nouveau (8 caractères min.)"><Input type="password" value={nx} onChange={(e) => setNx(e.target.value)} className="h-11 rounded-xl" data-testid="input-new-password" /></Field>
        <button className={btnDark + " h-11"} disabled={m.isPending || !cur || nx.length < 8} onClick={() => m.mutate()} data-testid="button-change-password">Changer</button>
      </div>
    </Panel>
  );
}

// ---------- Announcements ----------
const emptyAnn = { title: "", date: new Date().toISOString().slice(0, 10), lieu: "", tag: "Formation", description: "", image: "", published: true };
function AnnouncementsAdmin() {
  const { data, isLoading } = useQuery<Announcement[]>({ queryKey: ["/api/admin/announcements"] });
  const [edit, setEdit] = useState<any>(null);
  const [del, setDel] = useState<Announcement | null>(null);
  const [q, setQ] = useState("");
  const t = useErrToast();
  const inv = () => { ["/api/admin/announcements", "/api/public/announcements", "/api/admin/stats"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] })); };
  const save = useMutation({
    mutationFn: (a: any) => { const { id, ...body } = a; return id ? apiRequest("PATCH", `/api/admin/announcements/${id}`, body) : apiRequest("POST", "/api/admin/announcements", body); },
    onSuccess: () => { inv(); setEdit(null); t.ok("Annonce enregistrée"); }, onError: t.err,
  });
  const toggle = useMutation({ mutationFn: (a: Announcement) => apiRequest("PATCH", `/api/admin/announcements/${a.id}`, { published: !a.published }), onSuccess: inv, onError: t.err });
  const rm = useMutation({ mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/announcements/${id}`), onSuccess: () => { inv(); t.ok("Annonce supprimée"); }, onError: t.err });
  const list = [...(data ?? [])].reverse().filter((a) => !q || a.title.toLowerCase().includes(q.toLowerCase()));
  return (
    <Panel title="Annonces" desc={`${data?.length ?? 0} annonces · publiées ou en brouillon`} actions={<>
      <Input placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} className="h-10 w-44 rounded-xl" data-testid="input-admin-search-ann" />
      <button className={btnPrimary} onClick={() => setEdit({ ...emptyAnn })} data-testid="button-new-annonce"><Plus className="h-4 w-4" />Nouvelle annonce</button></>}>
      {isLoading ? <Skeleton className="h-40" /> : (
        <ul className="divide-y divide-border">
          {list.map((a) => { const b = dateBadge(a.date); return (
            <li key={a.id} className="flex flex-wrap sm:flex-nowrap items-center gap-3 py-3" data-testid={`row-annonce-${a.id}`}>
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">{a.image && <img src={img(a.image)} alt="" className="h-full w-full object-cover" />}</div>
              <div className="min-w-0 flex-1 basis-[calc(100%-92px)] sm:basis-auto">
                <p className="font-semibold text-nuit sm:truncate">{a.title}</p>
                <p className="text-xs text-muted-foreground">{b.day} {b.month} {b.year} · {a.tag} · {a.lieu}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${a.published ? "bg-[#E8F7EE] text-[#14532D]" : "bg-muted text-muted-foreground"}`} data-testid={`status-annonce-${a.id}`}>{a.published ? "Publiée" : "Brouillon"}</span>
              <div className="flex gap-1.5">
                <button className={iconBtn} aria-label={a.published ? "Dépublier" : "Publier"} title={a.published ? "Dépublier" : "Publier"} onClick={() => toggle.mutate(a)} data-testid={`button-toggle-annonce-${a.id}`}>{a.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                <button className={iconBtn} aria-label="Modifier" onClick={() => setEdit({ ...a })} data-testid={`button-edit-annonce-${a.id}`}><Pencil className="h-4 w-4" /></button>
                <button className={iconBtn} aria-label="Supprimer" onClick={() => setDel(a)} data-testid={`button-delete-annonce-${a.id}`}><Trash2 className="h-4 w-4 text-destructive" /></button>
              </div>
            </li>); })}
          {list.length === 0 && <li className="py-8 text-center text-muted-foreground">Aucune annonce.</li>}
        </ul>
      )}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl">
          <DialogHeader><DialogTitle>{edit?.id ? "Modifier l'annonce" : "Nouvelle annonce"}</DialogTitle></DialogHeader>
          {edit && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Titre *" className="sm:col-span-2"><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} className="h-11 rounded-xl" data-testid="input-ann-title" /></Field>
              <Field label="Date *"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} className="h-11 rounded-xl" data-testid="input-ann-date" /></Field>
              <Field label="Tag / catégorie" hint="Ex : Leadership, Formation, Louange"><Input value={edit.tag} onChange={(e) => setEdit({ ...edit, tag: e.target.value })} list="tags" className="h-11 rounded-xl" data-testid="input-ann-tag" />
                <datalist id="tags">{["Leadership", "Formation", "Louange", "Évangélisation", "Retraite", "Conférence", "Inscriptions", "Social"].map((x) => <option key={x} value={x} />)}</datalist></Field>
              <Field label="Lieu" className="sm:col-span-2"><Input value={edit.lieu} onChange={(e) => setEdit({ ...edit, lieu: e.target.value })} className="h-11 rounded-xl" data-testid="input-ann-lieu" /></Field>
              <Field label="Description courte" className="sm:col-span-2"><Textarea rows={3} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} className="rounded-xl" data-testid="input-ann-description" /></Field>
              <div className="sm:col-span-2"><ImagePicker value={edit.image} onChange={(url) => setEdit({ ...edit, image: url })} testId="input-ann-image" /></div>
              <label className="flex items-center gap-3 sm:col-span-2"><Switch checked={edit.published} onCheckedChange={(v) => setEdit({ ...edit, published: v })} data-testid="switch-ann-published" /><span className="text-sm font-semibold">{edit.published ? "Publiée" : "Brouillon (non visible sur le site)"}</span></label>
            </div>
          )}
          <DialogFooter className="gap-2"><button className={btnGhost} onClick={() => setEdit(null)}>Annuler</button><button className={btnPrimary} disabled={save.isPending} onClick={() => save.mutate(edit)} data-testid="button-save-annonce">{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Enregistrer</button></DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDelete open={!!del} onOpenChange={(o) => !o && setDel(null)} what={`« ${del?.title} »`} onConfirm={() => { del && rm.mutate(del.id); setDel(null); }} />
    </Panel>
  );
}

type Department = {
  id: number;
  name: string;
  description?: string;
};

type WorkerAnnouncement = {
  id: number;
  departmentId: number | null;
  title: string;
  content: string;
  author: string;
  createdAt: number;
  departmentName: string | null;
};

function WorkerAnnouncementsAdmin() {
  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["/api/admin/departments"],
  });

  const { data: announcements = [], isLoading } =
    useQuery<WorkerAnnouncement[]>({
      queryKey: ["/api/admin/department-announcements"],
    });

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [departmentId, setDepartmentId] = useState("all");
  const t = useErrToast();

  const publish = useMutation({
    mutationFn: () =>
      apiRequest("POST", "/api/admin/department-announcements", {
        departmentId:
          departmentId === "all" ? null : Number(departmentId),
        title: title.trim(),
        content: content.trim(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/admin/department-announcements"],
      });
      setTitle("");
      setContent("");
      setDepartmentId("all");
      t.ok("Annonce ouvriers publiée");
    },
    onError: t.err,
  });

  return (
    <Panel
      title="Annonces des ouvriers"
      desc="Publier une information générale ou destinée à un département."
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim() && content.trim()) {
            publish.mutate();
          }
        }}
      >
        <Field label="Destinataires">
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="h-11 w-full rounded-xl border bg-white px-3"
          >
            <option value="all">Tous les ouvriers</option>
            {departments.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Titre *">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            required
            className="h-11 rounded-xl"
            placeholder="Titre de l'annonce"
          />
        </Field>

        <Field label="Message *">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={5}
            maxLength={5000}
            required
            className="rounded-xl"
            placeholder="Écris ton annonce..."
          />
        </Field>

        <button
          type="submit"
          disabled={publish.isPending || !title.trim() || !content.trim()}
          className={btnPrimary}
        >
          {publish.isPending && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
          Publier l'annonce
        </button>
      </form>

      <div className="mt-8">
        <h3 className="mb-4 font-bold text-nuit">
          Historique des annonces
        </h3>

        {isLoading ? (
          <Skeleton className="h-32" />
        ) : announcements.length === 0 ? (
          <p className="py-6 text-center text-muted-foreground">
            Aucune annonce publiée.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {[...announcements].reverse().map((a) => (
              <li key={a.id} className="py-4">
                <div className="mb-2 flex flex-wrap justify-between gap-2">
                  <strong className="text-nuit">{a.title}</strong>
                  <span className="rounded-full bg-orange/10 px-3 py-1 text-xs font-semibold text-orange">
                    {a.departmentName || "Tous les ouvriers"}
                  </span>
                </div>

                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {a.content}
                </p>

                <p className="mt-2 text-xs text-muted-foreground">
                  {a.author} · {new Date(a.createdAt).toLocaleString("fr-FR")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}

// ---------- Activities ----------
const emptyAct = { title: "", category: "speciale", description: "", date: "", lieu: "", image: "", fbPhotos: "", fbVideos: "", schedule: "", theme: "", speakers: "", programUrl: "", gallery: "[]", upcoming: false, published: true };
function ActivitiesAdmin() {
  const { data, isLoading } = useQuery<Activity[]>({ queryKey: ["/api/admin/activities"] });
  const [edit, setEdit] = useState<any>(null);
  const [del, setDel] = useState<Activity | null>(null);
  const [cat, setCat] = useState("");
  const t = useErrToast();
  const inv = () => { ["/api/admin/activities", "/api/public/activities", "/api/admin/stats"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] })); };
  const save = useMutation({
    mutationFn: (a: any) => { const { id, ...body } = a; return id ? apiRequest("PATCH", `/api/admin/activities/${id}`, body) : apiRequest("POST", "/api/admin/activities", body); },
    onSuccess: () => { inv(); setEdit(null); t.ok("Activité enregistrée"); }, onError: t.err,
  });
  const toggle = useMutation({ mutationFn: (a: Activity) => apiRequest("PATCH", `/api/admin/activities/${a.id}`, { published: !a.published }), onSuccess: inv, onError: t.err });
  const rm = useMutation({ mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/activities/${id}`), onSuccess: () => { inv(); t.ok("Activité supprimée"); }, onError: t.err });
  const list = (data ?? []).filter((a) => !cat || a.category === cat);
  const gallery: string[] = edit ? (() => { try { return JSON.parse(edit.gallery || "[]"); } catch { return []; } })() : [];
  return (
    <Panel title="Activités" desc="Culte hebdomadaire, conférences et activités spéciales, avec liens Facebook / YouTube" actions={<>
      <select value={cat} onChange={(e) => setCat(e.target.value)} className="h-10 rounded-xl border border-border bg-white px-3 text-sm" data-testid="select-admin-cat"><option value="">Toutes catégories</option>{Object.entries(ACT_CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <button className={btnPrimary} onClick={() => setEdit({ ...emptyAct })} data-testid="button-new-activite"><Plus className="h-4 w-4" />Nouvelle activité</button></>}>
      {isLoading ? <Skeleton className="h-40" /> : (
        <ul className="divide-y divide-border">
          {list.map((a) => (
            <li key={a.id} className="flex flex-wrap sm:flex-nowrap items-center gap-3 py-3" data-testid={`row-activite-${a.id}`}>
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">{a.image && <img src={img(a.image)} alt="" className="h-full w-full object-cover" />}</div>
              <div className="min-w-0 flex-1 basis-[calc(100%-92px)] sm:basis-auto">
                <p className="font-semibold text-nuit sm:truncate">{a.title} {a.upcoming && <span className="ml-1 rounded-full bg-orange px-2 py-0.5 text-[10px] font-bold text-white align-middle">À VENIR</span>}</p>
                <p className="text-xs text-muted-foreground">{ACT_CATS[a.category as keyof typeof ACT_CATS]} · {a.date ? longDate(a.date) : a.schedule} {a.fbPhotos && "· Facebook ✓"}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${a.published ? "bg-[#E8F7EE] text-[#14532D]" : "bg-muted text-muted-foreground"}`}>{a.published ? "Publiée" : "Brouillon"}</span>
              <div className="flex gap-1.5">
                <button className={iconBtn} aria-label={a.published ? "Dépublier" : "Publier"} onClick={() => toggle.mutate(a)}>{a.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                <button className={iconBtn} aria-label="Modifier" onClick={() => setEdit({ ...a })} data-testid={`button-edit-activite-${a.id}`}><Pencil className="h-4 w-4" /></button>
                <button className={iconBtn} aria-label="Supprimer" onClick={() => setDel(a)} data-testid={`button-delete-activite-${a.id}`}><Trash2 className="h-4 w-4 text-destructive" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl">
          <DialogHeader><DialogTitle>{edit?.id ? "Modifier l'activité" : "Nouvelle activité"}</DialogTitle></DialogHeader>
          {edit && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Titre *" className="sm:col-span-2"><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} className="h-11 rounded-xl" data-testid="input-act-title" /></Field>
              <Field label="Catégorie *"><select value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })} className="h-11 w-full rounded-xl border border-input bg-white px-3" data-testid="select-act-category">{Object.entries(ACT_CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              <Field label="Date"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} className="h-11 rounded-xl" data-testid="input-act-date" /></Field>
              <Field label="Lieu" className="sm:col-span-2"><Input value={edit.lieu} onChange={(e) => setEdit({ ...edit, lieu: e.target.value })} className="h-11 rounded-xl" /></Field>
              <Field label="Description" className="sm:col-span-2"><Textarea rows={3} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} className="rounded-xl" data-testid="input-act-description" /></Field>
              {edit.category === "culte" && <Field label="Jour / heure" className="sm:col-span-2"><Input value={edit.schedule} onChange={(e) => setEdit({ ...edit, schedule: e.target.value })} placeholder="Chaque samedi · 14h00" className="h-11 rounded-xl" /></Field>}
              {edit.category === "conference" && <>
                <Field label="Thème"><Input value={edit.theme} onChange={(e) => setEdit({ ...edit, theme: e.target.value })} className="h-11 rounded-xl" /></Field>
                <Field label="Orateurs"><Input value={edit.speakers} onChange={(e) => setEdit({ ...edit, speakers: e.target.value })} className="h-11 rounded-xl" /></Field>
                <Field label="Lien programme PDF (optionnel)" className="sm:col-span-2" hint="Lien Google Drive, Dropbox…"><Input value={edit.programUrl} onChange={(e) => setEdit({ ...edit, programUrl: e.target.value })} placeholder="https://" className="h-11 rounded-xl" /></Field>
                <label className="flex items-center gap-3 sm:col-span-2"><Switch checked={edit.upcoming} onCheckedChange={(v) => setEdit({ ...edit, upcoming: v })} /><span className="text-sm font-semibold">Édition à venir (mise en avant)</span></label>
              </>}
              <Field label="Lien Facebook Photos"><Input value={edit.fbPhotos} onChange={(e) => setEdit({ ...edit, fbPhotos: e.target.value })} placeholder="https://facebook.com/…" className="h-11 rounded-xl" data-testid="input-act-fb" /></Field>
              <Field label="Lien Facebook Vidéos / YouTube"><Input value={edit.fbVideos} onChange={(e) => setEdit({ ...edit, fbVideos: e.target.value })} placeholder="https://youtube.com/…" className="h-11 rounded-xl" data-testid="input-act-video" /></Field>
              <div className="sm:col-span-2"><ImagePicker label="Image de couverture" value={edit.image} onChange={(url) => setEdit({ ...edit, image: url })} testId="input-act-image" /></div>
              {edit.category === "culte" && (
                <div className="sm:col-span-2">
                  <span className="text-sm font-semibold text-nuit">3 photos d'aperçu</span>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((k) => (
                      <GallerySlot key={k} url={gallery[k] || ""} onUrl={(u) => { const g = [...gallery]; g[k] = u; setEdit({ ...edit, gallery: JSON.stringify(g.filter(Boolean)) }); }} />
                    ))}
                  </div>
                </div>
              )}
              <label className="flex items-center gap-3 sm:col-span-2"><Switch checked={edit.published} onCheckedChange={(v) => setEdit({ ...edit, published: v })} /><span className="text-sm font-semibold">{edit.published ? "Publiée" : "Brouillon"}</span></label>
            </div>
          )}
          <DialogFooter className="gap-2"><button className={btnGhost} onClick={() => setEdit(null)}>Annuler</button><button className={btnPrimary} disabled={save.isPending} onClick={() => save.mutate(edit)} data-testid="button-save-activite">{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Enregistrer</button></DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDelete open={!!del} onOpenChange={(o) => !o && setDel(null)} what={`« ${del?.title} »`} onConfirm={() => { del && rm.mutate(del.id); setDel(null); }} />
    </Panel>
  );
}
function GallerySlot({ url, onUrl }: { url: string; onUrl: (u: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const { busy, pick } = useUploader(onUrl, 1000, 1000);
  return (<>
    <button type="button" onClick={() => ref.current?.click()} className="relative aspect-[4/3] overflow-hidden rounded-xl border-2 border-dashed border-border bg-oeuf flex items-center justify-center">
      {url ? <img src={img(url)} alt="" className="absolute inset-0 h-full w-full object-cover" /> : busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5 text-orange" />}
    </button>
    <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
  </>);
}

// ---------- Suggestions ----------
function SuggestionsAdmin() {
  const { data, isLoading } = useQuery<Suggestion[]>({ queryKey: ["/api/admin/suggestions"], staleTime: 0 });
  const [tab, setTab] = useState<"pending" | "approved" | "rejected">("pending");
  const [del, setDel] = useState<Suggestion | null>(null);
  const t = useErrToast();
  const inv = () => { ["/api/admin/suggestions", "/api/public/suggestions", "/api/admin/stats"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] })); };
  const set = useMutation({ mutationFn: ({ id, status }: { id: number; status: string }) => apiRequest("PATCH", `/api/admin/suggestions/${id}`, { status }), onSuccess: (_r, v) => { inv(); t.ok(v.status === "approved" ? "Suggestion validée et publiée" : v.status === "rejected" ? "Suggestion refusée" : "Remise en attente"); }, onError: t.err });
  const rm = useMutation({ mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/suggestions/${id}`), onSuccess: inv, onError: t.err });
  const counts = { pending: 0, approved: 0, rejected: 0 } as Record<string, number>;
  (data ?? []).forEach((s) => (counts[s.status] = (counts[s.status] || 0) + 1));
  const list = (data ?? []).filter((s) => s.status === tab);
  const labels = { pending: "En attente", approved: "Validées", rejected: "Refusées" };
  return (
    <Panel title="Suggestions" desc="Seules les suggestions validées apparaissent sur le site.">
      <div className="flex flex-wrap gap-2" role="tablist">
        {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-4 h-10 text-sm font-semibold ${tab === k ? "bg-nuit text-white" : "bg-muted text-nuit"}`} data-testid={`tab-sugg-${k}`}>
            {labels[k]} <span className={`ml-1 rounded-full px-1.5 text-xs ${tab === k ? "bg-jaune text-nuit" : "bg-white"}`}>{counts[k] || 0}</span>
          </button>
        ))}
      </div>
      <ul className="mt-4 grid gap-3">
        {isLoading && <Skeleton className="h-24" />}
        {list.map((s) => (
          <li key={s.id} className="rounded-xl border border-border p-4" data-testid={`row-sugg-${s.id}`}>
            <p className="text-[15px] text-nuit wrap-anywhere">{s.content}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">{s.category}</span>
              <span className="text-xs text-muted-foreground">{relTime(s.createdAt)}{s.status === "approved" ? ` · ${s.likes} soutiens` : ""}</span>
              <div className="ml-auto flex gap-2">
                {s.status !== "approved" && <button className={`${btn} h-9 bg-[#16A34A] text-white`} onClick={() => set.mutate({ id: s.id, status: "approved" })} data-testid={`button-approve-${s.id}`}><Check className="h-4 w-4" />Valider</button>}
                {s.status !== "rejected" && <button className={`${btn} h-9 border border-border bg-white text-destructive`} onClick={() => set.mutate({ id: s.id, status: "rejected" })} data-testid={`button-reject-${s.id}`}><X className="h-4 w-4" />Refuser</button>}
                {s.status === "rejected" && <button className={iconBtn} aria-label="Supprimer" onClick={() => setDel(s)}><Trash2 className="h-4 w-4 text-destructive" /></button>}
              </div>
            </div>
          </li>
        ))}
        {!isLoading && list.length === 0 && <li className="py-8 text-center text-muted-foreground">Rien ici pour le moment.</li>}
      </ul>
      <ConfirmDelete open={!!del} onOpenChange={(o) => !o && setDel(null)} what="cette suggestion" onConfirm={() => { del && rm.mutate(del.id); setDel(null); }} />
    </Panel>
  );
}

// ---------- Workers ----------
const STATUTS = [{ v: "nouveau", l: "Nouveau" }, { v: "contacte", l: "Contacté" }, { v: "confirme", l: "Confirmé" }];
function WorkersAdmin() {
  const { data, isLoading } = useQuery<Worker[]>({ queryKey: ["/api/admin/workers"], staleTime: 0 });
  const [dep, setDep] = useState("");
  const [st, setSt] = useState("");
  const [open, setOpen] = useState<Worker | null>(null);
  const [del, setDel] = useState<Worker | null>(null);
  const t = useErrToast();
  const inv = () => { ["/api/admin/workers", "/api/admin/stats"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] })); };
  const setStatus = useMutation({ mutationFn: ({ id, statut }: { id: number; statut: string }) => apiRequest("PATCH", `/api/admin/workers/${id}`, { statut }), onSuccess: inv, onError: t.err });
  const rm = useMutation({ mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/workers/${id}`), onSuccess: inv, onError: t.err });
  const list = (data ?? []).filter((w) => (!dep || w.departement === dep) && (!st || w.statut === st));
  const exportUrl = `${API_BASE}/api/admin/export/workers?token=${getAuthToken()}${dep ? `&departement=${encodeURIComponent(dep)}` : ""}`;
  const stCls: Record<string, string> = { nouveau: "bg-jaune/30 text-nuit", contacte: "bg-[#E8F0FF] text-[#1E3A8A]", confirme: "bg-[#E8F7EE] text-[#14532D]" };
  return (
    <Panel title="Ouvriers" desc={`${list.length} inscrit(s)${dep ? ` – ${dep}` : ""}`} actions={<>
      <select value={dep} onChange={(e) => setDep(e.target.value)} className="h-10 rounded-xl border border-border bg-white px-3 text-sm" data-testid="select-filter-dep"><option value="">Tous départements</option>{DEPARTEMENTS.map((d) => <option key={d}>{d}</option>)}</select>
      <select value={st} onChange={(e) => setSt(e.target.value)} className="h-10 rounded-xl border border-border bg-white px-3 text-sm" data-testid="select-filter-statut"><option value="">Tous statuts</option>{STATUTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}</select>
      <a href={exportUrl} {...ext} className={btnDark} data-testid="link-export-workers"><Download className="h-4 w-4" />Export Excel</a></>}>
      {isLoading ? <Skeleton className="h-40" /> : list.length === 0 ? <p className="py-8 text-center text-muted-foreground" data-testid="status-no-workers">Aucun ouvrier inscrit pour ce filtre.</p> : (
        <div className="overflow-x-auto -mx-4 sm:mx-0">
          <table className="w-full min-w-[720px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-muted-foreground"><th className="px-4 py-2">Nom</th><th className="px-2">WhatsApp</th><th className="px-2">Département</th><th className="px-2">Église</th><th className="px-2">Inscrit</th><th className="px-2">Statut</th><th className="px-2"></th></tr></thead>
            <tbody className="divide-y divide-border">
              {list.map((w) => (
                <tr key={w.id} data-testid={`row-worker-${w.id}`}>
                  <td className="px-4 py-3"><button className="font-semibold text-nuit hover:text-orange text-left" onClick={() => setOpen(w)}>{w.nom}</button>{w.age && <span className="text-muted-foreground"> · {w.age} ans</span>}</td>
                  <td className="px-2"><a href={waLink(w.whatsapp, `Bonjour ${w.nom}, merci pour votre inscription comme ouvrier ENVOL !`)} {...ext} className="inline-flex items-center gap-1.5 text-[#128C7E] font-semibold hover:underline whitespace-nowrap" data-testid={`link-wa-${w.id}`}><SiWhatsapp className="h-4 w-4" />{w.whatsapp}</a></td>
                  <td className="px-2">{w.departement}</td>
                  <td className="px-2 text-muted-foreground">{w.eglise || "–"}</td>
                  <td className="px-2 text-muted-foreground whitespace-nowrap">{relTime(w.createdAt)}</td>
                  <td className="px-2"><select value={w.statut} onChange={(e) => setStatus.mutate({ id: w.id, statut: e.target.value })} className={`h-8 rounded-full px-2.5 text-xs font-bold border-0 ${stCls[w.statut]}`} data-testid={`select-statut-${w.id}`}>{STATUTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}</select></td>
                  <td className="px-2 text-right"><button className={iconBtn} aria-label="Supprimer" onClick={() => setDel(w)}><Trash2 className="h-4 w-4 text-destructive" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>{open?.nom}</DialogTitle></DialogHeader>
          {open && <dl className="grid grid-cols-[130px_1fr] gap-y-2 text-sm">
            {[["WhatsApp", open.whatsapp], ["Âge", open.age], ["Église", open.eglise], ["Département", open.departement], ["Disponibilité", open.disponibilite], ["Motivation", open.motivation]].map(([k, v]) => <Fragment key={k}><dt className="font-semibold text-muted-foreground">{k}</dt><dd className="wrap-anywhere">{v || "–"}</dd></Fragment>)}
          </dl>}
        </DialogContent>
      </Dialog>
      <ConfirmDelete open={!!del} onOpenChange={(o) => !o && setDel(null)} what={`l'inscription de ${del?.nom}`} onConfirm={() => { del && rm.mutate(del.id); setDel(null); }} />
    </Panel>
  );
}

// ---------- Contributions ----------
function ContributionsAdmin() {
  const { data, isLoading } = useQuery<Contribution[]>({ queryKey: ["/api/admin/contributions"], staleTime: 0 });
  const [type, setType] = useState("");
  const [del, setDel] = useState<Contribution | null>(null);
  const t = useErrToast();
  const rm = useMutation({ mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/contributions/${id}`), onSuccess: () => { ["/api/admin/contributions", "/api/admin/stats"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] })); }, onError: t.err });
  const list = (data ?? []).filter((c) => !type || c.type === type);
  return (
    <Panel title="Contributions" desc={`${list.length} contribution(s)`} actions={<>
      <select value={type} onChange={(e) => setType(e.target.value)} className="h-10 rounded-xl border border-border bg-white px-3 text-sm" data-testid="select-filter-type"><option value="">Tous types</option>{["Financière", "Matérielle", "Prière", "Autre"].map((d) => <option key={d}>{d}</option>)}</select>
      <a href={`${API_BASE}/api/admin/export/contributions?token=${getAuthToken()}`} {...ext} className={btnDark} data-testid="link-export-contributions"><Download className="h-4 w-4" />Export Excel</a></>}>
      {isLoading ? <Skeleton className="h-40" /> : list.length === 0 ? <p className="py-8 text-center text-muted-foreground">Aucune contribution pour le moment.</p> : (
        <ul className="divide-y divide-border">
          {list.map((c) => (
            <li key={c.id} className="flex flex-wrap items-start gap-3 py-3" data-testid={`row-contribution-${c.id}`}>
              <span className="rounded-full bg-jaune/30 px-2.5 py-1 text-xs font-bold text-nuit">{c.type}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-nuit">{c.nom} {c.montant && <span className="text-orange">· {c.montant}</span>}</p>
                {c.details && <p className="text-sm text-muted-foreground wrap-anywhere">{c.details}</p>}
                <p className="text-xs text-muted-foreground mt-1">{relTime(c.createdAt)}</p>
              </div>
              <a href={waLink(c.whatsapp, `Bonjour ${c.nom}, merci pour votre contribution à ENVOL !`)} {...ext} className="inline-flex items-center gap-1.5 text-sm text-[#128C7E] font-semibold"><SiWhatsapp className="h-4 w-4" />{c.whatsapp}</a>
              <button className={iconBtn} aria-label="Supprimer" onClick={() => setDel(c)}><Trash2 className="h-4 w-4 text-destructive" /></button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDelete open={!!del} onOpenChange={(o) => !o && setDel(null)} what="cette contribution" onConfirm={() => { del && rm.mutate(del.id); setDel(null); }} />
    </Panel>
  );
}

// ---------- Shell ----------
type SectionId =
  | "dashboard"
  | "slider"
  | "presentation"
  | "annonces"
  | "annonces-ouvriers"
  | "activites"
  | "suggestions"
  | "ouvriers"
  | "contributions"
  | "apropos"
  | "parametres";
const SECTIONS: { id: SectionId; label: string; icon: any }[] = [
  { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { id: "slider", label: "Slider accueil", icon: Images },
  { id: "presentation", label: "Présentation", icon: FileText },
  { id: "annonces", label: "Annonces", icon: Megaphone },
  { id: "annonces-ouvriers", label: "Annonces ouvriers", icon: MessageSquareText },
  { id: "activites", label: "Activités", icon: CalendarRange },
  { id: "suggestions", label: "Suggestions", icon: MessageSquareText },
  { id: "ouvriers", label: "Ouvriers", icon: Users },
  { id: "contributions", label: "Contributions", icon: HandHeart },
  { id: "apropos", label: "À propos", icon: Info },
  { id: "parametres", label: "Paramètres", icon: Settings },
];

export default function AdminPage() {
  const [user, setUser] = useState<string | null>(getAuthToken() ? "admin" : null);
  const [sec, setSec] = useState<SectionId>("dashboard");
  const { data: stats } = useQuery<Stats>({ queryKey: ["/api/admin/stats"], enabled: !!user, staleTime: 0 });
  useEffect(() => { document.title = "Administration – ENVOL 2027"; return () => { document.title = "Conférence ENVOL 2027 – Jeunesse Au Seuil de la Vie | Église Gloire de Dieu Goma"; }; }, []);
  useEffect(() => {
    const h = (e: any) => { if (e?.reason?.status === 401) { setAuthToken(null); setUser(null); } };
    window.addEventListener("unhandledrejection", h); return () => window.removeEventListener("unhandledrejection", h);
  }, []);
  if (!user) return <Login onLogged={(u) => { queryClient.removeQueries({ queryKey: ["/api/admin"] }); setUser(u); }} />;
  const logout = async () => { try { await apiRequest("POST", "/api/auth/logout"); } catch {} setAuthToken(null); queryClient.clear(); setUser(null); };
  const current = SECTIONS.find((s) => s.id === sec)!;
  const badge = (id: SectionId) => (id === "suggestions" && stats?.suggestionsPending ? stats.suggestionsPending : 0);
  return (
    <div className="min-h-screen bg-[#F6F2EC] lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="hidden lg:flex flex-col bg-nuit text-white sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-white/10"><EagleMark className="h-8 w-8" /><div className="leading-tight"><p className="font-bold text-sm">ENVOL Admin</p><p className="text-[11px] text-jaune">Jeunesse Au Seuil de la Vie</p></div></div>
        <nav className="flex-1 overflow-y-auto p-3 grid gap-0.5 content-start">
          {SECTIONS.map((s) => (
            <button key={s.id} onClick={() => setSec(s.id)} data-testid={`nav-admin-${s.id}`}
              className={`flex items-center gap-3 rounded-xl px-3 h-10 text-sm font-medium transition ${sec === s.id ? "bg-white/10 text-jaune" : "text-white/75 hover:bg-white/5 hover:text-white"}`}>
              <s.icon className="h-4 w-4" />{s.label}
              {badge(s.id) > 0 && <span className="ml-auto rounded-full bg-orange px-1.5 text-xs font-bold text-white">{badge(s.id)}</span>}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-white/10 grid gap-1">
          <Link href="/" className="flex items-center gap-3 rounded-xl px-3 h-10 text-sm text-white/75 hover:bg-white/5"><ExternalLink className="h-4 w-4" />Voir le site</Link>
          <button onClick={logout} className="flex items-center gap-3 rounded-xl px-3 h-10 text-sm text-white/75 hover:bg-white/5" data-testid="button-logout"><LogOut className="h-4 w-4" />Déconnexion</button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 bg-[#F6F2EC]/90 backdrop-blur border-b border-border">
          <div className="flex items-center gap-3 px-4 sm:px-6 h-16">
            <EagleMark className="h-8 w-8 lg:hidden" />
            <h1 className="text-lg font-bold text-nuit truncate" data-testid="text-admin-section">{current.label}</h1>
            <span className="ml-auto text-sm text-muted-foreground hidden sm:inline">Connecté : <b className="text-nuit">{user}</b></span>
            <button onClick={logout} className={`${iconBtn} lg:hidden ml-auto sm:ml-0`} aria-label="Déconnexion"><LogOut className="h-4 w-4" /></button>
          </div>
          <div className="lg:hidden overflow-x-auto px-4 pb-3 flex gap-1.5">
            {SECTIONS.map((s) => (
              <button key={s.id} onClick={() => setSec(s.id)} className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 h-9 text-sm font-semibold ${sec === s.id ? "bg-nuit text-white" : "bg-white text-nuit border border-border"}`} data-testid={`nav-admin-m-${s.id}`}>
                <s.icon className="h-3.5 w-3.5" />{s.label}{badge(s.id) > 0 && <span className="rounded-full bg-orange px-1.5 text-xs text-white">{badge(s.id)}</span>}
              </button>
            ))}
          </div>
        </header>
        <main className="p-4 sm:p-6 max-w-6xl">
          {sec === "dashboard" && <Dashboard go={setSec} />}
          {sec === "slider" && <SliderAdmin />}
          {sec === "presentation" && <SettingsForm title="Section Présentation" desc="Textes des 4 cartes de la page d'accueil" fields={[{ k: "vision", label: "Vision", long: true }, { k: "mission", label: "Mission", long: true }, { k: "objectif", label: "Objectif", long: true }, { k: "valeurs", label: "Valeurs", long: true }]} />}
          {sec === "annonces" && <AnnouncementsAdmin />}
          {sec === "annonces-ouvriers" && <WorkerAnnouncementsAdmin />}
          {sec === "activites" && <ActivitiesAdmin />}
          {sec === "suggestions" && <SuggestionsAdmin />}
          {sec === "ouvriers" && <WorkersAdmin />}
          {sec === "contributions" && <ContributionsAdmin />}
          {sec === "apropos" && <SettingsForm title="Page À propos" desc="Histoires et équipe dirigeante" fields={[{ k: "histoireJeunesse", label: "Histoire de la Jeunesse Au Seuil de la Vie", long: true, hint: "Laissez une ligne vide entre deux paragraphes" }, { k: "histoireEglise", label: "Histoire de l'Église Gloire de Dieu", long: true }]}
            extra={(d, set) => <TeamEditor team={d.team ?? []} onChange={(team) => set({ team })} />} />}
          {sec === "parametres" && <div className="grid gap-5">
            <SettingsForm title="Paramètres généraux" fields={[
              { k: "devise", label: "Devise" }, { k: "annee", label: "Année de l'édition" },
              { k: "editionTitle", label: "Titre de l'édition" }, { k: "conferenceDates", label: "Dates de la conférence" },
              { k: "conferenceLieu", label: "Lieu de la conférence" }, { k: "suggestionGoal", label: "Objectif de suggestions", type: "number" },
              { k: "facebook", label: "Lien page Facebook" }, { k: "youtube", label: "Lien chaîne YouTube" },
              { k: "whatsapp", label: "Numéro WhatsApp" }, { k: "email", label: "E-mail" },
              { k: "adresse", label: "Adresse" }, { k: "mapsQuery", label: "Recherche Google Maps", hint: "Ex : Église Gloire de Dieu, Goma" },
              { k: "airtelMoney", label: "Numéro Airtel Money" }, { k: "mpesa", label: "Numéro M-Pesa" },
              { k: "paiementNom", label: "Nom du bénéficiaire (paiements)" },
            ]} />
            <PasswordChange />
          </div>}
        </main>
      </div>
    </div>
  );
}
