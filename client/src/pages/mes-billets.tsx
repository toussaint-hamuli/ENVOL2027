import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ticket, LogOut } from "lucide-react";
import { PageHero } from "@/components/Layout";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, API_BASE } from "@/lib/queryClient";
import { WA_REGEX } from "@shared/constants";

type MyTicket = {
  ticketCode: string;
  status: string;
  activity: {
    title: string;
    date: string;
    lieu: string;
    theme?: string;
  };
};

export default function MesBilletsPage() {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [token, setToken] = useState(localStorage.getItem("envol2027_ticket_token") || "");
  const [error, setError] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [code2, setCode2] = useState("");
  const [created, setCreated] = useState(false);

  const tickets = useQuery<MyTicket[]>({
    queryKey: ["/api/public/my-tickets", token],
    enabled: !!token,
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/public/my-tickets", undefined, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        localStorage.removeItem("envol2027_ticket_token");
        setToken("");
        throw new Error("Session expirée. Connectez-vous à nouveau.");
      }

      if (!res.ok) throw new Error("Impossible de charger vos billets.");
      return res.json();
    },
  });

  useEffect(() => {
    if (token) tickets.refetch();
  }, [token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!WA_REGEX.test(phone.trim())) {
      setError("Numéro WhatsApp invalide.");
      return;
    }

    if (code.length < 8) {
      setError("Le code de sécurité doit contenir au moins 8 caractères.");
      return;
    }

    if (mode === "register" && code !== code2) {
      setError("Les deux codes ne correspondent pas.");
      return;
    }

    setConnecting(true);

    try {
      const res = await apiRequest(
        "POST",
        mode === "register"
          ? "/api/public/my-tickets/register"
          : "/api/public/my-tickets/login",
        {
          telephone: phone.trim(),
          code,
          ...(mode === "register" ? { code2 } : {}),
        },
      );

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Connexion impossible.");
      }

      const data = await res.json();
      localStorage.setItem("envol2027_ticket_token", data.token);
      setToken(data.token);
      setCode("");
      setCode2("");
      setCreated(mode === "register");
    } catch (err: any) {
      setError(err.message || "Connexion impossible.");
    } finally {
      setConnecting(false);
    }
  };

  const logout = async () => {
    try {
      await apiRequest("POST", "/api/public/my-tickets/logout", undefined, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {}

    localStorage.removeItem("envol2027_ticket_token");
    setToken("");
    setPhone("");
    setCode("");
  };

  return (
    <>
      <PageHero
        eyebrow="Mes billets"
        title="Mon compte billets"
        subtitle="Connectez-vous une seule fois pour retrouver tous vos billets."
        image="images/hero3-sm.webp"
      />

      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-10 md:py-14">
        <div className="rounded-3xl bg-white p-5 sm:p-8 shadow-soft border border-card-border">
          {!token ? (
        <>
          <div className="mb-5 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
                setCode2("");
              }}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${mode === "login" ? "bg-or text-nuit" : "bg-card-bg text-nuit"}`}
            >
              Se connecter
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
                setCode2("");
              }}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${mode === "register" ? "bg-or text-nuit" : "bg-card-bg text-nuit"}`}
            >
              Créer un compte
            </button>
          </div>

          {mode === "register" && (
            <p className="mb-4 rounded-2xl bg-vert/10 px-4 py-3 text-sm text-vert">
              Créez votre compte avec uniquement votre numéro WhatsApp et un code de sécurité.
            </p>
          )}

          <form onSubmit={submit} className="grid gap-4">
            <label className="block">
              <span className="text-sm font-semibold text-nuit">Numéro WhatsApp</span>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                type="tel"
                inputMode="tel"
                placeholder="+243 9.. ... ..."
                className="mt-1.5 h-12 rounded-xl"
                data-testid="input-my-tickets-phone"
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-nuit">Code de sécurité</span>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                type="password"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                placeholder="Votre code de sécurité"
                className="mt-1.5 h-12 rounded-xl"
                data-testid="input-my-tickets-code"
              />
            </label>

            {mode === "register" && (
              <label className="block">
                <span className="text-sm font-semibold text-nuit">Confirmer le code</span>
                <Input
                  value={code2}
                  onChange={(e) => setCode2(e.target.value)}
                  type="password"
                  autoComplete="new-password"
                  placeholder="Confirmez votre code"
                  className="mt-1.5 h-12 rounded-xl"
                  required
                />
              </label>
            )}

            {error && (
              <p className="text-sm text-destructive" role="alert">{error}</p>
            )}

            <button
              type="submit"
              disabled={connecting}
              className="h-12 rounded-full bg-orange font-semibold text-white disabled:opacity-60"
              data-testid="button-login-tickets"
            >
              {connecting
                ? mode === "register" ? "Création..." : "Connexion..."
                : mode === "register" ? "Créer mon compte" : "Se connecter"}
            </button>
          </form>
        </>
      ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-nuit">Mes billets</h2>
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-2 rounded-full border border-nuit/15 px-4 h-10 text-sm font-semibold text-nuit"
                  data-testid="button-logout-tickets"
                >
                  <LogOut className="h-4 w-4" /> Se déconnecter
                </button>
              </div>

              <div className="mt-6">
                {tickets.isLoading ? (
                  <div className="grid gap-4">
                    <Skeleton className="h-36 rounded-2xl" />
                    <Skeleton className="h-36 rounded-2xl" />
                  </div>
                ) : (tickets.data ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Vous n’avez encore aucun billet.
                  </p>
                ) : (
                  <div className="grid gap-5">
                    {(tickets.data ?? []).map((t) => (
                      <article
                        key={t.ticketCode}
                        className="overflow-hidden rounded-2xl bg-white shadow-soft border border-card-border"
                        data-testid={`ticket-${t.ticketCode}`}
                      >
                        <div className="bg-nuit p-5 text-white">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-xs uppercase tracking-wider text-jaune">Billet</p>
                              <p className="text-lg font-bold">{t.activity.title}</p>
                            </div>
                            <Ticket className="h-6 w-6 text-jaune" />
                          </div>
                          <p className="mt-2 text-sm text-white/80">
                            {t.activity.date} · {t.activity.lieu}
                          </p>
                          {t.activity.theme && (
                            <p className="mt-1 text-sm text-jaune">{t.activity.theme}</p>
                          )}
                        </div>

                        <div className="p-5">
                          <p className="text-sm font-semibold text-nuit">Code du billet</p>
                          <p className="mt-1 font-mono text-lg font-bold text-nuit">{t.ticketCode}</p>
                          <p className="mt-2 text-sm text-muted-foreground">
                            Statut : {t.status === "valid" ? "Valide" : t.status}
                          </p>
                          <img
                            src={`${API_BASE}/api/public/tickets/${t.ticketCode}/png`}
                            alt={`QR code du billet ${t.ticketCode}`}
                            className="mx-auto mt-4 h-40 w-40"
                          />
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
