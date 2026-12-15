export type Ticket = {
  id: string;
  code: string;
  nom: string;
  postnom?: string;
  prenom?: string;
  quartier?: string;
  eglise?: string;
  telephone?: string;
};

const KEY = "envol_ticket";

export function saveTicketLocal(t: Ticket) {
  localStorage.setItem(KEY, JSON.stringify(t));
}

export function getTicketLocal(): Ticket | null {
  try {
    const s = localStorage.getItem(KEY);
    return s ? (JSON.parse(s) as Ticket) : null;
  } catch {
    return null;
  }
}

export function clearTicketLocal() {
  localStorage.removeItem(KEY);
}

export async function saveTicketServer(t: Ticket) {
  await fetch("/api/tickets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(t),
  });
}

export async function fetchMyTicket(): Promise<Ticket | null> {
  const r = await fetch("/api/tickets/me", { credentials: "include" });
  if (!r.ok) return null;
  return r.json();
}
