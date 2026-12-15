import { useEffect, useRef, useState } from "react";
import html2canvas from "html2canvas";
import { useForm } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2, HandHeart, Users, Loader2, Smartphone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest, API_BASE } from "@/lib/queryClient";
import { useSite } from "@/lib/site";
import { DEPARTEMENTS, CONTRIB_TYPES, WA_REGEX } from "@shared/constants";

type Tab = "billet" | "ouvrier" | "contribution";
type TicketTab = "billet" | Tab;

// Lightweight client-side validation (the server re-validates everything with Zod)
type Rule = (v: string, all: Record<string, string>) => string | null;
function makeResolver(rules: Record<string, Rule[]>) {
  return async (values: Record<string, string>) => {
    const errors: Record<string, { type: string; message: string }> = {};
    for (const [k, rs] of Object.entries(rules)) {
      for (const r of rs) { const m = r((values[k] ?? "").trim(), values); if (m) { errors[k] = { type: "validate", message: m }; break; } }
    }
    return Object.keys(errors).length ? { values: {}, errors } : { values, errors: {} };
  };
}
const minLen = (n: number, m: string): Rule => (v) => (v.length < n ? m : null);
const wa: Rule = (v) => (WA_REGEX.test(v) ? null : "Numéro WhatsApp invalide (ex : +243 970 000 000)");
const oneOf = (list: readonly string[], m: string): Rule => (v) => (list.includes(v) ? null : m);
const workerResolver = makeResolver({
  nom: [minLen(3, "Nom complet requis")],
  whatsapp: [wa],
  age: [(v) => (/^\d{0,3}$/.test(v) ? null : "Âge invalide")],
  departement: [oneOf(DEPARTEMENTS, "Choisissez un département")],
  code: [minLen(8, "Le code privé doit contenir au moins 8 caractères")],
  code2: [(v, all) => (v === all.code ? null : "Les deux codes privés ne correspondent pas")],
});
const contribResolver = makeResolver({
  nom: [minLen(2, "Nom requis")],
  whatsapp: [wa],
  type: [oneOf(CONTRIB_TYPES, "Choisissez un type")],
});

const req = <span className="text-orange" aria-hidden> *</span>;
const inputCls = "h-12 rounded-xl bg-white text-base";

function Success({ title, text, onReset }: { title: string; text: string; onReset: () => void }) {
  return (
    <div className="py-8 text-center" data-testid="status-success">
      <CheckCircle2 className="mx-auto h-14 w-14 text-orange" />
      <h3 className="mt-4 text-xl font-bold text-nuit">{title}</h3>
      <p className="mt-2 text-muted-foreground max-w-sm mx-auto">{text}</p>
      <button onClick={onReset} className="mt-6 rounded-full border border-nuit/15 px-5 h-11 font-semibold text-nuit hover:bg-nuit/5" data-testid="button-new-form">Envoyer un autre formulaire</button>
    </div>
  );
}

function SubmitBtn({ pending, label }: { pending: boolean; label: string }) {
  return (
    <button type="submit" disabled={pending} data-testid="button-submit"
      className="w-full h-12 rounded-full bg-orange text-white font-semibold text-base inline-flex items-center justify-center gap-2 hover:brightness-110 disabled:opacity-70">
      {pending && <Loader2 className="h-4 w-4 animate-spin" />} {label}
    </button>
  );
}

function WorkerForm() {
  const [done, setDone] = useState(false);
  const form = useForm<any>({
    resolver: workerResolver as any,
    defaultValues: { nom: "", whatsapp: "", age: "", eglise: "", departement: "", code: "", code2: "", disponibilite: "", motivation: "" },
  });
  const m = useMutation({
    mutationFn: (v: any) => apiRequest("POST", "/api/public/workers", v),
    onSuccess: () => { setDone(true); form.reset(); },
  });
  if (done) return <Success title="Merci, ouvrier ENVOL !" text="Votre inscription est bien enregistrée. L'équipe vous contactera sur WhatsApp pour la suite." onReset={() => setDone(false)} />;
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((v) => m.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
        <FormField control={form.control} name="nom" render={({ field }) => (
          <FormItem className="sm:col-span-2"><FormLabel>Nom complet{req}</FormLabel><FormControl><Input {...field} autoComplete="name" className={inputCls} data-testid="input-nom" /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="whatsapp" render={({ field }) => (
          <FormItem><FormLabel>WhatsApp{req}</FormLabel><FormControl><Input {...field} type="tel" inputMode="tel" placeholder="+243 9.. ... ..." className={inputCls} data-testid="input-whatsapp" /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="age" render={({ field }) => (
          <FormItem><FormLabel>Âge</FormLabel><FormControl><Input {...field} inputMode="numeric" maxLength={3} className={inputCls} data-testid="input-age" /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="eglise" render={({ field }) => (
          <FormItem><FormLabel>Église d'origine</FormLabel><FormControl><Input {...field} className={inputCls} data-testid="input-eglise" /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="departement" render={({ field }) => (
          <FormItem><FormLabel>Département souhaité{req}</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl><SelectTrigger className={inputCls} data-testid="select-departement"><SelectValue placeholder="Choisir…" /></SelectTrigger></FormControl>
              <SelectContent>{DEPARTEMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
            </Select><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="code" render={({ field }) => (
          <FormItem><FormLabel>Code privé{req}</FormLabel><FormControl><Input {...field} type="password" placeholder="8 caractères minimum" className={inputCls} data-testid="input-code" /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="code2" render={({ field }) => (
          <FormItem><FormLabel>Confirmer le code privé{req}</FormLabel><FormControl><Input {...field} type="password" placeholder="Répéter le code privé" className={inputCls} data-testid="input-code2" /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="disponibilite" render={({ field }) => (
          <FormItem className="sm:col-span-2"><FormLabel>Disponibilité</FormLabel><FormControl><Input {...field} placeholder="Ex : tous les jours de la conférence, soirées uniquement…" className={inputCls} data-testid="input-disponibilite" /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="motivation" render={({ field }) => (
          <FormItem className="sm:col-span-2"><FormLabel>Motivation courte</FormLabel><FormControl><Textarea {...field} rows={3} maxLength={500} className="rounded-xl bg-white text-base" data-testid="input-motivation" /></FormControl><FormMessage /></FormItem>)} />
        {m.isError && <p className="sm:col-span-2 text-sm text-destructive" role="alert">{(m.error as Error).message}</p>}
        <div className="sm:col-span-2"><SubmitBtn pending={m.isPending} label="Je m'engage comme ouvrier" /></div>
        <div className="sm:col-span-2 text-center">
          <a href="#/ouvrier" className="inline-block font-semibold text-orange underline">
            Déjà ouvrier ? Se connecter
          </a>
        </div>
      </form>
    </Form>
  );
}

function ContributionForm() {
  const [done, setDone] = useState(false);
  const { data } = useSite();
  const s = data?.settings;
  const form = useForm<any>({
    resolver: contribResolver as any,
    defaultValues: { nom: "", whatsapp: "", type: "", details: "", montant: "" },
  });
  const type = form.watch("type");
  const m = useMutation({
    mutationFn: (v: any) => apiRequest("POST", "/api/public/contributions", v),
    onSuccess: () => { setDone(true); form.reset(); },
  });
  if (done) return <Success title="Que Dieu vous bénisse !" text="Votre contribution est bien notée. Merci de porter ENVOL avec nous." onReset={() => setDone(false)} />;
  return (
    <div className="grid gap-5">
      <div className="rounded-2xl bg-nuit text-white p-4 sm:p-5">
        <p className="text-sm text-white/80">La conférence est gratuite. Pour une contribution financière, envoyez directement à l'église :</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl bg-white/10 p-3"><p className="text-xs uppercase tracking-wider text-jaune font-semibold flex items-center gap-1.5"><Smartphone className="h-3.5 w-3.5" />Airtel Money</p><p className="mt-1 font-bold text-lg" data-testid="text-airtel">{s?.airtelMoney}</p></div>
          <div className="rounded-xl bg-white/10 p-3"><p className="text-xs uppercase tracking-wider text-jaune font-semibold flex items-center gap-1.5"><Smartphone className="h-3.5 w-3.5" />M-Pesa</p><p className="mt-1 font-bold text-lg" data-testid="text-mpesa">{s?.mpesa}</p></div>
        </div>
        <p className="mt-3 text-xs text-white/70">Bénéficiaire : {s?.paiementNom}. Aucun paiement n'est effectué sur ce site : ce formulaire sert seulement à nous informer.</p>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit((v) => m.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
          <FormField control={form.control} name="nom" render={({ field }) => (
            <FormItem><FormLabel>Nom{req}</FormLabel><FormControl><Input {...field} autoComplete="name" className={inputCls} data-testid="input-contrib-nom" /></FormControl><FormMessage /></FormItem>)} />
          <FormField control={form.control} name="whatsapp" render={({ field }) => (
            <FormItem><FormLabel>WhatsApp{req}</FormLabel><FormControl><Input {...field} type="tel" inputMode="tel" placeholder="+243 9.. ... ..." className={inputCls} data-testid="input-contrib-whatsapp" /></FormControl><FormMessage /></FormItem>)} />
          <FormField control={form.control} name="type" render={({ field }) => (
            <FormItem><FormLabel>Type de contribution{req}</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl><SelectTrigger className={inputCls} data-testid="select-type"><SelectValue placeholder="Choisir…" /></SelectTrigger></FormControl>
                <SelectContent>{CONTRIB_TYPES.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
              </Select><FormMessage /></FormItem>)} />
          <FormField control={form.control} name="montant" render={({ field }) => (
            <FormItem><FormLabel>Montant {type === "Financière" ? "(pour information)" : "(si financière)"}</FormLabel><FormControl><Input {...field} disabled={type && type !== "Financière"} placeholder="Ex : 20 $ ou 50 000 FC" className={inputCls} data-testid="input-montant" /></FormControl><FormMessage /></FormItem>)} />
          <FormField control={form.control} name="details" render={({ field }) => (
            <FormItem className="sm:col-span-2"><FormLabel>Détails</FormLabel><FormControl><Textarea {...field} rows={3} placeholder="Ex : 2 cartons d'eau, prêt de chaises, je prie chaque matin pour la conférence…" className="rounded-xl bg-white text-base" data-testid="input-details" /></FormControl><FormMessage /></FormItem>)} />
          {m.isError && <p className="sm:col-span-2 text-sm text-destructive" role="alert">{(m.error as Error).message}</p>}
          <div className="sm:col-span-2"><SubmitBtn pending={m.isPending} label="Enregistrer ma contribution" /></div>
        </form>
      </Form>
    </div>
  );
}

const ticketResolver = makeResolver({
  nom: [minLen(2, "Nom requis")],
  postnom: [minLen(2, "Post-nom requis")],
  prenom: [minLen(2, "Prénom requis")],
  quartier: [minLen(2, "Quartier requis")],
  telephone: [wa],
});

function TicketForm() {
  const [ticketCode, setTicketCode] = useState<string>(() => localStorage.getItem("envol2027_ticket") || "");
  const [billetLocal, setBilletLocal] = useState<any>(() => { try { const s = localStorage.getItem("envol2027_ticket_data"); return s ? JSON.parse(s) : null; } catch { return null; } });
  const ticketRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("envol2027_ticket");
    const savedData = localStorage.getItem("envol2027_ticket_data");

    if (saved) setTicketCode(saved);

    if (savedData) {
      try {
        setBilletLocal(JSON.parse(savedData));
      } catch {}
    }
  }, []);

  const form = useForm<any>({
    resolver: ticketResolver as any,
    defaultValues: {
      nom: "", postnom: "", prenom: "",
      quartier: "", eglise: "", telephone: "",
    },
  });

  const activities = useQuery({
    queryKey: ["/api/public/activities"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/public/activities");
      return res.json();
    },
  });

  const activity = Array.isArray(activities.data)
    ? activities.data.find((a: any) => a.upcoming)
    : null;

  const announcements = useQuery({
    queryKey: ["/api/public/announcements"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/public/announcements");
      return res.json();
    },
  });

  const featuredAnnouncement = Array.isArray(announcements.data)
    ? announcements.data.find((a: any) => a.featured && a.registrationOpen) ||
      announcements.data.find((a: any) => a.registrationOpen)
    : null;

  const ticket = useQuery({
    queryKey: ["/api/public/tickets", ticketCode],
    enabled: !!ticketCode,
    queryFn: async () => {
      const res = await apiRequest(
        "GET",
        `/api/public/tickets/${ticketCode}`
      );
      return res.json();
    },
  });

  const m = useMutation({
    mutationFn: (v: any) =>
      apiRequest("POST", "/api/public/participants",
        activity
          ? { ...v, activityId: activity.id }
          : featuredAnnouncement
          ? { ...v, announcementId: featuredAnnouncement.id }
          : { ...v }
      ),
    onSuccess: async (res) => {
      const data = await res.json();
      setTicketCode(data.ticketCode);
      setBilletLocal(data);
      localStorage.setItem("envol2027_ticket", data.ticketCode);
      localStorage.setItem(
        "envol2027_ticket_data",
        JSON.stringify(data)
      );
    },
  });

    const downloadTicket = async () => {
    if (!ticketRef.current) return;

    const canvas = await html2canvas(ticketRef.current, {
      backgroundColor: "#0A1931",
      scale: 2,
    });

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const filename = `ENVOL2027-${ticketCode}.png`;
      const file = new File([blob], filename, { type: "image/png" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "Mon billet ENVOL 2027" });
          return;
        } catch {}
      }

      const url = URL.createObjectURL(blob);

      if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
        window.open(url, "_blank");
        return;
      }

      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  };

  if (ticketCode) {
    const t = ticket.data || billetLocal;
    const fullName = t ? `${t.nom} ${t.postnom} ${t.prenom}` : "";

    return (
      <div className="py-6">
        <div
          ref={ticketRef}
          className="mx-auto w-full max-w-sm rounded-3xl bg-nuit p-5 text-white shadow-soft-lg"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-lg font-extrabold tracking-wide">ENVOL2027</p>
              <p className="text-xs text-jaune">Prendre son envol · Ésaïe 40:31</p>
            </div>
            <div className="rounded-xl bg-white/10 px-3 py-2 text-center">
              <p className="text-[10px] uppercase text-white/70">Billet</p>
              <p className="text-sm font-bold">{ticketCode}</p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-white p-4 text-nuit">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Participant</p>
            <p className="text-lg font-bold">{fullName || "—"}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t?.activityTitle}</p>
            <p className="text-sm text-muted-foreground">{t?.activityDate} · {t?.activityLieu}</p>
            <img
              src={`${API_BASE}/api/public/tickets/${ticketCode}/png`}
              alt="QR code du billet"
              className="mx-auto mt-3 h-40 w-40"
            />
          </div>

          <p className="mt-4 text-center text-xs text-white/60">
            Jeunesse au Seuil de la Vie · Église Gloire de Dieu · Goma
          </p>
        </div>

        <div className="mt-5 grid gap-2">
          <button
            onClick={downloadTicket}
            className="h-12 w-full rounded-full bg-orange font-semibold text-white"
          >
            Télécharger mon billet
          </button>

          <a
            href={`https://wa.me/?text=${encodeURIComponent("Voici mon billet pour la conférence ENVOL 2027 !")}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-12 w-full items-center justify-center rounded-full border border-nuit/15 font-semibold text-nuit"
          >
            Partager sur WhatsApp
          </a>

          <button
            onClick={() => {
              localStorage.removeItem("envol2027_ticket");
              localStorage.removeItem("envol2027_ticket_data");
              setBilletLocal(null);
              setTicketCode("");
              form.reset();
            }}
            className="h-11 w-full rounded-full border border-nuit/15 font-semibold text-nuit"
          >
            Nouveau billet
          </button>
        </div>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((v) => m.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
        <FormField control={form.control} name="nom" render={({ field }) => (
          <FormItem><FormLabel>Nom{req}</FormLabel>
            <FormControl><Input {...field} className={inputCls} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="postnom" render={({ field }) => (
          <FormItem><FormLabel>Post-nom{req}</FormLabel>
            <FormControl><Input {...field} className={inputCls} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="prenom" render={({ field }) => (
          <FormItem><FormLabel>Prénom{req}</FormLabel>
            <FormControl><Input {...field} className={inputCls} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="quartier" render={({ field }) => (
          <FormItem><FormLabel>Quartier{req}</FormLabel>
            <FormControl><Input {...field} className={inputCls} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="eglise" render={({ field }) => (
          <FormItem className="sm:col-span-2"><FormLabel>Église de provenance</FormLabel>
            <FormControl><Input {...field} className={inputCls} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="telephone" render={({ field }) => (
          <FormItem className="sm:col-span-2"><FormLabel>Téléphone{req}</FormLabel>
            <FormControl><Input {...field} type="tel" inputMode="tel" className={inputCls} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />

        {m.isError && (
          <p className="sm:col-span-2 text-sm text-destructive" role="alert">
            {(m.error as Error).message}
          </p>
        )}

        <div className="sm:col-span-2">
          <SubmitBtn pending={m.isPending} label="Obtenir mon billet" />
        </div>
      </form>
    </Form>
  );
}

export function ParticipateForms({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const [showTicket, setShowTicket] = useState((tab as string) === "billet");

  const tabs: { id: TicketTab; label: string; icon: any }[] = [
    { id: "billet", label: "Obtenir mon billet", icon: CheckCircle2 },
    { id: "ouvrier", label: "Participer comme ouvrier", icon: Users },
    { id: "contribution", label: "Donner sa contribution", icon: HandHeart },
  ];

  const isActive = (id: TicketTab) =>
    id === "billet" ? showTicket : !showTicket && tab === id;

  return (
    <div>
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={isActive(t.id)}
            onClick={() => {
              if (t.id === "billet") {
                setShowTicket(true);
              } else {
                setShowTicket(false);
                onTab(t.id);
              }
            }}
            data-testid={`tab-${t.id}`}
            className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-sm font-semibold transition ${
              isActive(t.id) ? "bg-white text-nuit shadow-soft" : "text-muted-foreground hover:text-nuit"
            }`}
          >
            <t.icon className="h-4 w-4 shrink-0" />
            <span className="leading-tight text-left">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-5">
        {showTicket ? (
          <TicketForm />
        ) : tab === "ouvrier" ? (
          <WorkerForm />
        ) : (
          <ContributionForm />
        )}
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        <span className="text-orange">*</span> champ obligatoire
      </p>
    </div>
  );
}

export function ParticipateDialog({ open, tab, onOpenChange, onTab }: { open: boolean; tab: Tab; onOpenChange: (o: boolean) => void; onTab: (t: Tab) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl bg-oeuf p-5 sm:p-7" data-testid="dialog-participer">
        <DialogHeader className="text-left">
          <DialogTitle className="text-2xl font-bold text-nuit">Participer à ENVOL</DialogTitle>
          <DialogDescription>Conférence gratuite : on s'engage en servant ou en contribuant librement.</DialogDescription>
        </DialogHeader>
        <ParticipateForms tab={tab} onTab={onTab} />
      </DialogContent>
    </Dialog>
  );
}
