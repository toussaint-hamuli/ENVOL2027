import PublicationCommentsAdmin from "@/components/PublicationCommentsAdmin";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard, Images, FileText, Megaphone, CalendarRange, MessageSquareText, Users, HandHeart, Info, Settings, ScanLine,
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
import AdminAttendance from "@/components/AdminAttendance";
import { img, compressImage, dateBadge, longDate, relTime, waLink, ext } from "@/lib/site";
import { DEPARTEMENTS, ACT_CATS } from "@shared/constants";
import type { Announcement, Activity, Publication, Suggestion, Worker, Contribution, Slide, SiteSettings, TeamMember } from "@shared/schema";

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
type Stats = { workers: number; workersConfirmed: number; workersPending: number; contributions: number; announcements: number; activities: number; attendance: number; suggestionsPending: number; suggestionsApproved: number; byDepartement: { departement: string; c: number }[] };
function Dashboard({ go }: { go: (s: SectionId) => void }) {
  const { data } = useQuery<Stats>({ queryKey: ["/api/admin/stats"], staleTime: 0 });
  const cards = [
    { k: "workers", label: "Ouvriers inscrits", v: data?.workers, icon: Users, s: "ouvriers" as SectionId, tone: "bg-orange text-white" },
    { k: "contributions", label: "Contributions", v: data?.contributions, icon: HandHeart, s: "contributions" as SectionId, tone: "bg-jaune text-nuit" },
    { k: "workersConfirmed", label: "Ouvriers confirmés", v: data?.workersConfirmed, icon: Users, s: "ouvriers" as SectionId, tone: "bg-emerald-600 text-white" },
    { k: "workersPending", label: "Ouvriers en attente", v: data?.workersPending, icon: Users, s: "ouvriers" as SectionId, tone: "bg-amber-500 text-white" },
    { k: "attendance", label: "Présences enregistrées", v: data?.attendance, icon: ScanLine, s: "presences" as SectionId, tone: "bg-sky-600 text-white" },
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

// ---------- Departments ----------
type DepartmentRow = { id: number; name: string; description: string; active: boolean; workerCount: number };

function DepartmentsAdmin() {
  const { data, isLoading } = useQuery<DepartmentRow[]>({ queryKey: ["/api/admin/departments"] });
  const [edit, setEdit] = useState<any>(null);
  const [del, setDel] = useState<DepartmentRow | null>(null);
  const t = useErrToast();
  const inv = () => {
    ["/api/admin/departments", "/api/public/departments", "/api/admin/stats"].forEach((key) =>
      queryClient.invalidateQueries({ queryKey: [key] })
    );
  };
  const save = useMutation({
    mutationFn: (department: any) => {
      const { id, ...body } = department;
      return id
        ? apiRequest("PATCH", `/api/admin/departments/${id}`, body)
        : apiRequest("POST", "/api/admin/departments", body);
    },
    onSuccess: () => { inv(); setEdit(null); t.ok("Département enregistré"); },
    onError: t.err,
  });
  const toggle = useMutation({
    mutationFn: (department: DepartmentRow) =>
      apiRequest("PATCH", `/api/admin/departments/${department.id}/active`, { active: !department.active }),
    onSuccess: () => { inv(); t.ok("Statut du département modifié"); },
    onError: t.err,
  });
  const rm = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/departments/${id}`),
    onSuccess: () => { inv(); setDel(null); t.ok("Département supprimé"); },
    onError: t.err,
  });
  const list = data ?? [];

  return (
    <Panel
      title="Départements"
      desc="Gère les départements proposés lors de l’inscription des ouvriers."
      actions={<button className={btnPrimary} onClick={() => setEdit({ name: "", description: "" })}><Plus className="h-4 w-4" />Nouveau département</button>}
    >
      {isLoading ? <Skeleton className="h-40" /> : (
        <ul className="divide-y divide-border">
          {list.map((department) => (
            <li key={department.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-nuit">{department.name}</p>
                <p className="text-xs text-muted-foreground">{department.description || "Aucune description"} · {department.workerCount} ouvrier{department.workerCount > 1 ? "s" : ""}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${department.active ? "bg-[#E8F7EE] text-[#14532D]" : "bg-muted text-muted-foreground"}`}>
                {department.active ? "Actif" : "Inactif"}
              </span>
              <div className="flex gap-1.5">
                <button className={iconBtn} aria-label={department.active ? "Désactiver" : "Activer"} onClick={() => toggle.mutate(department)}>
                  {department.active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                <button className={iconBtn} aria-label="Modifier" onClick={() => setEdit({ ...department })}><Pencil className="h-4 w-4" /></button>
                <button className={iconBtn} aria-label="Supprimer" onClick={() => setDel(department)}><Trash2 className="h-4 w-4 text-destructive" /></button>
              </div>
            </li>
          ))}
          {list.length === 0 && <li className="py-8 text-center text-muted-foreground">Aucun département.</li>}
        </ul>
      )}

      <Dialog open={!!edit} onOpenChange={(open) => !open && setEdit(null)}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>{edit?.id ? "Modifier le département" : "Nouveau département"}</DialogTitle>
          </DialogHeader>
          {edit && (
            <div className="grid gap-4">
              <Field label="Nom *">
                <Input value={edit.name} onChange={(event) => setEdit({ ...edit, name: event.target.value })} className="h-11 rounded-xl" />
              </Field>
              <Field label="Description">
                <Textarea rows={3} value={edit.description || ""} onChange={(event) => setEdit({ ...edit, description: event.target.value })} className="rounded-xl" />
              </Field>
            </div>
          )}
          <DialogFooter className="gap-2">
            <button className={btnGhost} onClick={() => setEdit(null)}>Annuler</button>
            <button className={btnPrimary} disabled={save.isPending} onClick={() => save.mutate(edit)}>
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Enregistrer
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDelete
        open={!!del}
        onOpenChange={(open) => !open && setDel(null)}
        what={`le département « ${del?.name} »`}
        onConfirm={() => del && rm.mutate(del.id)}
      />
    </Panel>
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
            {f.type === "checkbox" ? (
              <label className="inline-flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={Boolean(draft[f.k])}
                  onChange={(e) => set({ [f.k]: e.target.checked })}
                  className="h-5 w-5 rounded border-border"
                  data-testid={`input-setting-${String(f.k)}`}
                />
                <span className="text-sm font-semibold text-nuit">Activée</span>
              </label>
            ) : f.long ? (
              <Textarea
                rows={5}
                value={draft[f.k] ?? ""}
                onChange={(e) => set({ [f.k]: e.target.value })}
                className="rounded-xl"
                data-testid={`input-setting-${String(f.k)}`}
              />
            ) : (
              <Input
                type={f.type || "text"}
                value={draft[f.k] ?? ""}
                onChange={(e) => set({ [f.k]: e.target.value })}
                className="h-11 rounded-xl"
                data-testid={`input-setting-${String(f.k)}`}
              />
            )}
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
const emptyAnn = {
  title: "",
  date: new Date().toISOString().slice(0, 10),
  lieu: "",
  tag: "Formation",
  description: "",
  image: "",
  published: true,
  activityId: null,
  endDate: "",
  featured: false,
  registrationOpen: false,
  isPaid: false,
  price: "",
  paymentInstructions: "",
};
function MediaPicker({
  value,
  mediaType,
  onChange,
  testId = "input-publication-media",
}: {
  value: string;
  mediaType: "image" | "video";
  onChange: (url: string, type: "image" | "video") => void;
  testId?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const t = useErrToast();

  async function pick(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/upload-media`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getAuthToken() || ""}`,
          "Content-Type": file.type || "application/octet-stream",
        },
        body: file,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Envoi du fichier impossible.");
      onChange(data.url, file.type.startsWith("video/") ? "video" : "image");
    } catch (e) {
      t.err(e as Error);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <div className="h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-muted border border-border">
          {value && mediaType === "video" ? (
            <video src={img(value)} controls preload="metadata" className="h-full w-full object-cover" />
          ) : value ? (
            <img src={img(value)} alt="" className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => ref.current?.click()}
            className={btnGhost}
            disabled={busy}
            data-testid={`button-${testId}`}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {value ? "Remplacer" : "Choisir une photo ou vidéo"}
          </button>
          <span className="text-xs text-muted-foreground">Photo ou vidéo depuis votre téléphone</span>
        </div>
      </div>
      <input
        ref={ref}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
        data-testid={testId}
      />
    </div>
  );
}

function PublicationsAdmin() {
  const t = useErrToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Publication | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [mediaUrl, setMediaUrl] = useState("");
  const [position, setPosition] = useState(0);
  const [published, setPublished] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const list = useQuery<Publication[]>({ queryKey: ["/api/admin/publications"] });
  const save = useMutation({
    mutationFn: async () => {
      const body = { title, content, mediaType, mediaUrl, position, published };
      if (editing) return (await apiRequest("PATCH", `/api/admin/publications/${editing.id}`, body)).json();
      return (await apiRequest("POST", "/api/admin/publications", body)).json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/publications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/public/publications"] });
      setOpen(false);
      setEditing(null);
      setTitle("");
      setContent("");
      setMediaType("image");
      setMediaUrl("");
      setPosition(0);
      setPublished(true);
      t.ok(editing ? "Publication modifiée." : "Publication créée.");
    },
    onError: t.err,
  });

  const remove = useMutation({
    mutationFn: async (id: number) => (await apiRequest("DELETE", `/api/admin/publications/${id}`)).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/publications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/public/publications"] });
      setDeleteId(null);
      t.ok("Publication supprimée.");
    },
    onError: t.err,
  });

  function startEdit(pub: Publication) {
    setEditing(pub);
    setTitle(pub.title);
    setContent(pub.content);
    setMediaType(pub.mediaType === "video" ? "video" : "image");
    setMediaUrl(pub.mediaUrl);
    setPosition(pub.position);
    setPublished(pub.published);
    setOpen(true);
  }

  function startCreate() {
    setEditing(null);
    setTitle("");
    setContent("");
    setMediaType("image");
    setMediaUrl("");
    setPosition(0);
    setPublished(true);
    setOpen(true);
  }

  return (
    <div className="space-y-5">
      <Panel
        title="Publications"
        desc="Photos et vidéos simples affichées sur l’accueil."
        actions={<button onClick={startCreate} className={btnPrimary} data-testid="button-new-publication"><Plus className="h-4 w-4" />Nouvelle publication</button>}
      >
        {list.isLoading ? <Skeleton className="h-40" /> : (list.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune publication pour le moment.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(list.data ?? []).map((pub) => (
              <article key={pub.id} className="overflow-hidden rounded-2xl border border-card-border bg-white shadow-soft">
                {pub.mediaType === "video" ? (
                  <video src={img(pub.mediaUrl)} controls preload="metadata" className="h-40 w-full bg-nuit object-cover" />
                ) : (
                  <img src={img(pub.mediaUrl)} alt="" className="h-40 w-full object-cover" />
                )}
                <div className="p-4">
                  <p className="font-bold text-nuit">{pub.title || "Publication"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{pub.published ? "Publiée" : "Brouillon"} · Position {pub.position}</p>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => startEdit(pub)} className={btnGhost}><Pencil className="h-4 w-4" />Modifier</button>
                    <button onClick={() => setDeleteId(pub.id)} className={`${btnGhost} text-destructive`}><Trash2 className="h-4 w-4" />Supprimer</button>
                  </div>
                    <PublicationCommentsAdmin id={pub.id} />

                </div>
              </article>
            ))}
          </div>
        )}
      </Panel>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier la publication" : "Nouvelle publication"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <Field label="Titre facultatif">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Préparation ENVOL 2027" data-testid="input-publication-title" />
            </Field>
            <Field label="Texte facultatif">
              <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} placeholder="Écris un message court…" data-testid="input-publication-content" />
            </Field>
            <Field label="Type de média">
              <select value={mediaType} onChange={(e) => setMediaType(e.target.value as "image" | "video")} className="h-11 rounded-xl border border-border bg-white px-3" data-testid="select-publication-type">
                <option value="image">Photo</option>
                <option value="video">Vidéo</option>
              </select>
            </Field>
            <Field label="Photo ou vidéo">
                <MediaPicker
                  value={mediaUrl}
                  mediaType={mediaType}
                  onChange={(url, type) => {
                    setMediaUrl(url);
                    setMediaType(type);
                  }}
                  testId="input-publication-media"
                />
              </Field>
            <Field label="Ordre d’affichage">
              <Input type="number" min={0} value={position} onChange={(e) => setPosition(Number(e.target.value || 0))} data-testid="input-publication-position" />
            </Field>
            <label className="flex items-center justify-between rounded-xl border border-border p-3">
              <span className="font-semibold text-nuit">Publiée</span>
              <Switch checked={published} onCheckedChange={setPublished} data-testid="switch-publication-published" />
            </label>
          </div>
          <DialogFooter>
            <button onClick={() => setOpen(false)} className={btnGhost}>Annuler</button>
            <button onClick={() => save.mutate()} disabled={save.isPending || !mediaUrl} className={btnPrimary} data-testid="button-save-publication">
              {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              {editing ? "Enregistrer" : "Publier"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDelete open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)} onConfirm={() => deleteId !== null && remove.mutate(deleteId)} what="cette publication" />
    </div>
  );
}

function AnnouncementsAdmin() {
  const { data, isLoading } = useQuery<Announcement[]>({ queryKey: ["/api/admin/announcements"] });
  const activities = useQuery<Activity[]>({ queryKey: ["/api/admin/activities"] });
  const counts = useQuery<{ announcements: Record<string, number>; activities: Record<string, number> }>({ queryKey: ["/api/admin/registration-counts"] });
  const [edit, setEdit] = useState<any>(null);
  const [del, setDel] = useState<Announcement | null>(null);
  const [q, setQ] = useState("");
  const t = useErrToast();
  const inv = () => { ["/api/admin/announcements", "/api/public/announcements", "/api/admin/registration-counts", "/api/admin/stats"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] })); };
  const save = useMutation({
    mutationFn: (a: any) => { const { id, ...body } = a; body.endDate = body.endDate || null; return id ? apiRequest("PATCH", `/api/admin/announcements/${id}`, body) : apiRequest("POST", "/api/admin/announcements", body); },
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
          {list.map((a) => { const b = dateBadge(a.date);
                const inscrits = counts.data?.announcements?.[String(a.id)] ?? 0; return (
            <li key={a.id} className="flex flex-wrap sm:flex-nowrap items-center gap-3 py-3" data-testid={`row-annonce-${a.id}`}>
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">{a.image && <img src={img(a.image)} alt="" className="h-full w-full object-cover" />}</div>
              <div className="min-w-0 flex-1 basis-[calc(100%-92px)] sm:basis-auto">
                <p className="font-semibold text-nuit sm:truncate">{a.title}</p>
                <p className="text-xs text-muted-foreground">{b.day} {b.month} {b.year} · {a.tag} · {a.lieu}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${a.published ? "bg-[#E8F7EE] text-[#14532D]" : "bg-muted text-muted-foreground"}`} data-testid={`status-annonce-${a.id}`}>{a.published ? "Publiée" : "Brouillon"}</span>
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800">{inscrits} inscrit{inscrits > 1 ? "s" : ""}</span>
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
              <Field label="Date de début *"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} className="h-11 rounded-xl" data-testid="input-ann-date" /></Field>
              <Field label="Date de fin (multi-jours)" hint="Laisse vide pour une activité d’un seul jour."><Input type="date" value={edit.endDate || ""} onChange={(e) => setEdit({ ...edit, endDate: e.target.value })} className="h-11 rounded-xl" data-testid="input-ann-end-date" /></Field>
              <Field label="Tag / catégorie" hint="Ex : Leadership, Formation, Louange"><Input value={edit.tag} onChange={(e) => setEdit({ ...edit, tag: e.target.value })} list="tags" className="h-11 rounded-xl" data-testid="input-ann-tag" />
                <datalist id="tags">{["Formation", "Culte de jeunes", "Banquet", "Prière", "Évangélisation", "Retraite", "Conférence", "Action sociale", "Louange", "Sortie / excursion", "Réunion", "Autre"].map((x) => <option key={x} value={x} />)}</datalist></Field>
              <label className="flex items-center gap-3"><Switch checked={!!edit.featured} onCheckedChange={(v) => setEdit({ ...edit, featured: v })} data-testid="switch-ann-featured" /><span className="text-sm font-semibold">Mettre en avant à l'accueil</span></label>
              <label className="flex items-center gap-3"><Switch checked={!!edit.registrationOpen} onCheckedChange={(v) => setEdit({ ...edit, registrationOpen: v })} data-testid="switch-ann-registration" /><span className="text-sm font-semibold">Inscription ouverte</span></label>
              <label className="flex items-center gap-3"><Switch checked={!!edit.isPaid} onCheckedChange={(v) => setEdit({ ...edit, isPaid: v })} data-testid="switch-ann-paid" /><span className="text-sm font-semibold">Activité payante</span></label>
              {edit.isPaid && <Field label="Prix"><Input value={edit.price || ""} onChange={(e) => setEdit({ ...edit, price: e.target.value })} placeholder="Ex : 5 000 FC" className="h-11 rounded-xl" data-testid="input-ann-price" /></Field>}
              {edit.isPaid && <Field label="Instructions de paiement" className="sm:col-span-2"><Textarea rows={2} value={edit.paymentInstructions || ""} onChange={(e) => setEdit({ ...edit, paymentInstructions: e.target.value })} placeholder="Airtel Money, M-Pesa, lieu de paiement…" className="rounded-xl" data-testid="input-ann-payment" /></Field>}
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

// ---------- Activities ----------
const emptyAct = {
  title: "",
  category: "speciale",
  description: "",
  date: "",
  lieu: "",
  image: "",
  fbPhotos: "",
  fbVideos: "",
  instagramUrl: "",
  tiktokUrl: "",
  gallery: "[]",
  published: true,
};

function ActivitiesAdmin() {
  const { data, isLoading } = useQuery<Activity[]>({ queryKey: ["/api/admin/activities"] });
    const counts = useQuery<{ announcements: Record<string, number>; activities: Record<string, number> }>({ queryKey: ["/api/admin/registration-counts"] });
  const [edit, setEdit] = useState<any>(null);
  const [del, setDel] = useState<Activity | null>(null);
  const [cat, setCat] = useState("");
  const t = useErrToast();
  const inv = () => { ["/api/admin/activities", "/api/public/activities", "/api/admin/registration-counts", "/api/admin/stats"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] })); };
  const save = useMutation({
    mutationFn: (a: any) => { const { id, ...body } = a; return id ? apiRequest("PATCH", `/api/admin/activities/${id}`, body) : apiRequest("POST", `/api/admin/activities`, body); },
    onSuccess: () => { inv(); setEdit(null); t.ok("Album d’activité enregistré"); }, onError: t.err,
  });
  const toggle = useMutation({ mutationFn: (a: Activity) => apiRequest("PATCH", `/api/admin/activities/${a.id}`, { published: !a.published }), onSuccess: inv, onError: t.err });
  const rm = useMutation({ mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/activities/${id}`), onSuccess: () => { inv(); t.ok("Activité supprimée"); }, onError: t.err });
  const list = (data ?? []).filter((a) => !cat || a.category === cat);
  const gallery: string[] = edit ? (() => { try { return JSON.parse(edit.gallery || "[]"); } catch { return []; } })() : [];
  const slots = Math.max(10, gallery.length + 3);

  const setGallery = (index: number, url: string) => {
    const next = [...gallery];
    next[index] = url;
    setEdit({ ...edit, gallery: JSON.stringify(next.filter(Boolean)) });
  };

  return (
    <Panel title="Activités" desc="Albums des activités passées : photos d’aperçu et liens vers les publications Facebook, Instagram, TikTok et YouTube." actions={<>
      <select value={cat} onChange={(e) => setCat(e.target.value)} className="h-10 rounded-xl border border-border bg-white px-3 text-sm" data-testid="select-admin-cat">
        <option value="">Toutes catégories</option>
        {Object.entries(ACT_CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <button className={btnPrimary} onClick={() => setEdit({ ...emptyAct })} data-testid="button-new-activite"><Plus className="h-4 w-4" />Nouvel album</button>
    </>}>
      {isLoading ? <Skeleton className="h-40" /> : (
        <ul className="divide-y divide-border">
          {list.map((a) => {
            const inscrits = counts.data?.activities?.[String(a.id)] ?? 0;
            let photos: string[] = [];
            try { photos = JSON.parse(a.gallery || "[]"); } catch {}
            return (
              <li key={a.id} className="flex flex-wrap sm:flex-nowrap items-center gap-3 py-3" data-testid={`row-activite-${a.id}`}>
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {a.image && <img src={img(a.image)} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1 basis-[calc(100%-92px)] sm:basis-auto">
                  <p className="font-semibold text-nuit sm:truncate">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {ACT_CATS[a.category as keyof typeof ACT_CATS]} · {a.date ? longDate(a.date) : "Date non renseignée"} · {photos.length} photo{photos.length > 1 ? "s" : ""}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${a.published ? "bg-[#E8F7EE] text-[#14532D]" : "bg-muted text-muted-foreground"}`}>{a.published ? "Publiée" : "Brouillon"}</span>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800">{inscrits} inscrit{inscrits > 1 ? "s" : ""}</span>
                <div className="flex gap-1.5">
                  <button className={iconBtn} aria-label={a.published ? "Dépublier" : "Publier"} onClick={() => toggle.mutate(a)}>{a.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                  <button className={iconBtn} aria-label="Modifier" onClick={() => setEdit({ ...a })} data-testid={`button-edit-activite-${a.id}`}><Pencil className="h-4 w-4" /></button>
                  <button className={iconBtn} aria-label="Supprimer" onClick={() => setDel(a)} data-testid={`button-delete-activite-${a.id}`}><Trash2 className="h-4 w-4 text-destructive" /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{edit?.id ? "Modifier l’album d’activité" : "Nouvel album d’activité"}</DialogTitle>
          </DialogHeader>
          {edit && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nom de l’activité *" className="sm:col-span-2">
                <Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} className="h-11 rounded-xl" data-testid="input-act-title" />
              </Field>
              <Field label="Catégorie *">
                <select value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })} className="h-11 w-full rounded-xl border border-input bg-white px-3" data-testid="select-act-category">
                  {Object.entries(ACT_CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
              <Field label="Date de l’activité">
                <Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} className="h-11 rounded-xl" data-testid="input-act-date" />
              </Field>
              <Field label="Lieu" className="sm:col-span-2">
                <Input value={edit.lieu} onChange={(e) => setEdit({ ...edit, lieu: e.target.value })} className="h-11 rounded-xl" />
              </Field>
              <Field label="Description de l’activité" className="sm:col-span-2">
                <Textarea rows={3} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} className="rounded-xl" data-testid="input-act-description" />
              </Field>
              <div className="sm:col-span-2">
                <ImagePicker label="Image de couverture" value={edit.image} onChange={(url) => setEdit({ ...edit, image: url })} testId="input-act-image" />
              </div>
              <div className="sm:col-span-2">
                <span className="text-sm font-semibold text-nuit">Photos d’aperçu</span>
                <p className="mt-1 text-sm text-muted-foreground">Ajoute au moins 10 photos de l’activité passée. Tu peux en ajouter davantage.</p>
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {Array.from({ length: slots }).map((_, k) => (
                    <GallerySlot key={k} url={gallery[k] || ""} onUrl={(url) => setGallery(k, url)} />
                  ))}
                </div>
              </div>
              <Field label="Lien de la publication Facebook">
                <Input value={edit.fbPhotos} onChange={(e) => setEdit({ ...edit, fbPhotos: e.target.value })} placeholder="https://facebook.com/…" className="h-11 rounded-xl" data-testid="input-act-fb" />
              </Field>
              <Field label="Lien de la publication Instagram">
                <Input value={edit.instagramUrl} onChange={(e) => setEdit({ ...edit, instagramUrl: e.target.value })} placeholder="https://instagram.com/…" className="h-11 rounded-xl" data-testid="input-act-instagram" />
              </Field>
              <Field label="Lien de la publication TikTok">
                <Input value={edit.tiktokUrl} onChange={(e) => setEdit({ ...edit, tiktokUrl: e.target.value })} placeholder="https://tiktok.com/…" className="h-11 rounded-xl" data-testid="input-act-tiktok" />
              </Field>
              <Field label="Lien de la publication YouTube">
                <Input value={edit.fbVideos} onChange={(e) => setEdit({ ...edit, fbVideos: e.target.value })} placeholder="https://youtube.com/…" className="h-11 rounded-xl" data-testid="input-act-video" />
              </Field>
              <label className="flex items-center gap-3 sm:col-span-2">
                <Switch checked={edit.published} onCheckedChange={(v) => setEdit({ ...edit, published: v })} />
                <span className="text-sm font-semibold">{edit.published ? "Album publié" : "Brouillon (non visible sur le site)"}</span>
              </label>
            </div>
          )}
          <DialogFooter className="gap-2">
            <button className={btnGhost} onClick={() => setEdit(null)}>Annuler</button>
            <button className={btnPrimary} disabled={save.isPending} onClick={() => save.mutate(edit)} data-testid="button-save-activite">
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Enregistrer
            </button>
          </DialogFooter>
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
  const [pwWorker, setPwWorker] = useState<Worker | null>(null);
  const [newPw, setNewPw] = useState("");
  const [chiefWorker, setChiefWorker] = useState<Worker | null>(null);
  const [chiefPosition, setChiefPosition] = useState("Chef principal");
  const t = useErrToast();
  const inv = () => { ["/api/admin/workers", "/api/admin/stats"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] })); };
  const setStatus = useMutation({ mutationFn: ({ id, statut }: { id: number; statut: string }) => apiRequest("PATCH", `/api/admin/workers/${id}`, { statut }), onSuccess: inv, onError: t.err });
  const rm = useMutation({ mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/workers/${id}`), onSuccess: inv, onError: t.err });
  const pwMut = useMutation({ mutationFn: ({ id, password }: { id: number; password: string }) => apiRequest("POST", `/api/admin/workers/${id}/password`, { password }), onSuccess: () => { setNewPw(""); setPwWorker(null); t.ok("Mot de passe enregistré"); }, onError: t.err });
  const chiefMut = useMutation({ mutationFn: ({ id, position }: { id: number; position: string }) => apiRequest("POST", `/api/admin/workers/${id}/chief`, { position }), onSuccess: () => { setChiefWorker(null); t.ok("Chef nommé"); }, onError: t.err });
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
                  <td className="px-2 text-right whitespace-nowrap"><div className="inline-flex items-center gap-1 whitespace-nowrap"><button className="h-8 shrink-0 whitespace-nowrap rounded-full border border-border px-3 text-xs font-semibold text-nuit" onClick={() => { setChiefWorker(w); setChiefPosition("Chef principal"); }}>Nommer chef</button><button className={iconBtn + " shrink-0"} aria-label="Supprimer" onClick={() => setDel(w)}><Trash2 className="h-4 w-4 text-destructive" /></button></div></td>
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
      <Dialog open={!!chiefWorker} onOpenChange={(o) => !o && setChiefWorker(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Nommer un chef — {chiefWorker?.nom}</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <select
              value={chiefPosition}
              onChange={(e) => setChiefPosition(e.target.value)}
              className="h-11 rounded-xl border border-card-border px-3"
            >
              <option>Chef principal</option>
              <option>Chef adjoint 1</option>
              <option>Chef adjoint 2</option>
            </select>
            <button
              className={btnDark}
              disabled={chiefMut.isPending}
              onClick={() => chiefWorker && chiefMut.mutate({ id: chiefWorker.id, position: chiefPosition })}
            >
              Enregistrer
            </button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!pwWorker} onOpenChange={(o) => !o && setPwWorker(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Mot de passe — {pwWorker?.nom}</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <Input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="Au moins 8 caractères" />
            <button className={btnDark} disabled={newPw.length < 8 || pwMut.isPending} onClick={() => pwWorker && pwMut.mutate({ id: pwWorker.id, password: newPw })}>
              Enregistrer le mot de passe
            </button>
          </div>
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
type SectionId = "dashboard" | "slider" | "presentation" | "annonces" | "activites" | "presences" | "suggestions" | "ouvriers" | "departements" | "contributions" | "apropos" | "parametres" | "publications";
const SECTIONS: { id: SectionId; label: string; icon: any }[] = [
  { id: "presences", label: "Présences", icon: ScanLine },
  { id: "departements", label: "Départements", icon: Users },
  { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { id: "slider", label: "Slider accueil", icon: Images },
  { id: "presentation", label: "Présentation", icon: FileText },
  { id: "publications",
    label: "Publications",
    icon: Images,
  },
  {
    id: "annonces", label: "Annonces", icon: Megaphone },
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
          {sec === "presentation" && (
            <div className="grid gap-5">
              <SettingsForm
                title="Présentation de l'accueil"
                desc="Cette section apparaît avant les publications lorsque elle est activée."
                fields={[
                  { k: "homePresentationEnabled", label: "Afficher la section", type: "checkbox" },
                  { k: "homePresentationTitle", label: "Titre" },
                  { k: "homePresentationContent", label: "Texte de présentation", long: true },
                  { k: "homePresentationImage", label: "Lien de l'image", hint: "Optionnel" },
                ]}
              />
              <SettingsForm title="Section Présentation" desc="Textes des 4 cartes de la page d'accueil" fields={[{ k: "vision", label: "Vision", long: true }, { k: "mission", label: "Mission", long: true }, { k: "objectif", label: "Objectif", long: true }, { k: "valeurs", label: "Valeurs", long: true }]} />
            </div>
          )}
          {sec === "publications" && <PublicationsAdmin />}
          {sec === "annonces" && <AnnouncementsAdmin />}
          {sec === "activites" && <ActivitiesAdmin />}
          {sec === "presences" && <AdminAttendance />}
          {sec === "suggestions" && <SuggestionsAdmin />}
          {sec === "ouvriers" && <WorkersAdmin />}
          {sec === "departements" && <DepartmentsAdmin />}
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
