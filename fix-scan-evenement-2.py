from pathlib import Path

p = Path('server/routes.ts')
s = p.read_text()

if '/api/worker/scan/events' not in s:
    events = '''  // Liste des événements disponibles pour le scan.
  app.get("/api/worker/scan/events", requireWorker, async (_req, res) => {
    const announcements = (await storage.listAnnouncements(true)).filter((a: any) => a.registrationOpen);
    const activities = await storage.listActivities(true);

    res.json({
      announcements: announcements.map((a: any) => ({ id: a.id, title: a.title, date: a.date, lieu: a.lieu })),
      activities: activities.map((a: any) => ({ id: a.id, title: a.title, date: a.date, lieu: a.lieu })),
    });
  });

'''
    s = s.replace("  // Aperçu du billet : aucune présence n'est enregistrée.", events + "  // Aperçu du billet : aucune présence n'est enregistrée.", 1)

start = s.index('app.get("/api/worker/scan/preview"')
end = s.index("  // Enregistrement uniquement après confirmation de l'ouvrier.", start)
preview = '''app.get("/api/worker/scan/preview", requireWorker, async (req, res) => {
    const value = String(req.query.value || "").trim();
    const eventType = String(req.query.eventType || "").trim();
    const eventId = Number(req.query.eventId);

    if (!value || value.length > 512) {
      return res.status(400).json({ message: "Code de billet ou QR invalide." });
    }

    if ((eventType !== "announcement" && eventType !== "activity") || !Number.isSafeInteger(eventId) || eventId <= 0) {
      return res.status(400).json({ message: "Choisis d’abord l’annonce ou l’activité pour laquelle tu scannes." });
    }

    const ticket = await storage.getScannerTicket(value);

    if (!ticket) {
      return res.status(404).json({ result: "unknown", message: "Billet introuvable." });
    }

    const ok = eventType === "announcement" ? Number(ticket.announcementId) === eventId : Number(ticket.activityId) === eventId;

    if (!ok) {
      return res.status(409).json({ result: "wrong_event", message: "Ce billet ne correspond pas à l’événement sélectionné.", ticket: { ...ticket, qrToken: undefined } });
    }

    const { qrToken, ...details } = ticket;

    return res.json({ result: ticket.status === "valid" ? "valid" : "cancelled", ticket: details });
  });

  '''
s = s[:start] + preview + s[end:]

confirm_start = s.index('app.post("/api/worker/scan/confirm"')
ticket_pos = s.index('const ticket = await storage.getScannerTicket(value);', confirm_start)
validation = '''const eventType = String(req.body?.eventType || "").trim();
      const eventId = Number(req.body?.eventId);

      if ((eventType !== "announcement" && eventType !== "activity") || !Number.isSafeInteger(eventId) || eventId <= 0) {
        return res.status(400).json({ result: "wrong_event", message: "Choisis d’abord l’annonce ou l’activité pour laquelle tu scannes." });
      }

      '''
s = s[:ticket_pos] + validation + s[ticket_pos:]

status_pos = s.index('if (ticket.status !== "valid") {', confirm_start)
belongs = '''const ok = eventType === "announcement" ? Number(ticket.announcementId) === eventId : Number(ticket.activityId) === eventId;

      if (!ok) {
        return res.status(409).json({ result: "wrong_event", message: "Ce billet ne correspond pas à l’événement sélectionné." });
      }

      '''
s = s[:status_pos] + belongs + s[status_pos:]

p.write_text(s)
print('SERVEUR SCAN CORRIGE')
