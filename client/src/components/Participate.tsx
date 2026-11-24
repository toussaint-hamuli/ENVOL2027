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

type Tab = "ouvrier" | "contribution";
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
