import type { Express, Request, Response, NextFunction } from "express";
import express from "express";
import { v2 as cloudinary } from "cloudinary";
import { Readable } from "node:stream";
import type { Server } from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import QRCode from "qrcode";
import { z } from "zod";
import { storage, updateWorkerPhoto } from "./storage";
import { seedIfEmpty } from "./seed";
import {
  insertPublicationSchema,
  insertAnnouncementSchema, insertActivitySchema, insertSuggestionSchema,
  insertWorkerSchema, insertContributionSchema, insertParticipantSchema,
} from "@shared/schema";

// ---------- Security helpers ----------
const SECRET = process.env.APP_SECRET || crypto.randomBytes(32).toString("hex");

export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pw, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}
function verifyPassword(pw: string, stored: string) {
  const [, salt, hash] = stored.split("$");
  const test = crypto.scryptSync(pw, salt, 64);
  return crypto.timingSafeEqual(test, Buffer.from(hash, "hex"));
}

// Session tokens kept in memory, sent via Authorization header (no cookies => not exposed to CSRF).
const sessions = new Map<string, { adminId: number; username: string; exp: number }>();
const SESSION_TTL = 1000 * 60 * 60 * 24 * 30;

const ticketSessions = new Map<string, { telephone: string; exp: number }>();
const TICKET_SESSION_TTL = 1000 * 60 * 60 * 24 * 7;

function getTicketSession(req: Request) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const session = token ? ticketSessions.get(token) : undefined;

  if (!session || session.exp < Date.now()) {
    if (token) ticketSessions.delete(token);
    return null;
  }

  return { token, telephone: session.telephone };
}



function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : (typeof req.query.token === "string" ? req.query.token : "");
  const s = token && sessions.get(token);
  if (!s || s.exp < Date.now()) {
    if (token) sessions.delete(token);
    return res.status(401).json({ message: "Session expirée, reconnectez-vous." });
  }
  (req as any).admin = s;
  next();
}

// Login brute-force throttle (in memory only)
const loginAttempts = new Map<string, { n: number; until: number }>();

// Simple math captcha, signed with HMAC (stateless)
function makeCaptcha() {
  const a = 2 + Math.floor(Math.random() * 8);
  const b = 1 + Math.floor(Math.random() * 9);
  const exp = Date.now() + 10 * 60 * 1000;
  const sig = crypto.createHmac("sha256", SECRET).update(`${a + b}.${exp}`).digest("hex");
  return { question: `Combien font ${a} + ${b} ?`, token: `${exp}.${sig}` };
}
const usedCaptchas = new Set<string>();
function checkCaptcha(token: string, answer: string) {
  const [expStr, sig] = token.split(".");
  const exp = Number(expStr);
  if (!exp || exp < Date.now() || usedCaptchas.has(token)) return false;
  const expected = crypto.createHmac("sha256", SECRET).update(`${answer.trim()}.${exp}`).digest("hex");
  const ok = sig?.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  if (ok) { usedCaptchas.add(token); setTimeout(() => usedCaptchas.delete(token), 11 * 60 * 1000); }
  return ok;
}

// Anti-spam: 1 suggestion / 5 min per browser.
// The browser sends a random per-device id (x-client-id). We only keep a salted SHA-256
// of it in RAM for 5 minutes. No IP address is ever read or stored for suggestions.
const SUGG_WINDOW = 5 * 60 * 1000;
const suggLimiter = new Map<string, number>();
function clientKey(req: Request) {
  const id = String(req.headers["x-client-id"] || "") + "|" + String(req.headers["user-agent"] || "");
  return crypto.createHmac("sha256", SECRET).update(id).digest("hex");
}

const zErr = (e: z.ZodError) => ({ message: e.issues[0]?.message || "Données invalides", issues: e.issues });

// ---------- Uploads ----------
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  if (process.env.SKIP_SEED !== "1") {
    await seedIfEmpty(hashPassword);
  }

  app.use("/api/uploads", express.static(UPLOAD_DIR, { maxAge: "30d", immutable: true }));

  // ---------- Public ----------
  app.get("/api/health", async (req, res) => res.json({ ok: true }));

app.get("/api/public/site", async (req, res) => {
    res.json({ settings: await storage.getSettings(), slides: await storage.listSlides() });
  });
  app.get("/api/public/announcements", async (req, res) => res.json(await storage.listAnnouncements(false)));
  app.get("/api/public/departments", async (req, res) => res.json(await storage.listActiveDepartments()));

  app.get("/api/admin/departments", requireAdmin, async (req, res) => res.json(await storage.listDepartments()));
  app.post("/api/admin/departments", requireAdmin, async (req, res) => {
    const name = String(req.body?.name || "").trim();
    const description = String(req.body?.description || "").trim();
    if (!name) return res.status(400).json({ message: "Le nom du département est requis." });
    res.status(201).json(await storage.createDepartment(name, description));
  });
  app.patch("/api/admin/departments/:id", requireAdmin, async (req, res) => {
    const name = String(req.body?.name || "").trim();
    const description = String(req.body?.description || "").trim();
    if (!name) return res.status(400).json({ message: "Le nom du département est requis." });
    await storage.updateDepartment(Number(req.params.id), name, description);
    res.json({ ok: true });
  });
  app.patch("/api/admin/departments/:id/active", requireAdmin, async (req, res) => {
    await storage.setDepartmentActive(Number(req.params.id), Boolean(req.body?.active));
    res.json({ ok: true });
  });
  app.delete("/api/admin/departments/:id", requireAdmin, async (req, res) => {
    await storage.deleteDepartment(Number(req.params.id));
    res.json({ ok: true });
  });


  app.get("/api/public/activities", async (req, res) => res.json(await storage.listActivities(false)));
  app.get("/api/public/publications", async (req, res) => res.json(await storage.listPublications(false)));


  // ---------- Interactions des publications ----------
  const publicationVisitorSchema = z.string()
    .min(16).max(100).regex(/^[a-zA-Z0-9_-]+$/);

  const publicationIdSchema = z.coerce.number()
    .int().positive().max(Number.MAX_SAFE_INTEGER);

  const publicationCommentSchema = z.object({
    name: z.string().trim().min(2).max(60),
    content: z.string().trim().min(1).max(1500),
  });

  function publicationVisitor(req: Request) {
    const parsed = publicationVisitorSchema.safeParse(
      req.headers["x-visitor-id"]
    );
    if (!parsed.success) return null;

    return crypto.createHash("sha256")
      .update("publication-visitor:" + parsed.data)
      .digest("hex");
  }

  app.get("/api/public/publications/:id/social", async (req, res) => {
    const id = publicationIdSchema.safeParse(req.params.id);
    const visitor = publicationVisitor(req);

    if (!id.success || !visitor) {
      return res.status(400).json({ message: "Requête invalide." });
    }
    if (!await storage.getPublishedPublication(id.data)) {
      return res.status(404).json({ message: "Publication introuvable." });
    }

    res.set("Cache-Control", "no-store");
    res.json(await storage.publicationSocial(id.data, visitor));
  });

  app.put("/api/public/publications/:id/like", async (req, res) => {
    const id = publicationIdSchema.safeParse(req.params.id);
    const visitor = publicationVisitor(req);
    const body = z.object({ liked: z.boolean() }).safeParse(req.body);

    if (!id.success || !visitor || !body.success) {
      return res.status(400).json({ message: "Requête invalide." });
    }
    if (!await storage.getPublishedPublication(id.data)) {
      return res.status(404).json({ message: "Publication introuvable." });
    }

    res.json(await storage.setPublicationLike(
      id.data, visitor, body.data.liked
    ));
  });

  app.get("/api/public/publications/:id/comments", async (req, res) => {
    const id = publicationIdSchema.safeParse(req.params.id);
    const before = publicationIdSchema.optional().safeParse(
      req.query.before
    );

    if (!id.success || !before.success) {
      return res.status(400).json({ message: "Requête invalide." });
    }
    if (!await storage.getPublishedPublication(id.data)) {
      return res.status(404).json({ message: "Publication introuvable." });
    }

    res.set("Cache-Control", "no-store");
    res.json(await storage.listPublicationComments(id.data, before.data));
  });

  app.post("/api/public/publications/:id/comments", async (req, res) => {
    const id = publicationIdSchema.safeParse(req.params.id);
    const visitor = publicationVisitor(req);
    const body = publicationCommentSchema.safeParse(req.body);

    if (!id.success || !visitor) {
      return res.status(400).json({ message: "Requête invalide." });
    }
    if (!body.success) {
      return res.status(400).json(zErr(body.error));
    }
    if (!await storage.getPublishedPublication(id.data)) {
      return res.status(404).json({ message: "Publication introuvable." });
    }

    const comment = await storage.addPublicationComment(
      id.data, visitor, body.data.name, body.data.content
    );

    if (!comment) {
      res.set("Retry-After", "30");
      return res.status(429).json({
        message: "Patientez 30 secondes entre deux commentaires.",
      });
    }

    res.status(201).json(comment);
  });

  app.delete(
    "/api/admin/publication-comments/:id",
    requireAdmin,
    async (req, res) => {
      const id = publicationIdSchema.safeParse(req.params.id);
      if (!id.success) {
        return res.status(400).json({ message: "Identifiant invalide." });
      }
      if (!await storage.deletePublicationComment(id.data)) {
        return res.status(404).json({ message: "Commentaire introuvable." });
      }
      res.json({ ok: true });
    }
  );


  app.get(
    "/api/admin/publications/:id/comments",
    requireAdmin,
    async (req, res) => {
      const id = publicationIdSchema.safeParse(req.params.id);
      const before = publicationIdSchema.optional().safeParse(
        req.query.before
      );

      if (!id.success || !before.success) {
        return res.status(400).json({ message: "Requête invalide." });
      }

      res.set("Cache-Control", "no-store");
      res.json(await storage.listPublicationComments(id.data, before.data));
    }
  );

  app.get("/api/admin/publications", requireAdmin, async (req, res) => res.json(await storage.listPublications(true)));

  app.post("/api/admin/publications", requireAdmin, async (req, res) => {
    const parsed = insertPublicationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || "Données invalides." });
    }
    try {
      res.status(201).json(await storage.createPublication(parsed.data));
    } catch {
      res.status(500).json({ message: "Impossible de créer la publication." });
    }
  });

  app.patch("/api/admin/publications/:id", requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const parsed = insertPublicationSchema.partial().safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) {
      return res.status(400).json({ message: "Publication ou données invalides." });
    }
    try {
      const updated = await storage.updatePublication(id, parsed.data);
      if (!updated) return res.status(404).json({ message: "Publication introuvable." });
      res.json(updated);
    } catch {
      res.status(500).json({ message: "Impossible de modifier la publication." });
    }
  });

  app.delete("/api/admin/publications/:id", requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ message: "Identifiant invalide." });
    }
    try {
      await storage.deletePublication(id);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ message: "Impossible de supprimer la publication." });
    }
  });
  app.get("/api/public/suggestions", async (req, res) => {
    const list = (await storage.listSuggestions("approved")).map(({ status, ...s }) => s);
    res.json({ items: list, total: list.length, goal: (await storage.getSettings()).suggestionGoal || 100 });
  });
  app.get("/api/public/captcha", async (req, res) => res.json(makeCaptcha()));

  app.post("/api/public/suggestions", async (req, res) => {
    const parsed = insertSuggestionSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(zErr(parsed.error));
    const key = clientKey(req);
    const last = suggLimiter.get(key);
    if (last && Date.now() - last < SUGG_WINDOW) {
      const wait = Math.ceil((SUGG_WINDOW - (Date.now() - last)) / 60000);
      return res.status(429).json({ message: `Merci ! Patientez encore ${wait} min avant d'envoyer une autre suggestion.` });
    }
    if (!checkCaptcha(parsed.data.captchaToken, parsed.data.captchaAnswer)) {
      return res.status(400).json({ message: "Réponse anti-robot incorrecte ou expirée. Réessayez." });
    }
    await storage.createSuggestion(parsed.data.content, parsed.data.category);
    suggLimiter.set(key, Date.now());
    setTimeout(() => suggLimiter.delete(key), SUGG_WINDOW);
    res.status(201).json({ ok: true });
  });

  app.post("/api/public/suggestions/:id/like", async (req, res) => {
    const delta = req.body?.undo ? -1 : 1;
    const s = await storage.likeSuggestion(Number(req.params.id), delta);
    if (!s || s.status !== "approved") return res.status(404).json({ message: "Suggestion introuvable" });
    res.json({ id: s.id, likes: s.likes });
  });

  // ---------- Espace ouvrier ----------

  const workerSessions = new Map<string, { workerId: number; nom: string; departments: any[]; exp: number }>();

  function requireWorker(req: Request, res: Response, next: NextFunction) {
    const h = req.headers.authorization || "";
    const token = h.startsWith("Bearer ") ? h.slice(7) : "";
    const session = token ? workerSessions.get(token) : undefined;
    if (!session || session.exp < Date.now()) {
      if (token) workerSessions.delete(token);
      return res.status(401).json({ message: "Session expirée. Reconnecte-toi." });
    }
    (req as any).worker = { id: session.workerId, nom: session.nom, departments: session.departments ?? [] };
    next();
  }

  // Connexion ouvrier : numero WhatsApp + departement + code prive
  app.post("/api/ouvriers/connexion", async (req, res) => {
  const { telephone = "", motDePasse = "", departement = "" } = req.body || {};

  const adminWhatsapp = String(process.env.ADMIN_WHATSAPP || "").trim();
  const numero = String(telephone).trim();

  if (adminWhatsapp && numero === adminWhatsapp) {
    return res.json({
      requiresAdminLogin: true,
      telephone: numero,
    });
  }

  const worker: any = await storage.findWorkerByWhatsappAndDepartment(
    numero,
    String(departement).trim()
  );

  if (!worker || !worker.password_hash) {
    return res.status(401).json({ message: "Numero, departement ou code incorrect." });
  }

  if (!verifyPassword(String(motDePasse), worker.password_hash)) {
    return res.status(401).json({ message: "Numero, departement ou code incorrect." });
  }

  const departments = await storage.getWorkerDepartments(worker.id);
  const token = crypto.randomBytes(24).toString("hex");

  workerSessions.set(token, {
    workerId: worker.id,
    nom: worker.nom,
    departments,
    exp: Date.now() + SESSION_TTL,
  });

  res.json({
    token,
    ouvrier: {
      id: worker.id,
      nom: worker.nom,
      whatsapp: worker.whatsapp,
      departement: worker.departement,
      photo: worker.photo || "",
    },
  });
});

// Photo de profil du chef
app.post("/api/worker/photo", requireWorker, express.json({ limit: "10mb" }), async (req, res) => {
  const { dataUrl } = req.body || {};
  const m = /^data:image\/(webp|jpeg|png);base64,(.+)$/.exec(String(dataUrl || ""));
  if (!m) return res.status(400).json({ message: "Format d'image non supporté" });

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  cloudinary.uploader.upload(
    dataUrl,
    { folder: "envol2027/profils", resource_type: "image" },
    async (error, result) => {
      if (error || !result?.secure_url) {
        return res.status(500).json({ message: "Envoi de l'image impossible." });
      }
      try {
        await updateWorkerPhoto((req as any).worker.id, result.secure_url);
        res.json({ url: result.secure_url });
      } catch (e) {
        res.status(500).json({ message: "Enregistrement de la photo impossible." });
      }
    }
  );
});

// Profil de l'ouvrier connecte
  app.get("/api/public/departements", async (_req, res) => {
    try {
      const rows = await storage.listDepartments();
      res.json(rows);
    } catch (e) {
      res.status(500).json({ message: "Impossible de charger les départements." });
    }
  });

  app.get("/api/ouvriers/profil", requireWorker, async (req, res) => {
    const w = (req as any).worker;
    res.json({
      ouvrier: { id: w.workerId, nom: w.nom },
      departements: w.departments,
    });
  });

  // Deconnexion
  
  // Annonces accessibles a l'ouvrier
  app.get("/api/ouvriers/annonces", requireWorker, async (req, res) => {
    const w = (req as any).worker;
    res.json(await storage.listDepartmentAnnouncements(w.workerId));
  });

  // Consulter les messages de tous les ouvriers
  app.get("/api/ouvriers/messages", requireWorker, async (_req, res) => {
    const messages = await storage.listWorkerMessages(100);
    res.json(messages.reverse());
  });

  // Envoyer un message dans la discussion generale
  app.post("/api/ouvriers/messages", requireWorker, async (req, res) => {
    const w = (req as any).worker;
    const message = String(req.body?.message || "").trim();
    if (!message) {
      return res.status(400).json({ message: "Le message ne peut pas etre vide." });
    }
    if (message.length > 2000) {
      return res.status(400).json({ message: "Le message ne doit pas depasser 2000 caracteres." });
    }
    await storage.addWorkerMessage(w.workerId, message);
    return res.status(201).json({ ok: true, message: "Message envoye." });
  });

  // Publication d'une annonce par un responsable de departement
  app.post("/api/ouvriers/annonces", requireWorker, async (req, res) => {
    const w = (req as any).worker;
    const departmentId = Number(req.body?.departmentId);
    const title = String(req.body?.title || "").trim();
    const content = String(req.body?.content || "").trim();
    if (!Number.isInteger(departmentId) || departmentId <= 0 || !title || !content) {
      return res.status(400).json({ message: "Informations invalides." });
    }
    if (title.length > 120 || content.length > 5000) {
      return res.status(400).json({ message: "Le titre ou le contenu est trop long." });
    }
    const departments = await storage.getWorkerDepartments(w.workerId);
    const membership = departments.find((d: any) => d.id === departmentId);
    if (!membership || membership.role !== "responsable" || !["principal", "adjoint"].includes(membership.chief_position)) {
      return res.status(403).json({ message: "Tu n'es pas autorise a publier dans ce departement." });
    }
    await storage.createDepartmentAnnouncement(departmentId, title, content, w.nom);
    return res.status(201).json({ ok: true, message: "Annonce publiee." });
  });

app.post("/api/ouvriers/deconnexion", async (req, res) => {
    const token = String(req.headers.authorization || "").replace("Bearer ", "");
    workerSessions.delete(token);
    res.json({ ok: true });
  });

  app.post("/api/worker/login", async (req, res) => {
    const { whatsapp = "", password = "" } = req.body || {};
    const worker: any = await storage.getWorkerByWhatsapp(String(whatsapp).trim());

    if (!worker || !worker.password_hash) {
      return res.status(401).json({ message: "Téléphone ou mot de passe incorrect." });
    }
    if (!verifyPassword(String(password), worker.password_hash)) {
      return res.status(401).json({ message: "Téléphone ou mot de passe incorrect." });
    }

    const departments = await storage.getWorkerDepartments(worker.id);
    const token = crypto.randomBytes(24).toString("hex");
    workerSessions.set(token, {
      workerId: worker.id,
      nom: worker.nom,
      departments,
      exp: Date.now() + SESSION_TTL,
    });

    res.json({
      token,
      worker: {
        id: worker.id,
        nom: worker.nom,
        whatsapp: worker.whatsapp,
        departement: worker.departement,
      },
      departments,
    });
  });

  app.post("/api/worker/login-code", async (req, res) => {
    const { nom = "", departement = "", code = "" } = req.body || {};

    const worker: any = await storage.findWorkerByLogin(
      String(nom).trim(),
      String(departement).trim()
    );

    if (!worker || !worker.password_hash) {
      return res.status(401).json({
        message: "Nom, département ou code incorrect.",
      });
    }

    if (!worker.account_enabled) {
      return res.status(403).json({
        message: "Ton compte n'est pas encore activé par l'administration.",
      });
    }

    const departments = await storage.getWorkerDepartments(worker.id);

    const isChefAccount = departments.some(
      (d: any) =>
        (d.chief_position && String(d.chief_position).trim() !== "") ||
        String(d.role || "").toLowerCase().includes("chef")
    );

    if (!isChefAccount) {
      return res.status(403).json({
        message: "Accès réservé aux chefs de département.",
      });
    }

    const token = crypto.randomBytes(24).toString("hex");
    workerSessions.set(token, {
      workerId: worker.id,
      nom: worker.nom,
      departments,
      exp: Date.now() + SESSION_TTL,
    });

    return res.json({
      token,
      isChef: true,
      worker: {
        id: worker.id,
        nom: worker.nom,
        whatsapp: worker.whatsapp,
        departement: worker.departement,
      },
      departments,
    });
  });

  const isChefPrincipal = (departments: any[]) =>
    departments.some(
      (d: any) => String(d.chief_position || "").trim() === "Chef principal"
    );
  const isChef = (departments: any[]) =>
    departments.some(
      (d) =>
        (d.chief_position && String(d.chief_position).trim() !== "") ||
        String(d.role || "").toLowerCase().includes("chef")
    );


  app.get("/api/chorale/songs", requireWorker, async (req, res) => {
    const activityId = req.query.activityId ? Number(req.query.activityId) : undefined;
    res.json(await storage.listChoraleSongs(activityId));
  });

  app.post("/api/chorale/songs", requireWorker, async (req, res) => {
    const workerId = (req as any).worker?.id;
    if (!(await storage.choraleCan(workerId, "repertoire"))) {
      return res.status(403).json({ message: "Accès refusé" });
    }
    const song = await storage.createChoraleSong({ ...req.body, creePar: workerId });
    res.json(song);
  });

  app.delete("/api/chorale/songs/:id", requireWorker, async (req, res) => {
    const workerId = (req as any).worker?.id;
    if (!(await storage.choraleCan(workerId, "repertoire"))) {
      return res.status(403).json({ message: "Accès refusé" });
    }
    await storage.deleteChoraleSong(Number(req.params.id));
    res.json({ ok: true });
  });

  app.get("/api/chorale/repetitions", requireWorker, async (_req, res) => {
    res.json(await storage.listChoraleRepetitions());
  });

  app.post("/api/chorale/repetitions", requireWorker, async (req, res) => {
    const workerId = (req as any).worker?.id;
    if (!(await storage.choraleCan(workerId, "annoncer"))) {
      return res.status(403).json({ message: "Accès refusé" });
    }
    const repetition = await storage.createChoraleRepetition({ ...req.body, creePar: workerId });
    res.json(repetition);
  });

  app.post("/api/chorale/presence", requireWorker, async (req, res) => {
    const workerId = (req as any).worker?.id;
    const { repetitionId, workerId: cible, statut } = req.body;
    const peutAppel = await storage.choraleCan(workerId, "appel");
    if (!peutAppel && cible !== workerId) {
      return res.status(403).json({ message: "Accès refusé" });
    }
    const presence = await storage.setChoralePresence(Number(repetitionId), Number(cible || workerId), statut || "present");
    res.json(presence);
  });

  app.get("/api/chorale/presences/:repetitionId", requireWorker, async (req, res) => {
    res.json(await storage.listChoralePresences(Number(req.params.repetitionId)));
  });

  app.get("/api/chorale/acces", requireWorker, async (_req, res) => {
    res.json(await storage.listChoraleAcces());
  });

  app.post("/api/chorale/acces", requireWorker, async (req, res) => {
    const workerId = (req as any).worker?.id;
    if (!(await storage.isChoraleChef(workerId))) {
      return res.status(403).json({ message: "Seul le chef principal peut accorder les accès" });
    }
    const acces = await storage.grantChoraleAcces({ ...req.body, accordePar: workerId });
    res.json(acces);
  });

  app.get("/api/worker/team", requireWorker, async (req, res) => {
    const departments = (req as any).worker.departments;
    if (!isChef(departments)) {
      return res.status(403).json({ message: "Accès réservé aux chefs de département." });
    }
    const out: any[] = [];
      for (const d of departments.filter((d: any) => isChef([d]))) {
        const departmentWorkers = await storage.listDepartmentWorkers(d.name);
        out.push(
          ...departmentWorkers.map((w: any) => ({
            ...w,
            departmentName: d.name,
          }))
        );
      }
    res.json(out);
  });

  app.post("/api/worker/team/add", requireWorker, async (req, res) => {
    const departments = (req as any).worker.departments;

    const chefDepartments = departments.filter(
      (d: any) =>
        String(d.chief_position || "").trim() === "Chef principal"
    );

    if (chefDepartments.length === 0) {
      return res.status(403).json({
        message: "Accès réservé aux chefs de département.",
      });
    }

    const nom = String(req.body?.nom || "").trim();
    const whatsapp = String(req.body?.whatsapp || "").trim();

    if (nom.length < 3) {
      return res.status(400).json({
        message: "Entre le nom complet de l'ouvrier.",
      });
    }

    const departmentName = chefDepartments[0].name;
    const worker = await storage.createManualWorker({
      nom,
      whatsapp,
      departement: departmentName,
    });

    return res.status(201).json({
      message: "Ouvrier ajouté à la liste.",
      worker,
    });
  });

  app.get(
    "/api/worker/appel/export",
    requireWorker,
    async (req, res, next) => {
      try {
        const departments = (req as any).worker.departments;

        const chefDepartments = departments.filter(
          (d: any) =>
            String(d.chief_position || "").trim() === "Chef principal"
        );

        if (chefDepartments.length === 0) {
          return res.status(403).json({
            message: "Accès réservé aux chefs de département.",
          });
        }

        const departmentName = chefDepartments[0].name;
        const workers = await storage.listDepartmentWorkers(departmentName);

        const checked = String(req.query.checked || "")
          .split(",")
          .map((value) => Number(value))
          .filter((value) => Number.isSafeInteger(value) && value > 0);

        const presentIds = new Set(checked);
        const worker = (req as any).worker;
        const generatedAt = Date.now();

        const wb = new ExcelJS.Workbook();
        wb.creator = "ENVOL 2027";
        wb.created = new Date(generatedAt);

        const ws = wb.addWorksheet("Appel des ouvriers");
        ws.columns = [
          { width: 7 },
          { width: 30 },
          { width: 22 },
          { width: 24 },
          { width: 20 },
          { width: 22 },
        ];

        const headings = [
          "JEUNESSE AU SEUIL DE LA VIE",
          "ÉGLISE GLOIRE DE DIEU",
          "ENVOL 2027 — Prendre son envol",
          "FICHE D'APPEL DES OUVRIERS",
          "Département : " + departmentName,
          "Appel effectué par : " + worker.nom,
          "Date de l'appel : " + new Intl.DateTimeFormat("fr-FR", {
            timeZone: "Africa/Lubumbashi",
            dateStyle: "full",
            timeStyle: "short",
          }).format(new Date(generatedAt)) + " CAT (UTC+2)",
          "Ouvriers cochés présents : " + checked.length
            + " / " + workers.length,
        ];

        headings.forEach((text, index) => {
          const rowNumber = index + 1;
          ws.mergeCells(rowNumber, 1, rowNumber, 6);
          const cell = ws.getCell(rowNumber, 1);
          cell.value = text;
          cell.font = {
            name: "Calibri",
            size: rowNumber === 4 ? 16 : 12,
            bold: rowNumber <= 4 || rowNumber === 8,
            color: { argb: "FF0A1931" },
          };
          cell.alignment = {
            vertical: "middle",
            horizontal: rowNumber <= 4 ? "center" : "left",
            wrapText: true,
          };
          ws.getRow(rowNumber).height = 26;
        });

        ws.addRow([]);
        const header = ws.addRow([
          "N°", "Nom complet", "WhatsApp", "Département",
          "Statut", "Présent à l'appel",
        ]);
        header.height = 30;
        header.eachCell((cell) => {
          cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF0A1931" },
          };
          cell.alignment = { vertical: "middle", wrapText: true };
        });

        workers.forEach((w, index) => {
          const line = ws.addRow([
            index + 1,
            String(w.nom || ""),
            String(w.whatsapp || ""),
            String(w.departement || departmentName),
            String(w.statut || ""),
            presentIds.has(Number(w.id)) ? "Oui" : "Non",
          ]);
          line.alignment = { vertical: "top", wrapText: true };

          if (index % 2 === 1) {
            line.eachCell((cell) => {
              cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FFF1F5F9" },
              };
            });
          }
        });

        ws.views = [{ state: "frozen", ySplit: 10 }];
        ws.autoFilter = {
          from: { row: 10, column: 1 },
          to: { row: Math.max(10, ws.rowCount), column: 6 },
        };
        ws.pageSetup = {
          orientation: "portrait",
          paperSize: 9,
          fitToPage: true,
          fitToWidth: 1,
          fitToHeight: 0,
          printTitlesRow: "1:10",
        };

        res.setHeader("Cache-Control", "no-store");
        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
          "Content-Disposition",
          'attachment; filename="appel-ouvriers-' +
            encodeURIComponent(departmentName) + '.xlsx"'
        );
        await wb.xlsx.write(res);
        res.end();
      } catch (error) {
        next(error);
      }
    }
  );

  app.post(
    "/api/worker/appel/sauvegarder",
    requireWorker,
    (req: any, res) => {
      const worker = req.worker;
      const checked = req.body?.checked;

      if (!Array.isArray(checked)) {
        return res.status(400).json({
          message: "Liste des présences invalide.",
        });
      }

      const ids = checked
        .map(Number)
        .filter((id: number) => Number.isSafeInteger(id) && id > 0);

      try {
        const fs = require("fs");
        const path = require("path");
        const dossier = path.join(process.cwd(), "data");

        fs.mkdirSync(dossier, { recursive: true });
        fs.writeFileSync(
          path.join(dossier, "appel-" + worker.id + ".json"),
          JSON.stringify(
            {
              workerId: worker.id,
              checked: ids,
              savedAt: new Date().toISOString(),
            },
            null,
            2
          )
        );

        return res.json({ ok: true, total: ids.length });
      } catch {
        return res.status(500).json({
          message: "Sauvegarde de l’appel impossible.",
        });
      }
    }
  );

  app.post("/api/worker/reject/:id", requireWorker, async (req, res) => {
    const departments = (req as any).worker.departments;
    if (!isChefPrincipal(departments)) {
      return res.status(403).json({ message: "Acces reserve aux chefs." });
    }
    const target = (await Promise.all(
        departments
          .filter((d: any) => isChef([d]))
          .map((d: any) => storage.listDepartmentWorkers(d.name))
      )).flat().find((w: any) => w.id === Number(req.params.id));
    if (!target) {
      return res.status(404).json({ message: "Ouvrier introuvable dans ton departement." });
    }
    await storage.rejectWorker(target.id);
    res.json({ ok: true });
  });

  app.post("/api/worker/confirm/:id", requireWorker, async (req, res) => {
    const departments = (req as any).worker.departments;
    if (!isChefPrincipal(departments)) {
      return res.status(403).json({ message: "Accès réservé aux chefs de département." });
    }
    const target = (await Promise.all(
        departments
          .filter((d: any) => isChef([d]))
          .map((d: any) => storage.listDepartmentWorkers(d.name))
      )).flat().find((w: any) => w.id === Number(req.params.id));
    if (!target) {
      return res.status(404).json({ message: "Ouvrier introuvable dans ton département." });
    }
    await storage.confirmWorker(target.id);
    res.json({ ok: true });
  });

  app.get("/api/worker/messages", requireWorker, async (req, res) => {
    res.json(await storage.listChatMessages());
  });

  app.post("/api/worker/messages", requireWorker, async (req, res) => {
    const content = String((req.body || {}).content || "").trim();
    if (!content) {
      return res.status(400).json({ message: "Le message est vide." });
    }
    const worker = (req as any).worker;
    await storage.addChatMessage(worker.id, worker.nom, content);
    res.json({ ok: true });
  });

  app.post("/api/public/workers", async (req, res) => {
    const code = String(req.body?.code ?? "");
    const code2 = String(req.body?.code2 ?? "");

    if (code.length < 8) {
      return res.status(400).json({ message: "Le code privé doit contenir au moins 8 caractères." });
    }
    if (code !== code2) {
      return res.status(400).json({ message: "Les deux codes privés ne correspondent pas." });
    }

    const parsed = insertWorkerSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(zErr(parsed.error));

    if (await storage.getWorkerByWhatsapp(parsed.data.whatsapp)) {
      return res.status(409).json({ message: "Ce numéro WhatsApp est déjà inscrit." });
    }

    await storage.createWorker({
      ...parsed.data,
      passwordHash: hashPassword(code),
    });

    res.status(201).json({ ok: true });
  });
  app.post("/api/public/contributions", async (req, res) => {
    const parsed = insertContributionSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(zErr(parsed.error));
    await storage.createContribution(parsed.data);
    res.status(201).json({ ok: true });
  });

  // ---------- Auth ----------
  app.post("/api/auth/login", async (req, res) => {
    const { username = "", password = "" } = req.body || {};
    const k = String(username).toLowerCase();
    const att = loginAttempts.get(k);
    if (att && att.until > Date.now()) return res.status(429).json({ message: "Trop de tentatives. Réessayez dans 10 minutes." });
    const admin = await storage.getAdminByUsername(String(username));
    if (!admin || !verifyPassword(String(password), admin.passwordHash)) {
      const n = (att?.n || 0) + 1;
      loginAttempts.set(k, { n, until: n >= 5 ? Date.now() + 10 * 60 * 1000 : 0 });
      return res.status(401).json({ message: "Identifiant ou mot de passe incorrect." });
    }
    loginAttempts.delete(k);
    const token = crypto.randomBytes(32).toString("hex");
    sessions.set(token, { adminId: admin.id, username: admin.username, exp: Date.now() + SESSION_TTL });
    res.json({ token, username: admin.username });
  });
  app.post("/api/auth/logout", requireAdmin, async (req, res) => {
    const h = req.headers.authorization || "";
    sessions.delete(h.slice(7));
    res.json({ ok: true });
  });
  app.post("/api/admin/password", requireAdmin, async (req, res) => {
    const { current = "", next = "" } = req.body || {};
    const s = (req as any).admin;
    const admin = await storage.getAdminByUsername(s.username);
      if (!admin) {
        return res.status(404).json({ message: "Administrateur introuvable." });
      }
    if (!verifyPassword(String(current), admin.passwordHash)) return res.status(400).json({ message: "Mot de passe actuel incorrect." });
    if (String(next).length < 8) return res.status(400).json({ message: "8 caractères minimum." });
    await storage.updateAdminPassword(admin.id, hashPassword(String(next)));
    res.json({ ok: true });
  });

  // ---------- Admin ----------
  app.use("/api/admin", requireAdmin);
  app.get("/api/admin/stats", async (req, res) => res.json(await storage.stats()));

  // Upload (client already resized + converted to WebP)
  app.post("/api/admin/upload", async (req, res) => {
  const { dataUrl } = req.body || {};
  const m = /^data:image\/(webp|jpeg|png);base64,(.+)$/.exec(String(dataUrl || ""));
  if (!m) return res.status(400).json({ message: "Format d'image non supporté" });

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  cloudinary.uploader.upload(
    dataUrl,
    { folder: "envol2027", resource_type: "image" },
    (error, result) => {
      if (error || !result?.secure_url) {
        return res.status(500).json({ message: "Envoi de l'image impossible." });
      }
      res.json({ url: result.secure_url });
    }
  );
});

  app.post("/api/admin/upload-media", requireAdmin, express.raw({ type: () => true, limit: "200mb" }), async (req, res) => {
    const file = req.body as Buffer;
    const contentType = String(req.headers["content-type"] || "");

    if (!file || !file.length) {
      return res.status(400).json({ message: "Fichier requis." });
    }

    const isVideo = contentType.startsWith("video/");
    const isImage = contentType.startsWith("image/");

    if (!isVideo && !isImage) {
      return res.status(400).json({ message: "Choisissez une photo ou une vidéo." });
    }

    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    const upload = cloudinary.uploader.upload_stream(
      {
        folder: "envol2027",
        resource_type: isVideo ? "video" : "image",
      },
      (error, result) => {
        if (error || !result?.secure_url) {
          return res.status(500).json({ message: "Envoi du fichier impossible." });
        }
        res.json({ url: result.secure_url, mediaType: isVideo ? "video" : "image" });
      }
    );

    Readable.from(file).pipe(upload);
  });

  // Settings
  app.get("/api/admin/settings", async (req, res) => res.json(await storage.getSettings()));
  app.patch("/api/admin/settings", async (req, res) => {
    const body = req.body || {};
    if (typeof body !== "object") return res.status(400).json({ message: "Données invalides" });
    res.json(await storage.setSettings(body));
  });

  // Slides
  app.get("/api/admin/slides", async (req, res) => res.json(await storage.listSlides()));
  app.post("/api/admin/slides", async (req, res) => {
    const list = await storage.listSlides();
    if (list.length >= 5) return res.status(400).json({ message: "Maximum 5 images dans le slider." });
    const image = String(req.body?.image || "");
    if (!image) return res.status(400).json({ message: "Image requise" });

    const normalizedImage = image.trim();
    const alreadyExists = list.some((slide) => slide.image === normalizedImage);
    if (alreadyExists) {
      return res.status(409).json({ message: "Cette image est déjà présente dans le slider." });
    }

    res.status(201).json(await storage.addSlide(normalizedImage, list.length));
  });
  app.patch("/api/admin/slides/:id", async (req, res) => res.json(await storage.updateSlide(Number(req.params.id), String(req.body?.image || ""))));
  app.delete("/api/admin/slides/:id", async (req, res) => { await storage.deleteSlide(Number(req.params.id)); res.json({ ok: true }); });

  // Announcements
  app.get("/api/admin/announcements", async (req, res) => res.json(await storage.listAnnouncements(true)));
  app.get("/api/admin/registration-counts", async (req, res) => res.json(await storage.registrationCounts()));
  app.post("/api/admin/announcements", async (req, res) => {
    const p = insertAnnouncementSchema.safeParse(req.body);
    if (!p.success) return res.status(400).json(zErr(p.error));
    res.status(201).json(await storage.createAnnouncement(p.data));
  });
  app.patch("/api/admin/announcements/:id", async (req, res) => {
    const p = insertAnnouncementSchema.partial().safeParse(req.body);
    if (!p.success) return res.status(400).json(zErr(p.error));
    res.json(await storage.updateAnnouncement(Number(req.params.id), p.data));
  });
  app.delete("/api/admin/announcements/:id", async (req, res) => { await storage.deleteAnnouncement(Number(req.params.id)); res.json({ ok: true }); });

  // Activities
  app.get("/api/admin/activities", async (req, res) => res.json(await storage.listActivities(true)));
  app.post("/api/admin/activities", async (req, res) => {
    const p = insertActivitySchema.safeParse(req.body);
    if (!p.success) return res.status(400).json(zErr(p.error));
    res.status(201).json(await storage.createActivity(p.data));
  });
  app.patch("/api/admin/activities/:id", async (req, res) => {
    const p = insertActivitySchema.partial().safeParse(req.body);
    if (!p.success) return res.status(400).json(zErr(p.error));
    res.json(await storage.updateActivity(Number(req.params.id), p.data));
  });
  app.delete("/api/admin/activities/:id", async (req, res) => { await storage.deleteActivity(Number(req.params.id)); res.json({ ok: true }); });

  // Suggestions
  app.get("/api/admin/suggestions", async (req, res) => res.json(await storage.listSuggestions()));
  app.patch("/api/admin/suggestions/:id", async (req, res) => {
    const status = String(req.body?.status || "");
    if (!["pending", "approved", "rejected"].includes(status)) return res.status(400).json({ message: "Statut invalide" });
    res.json(await storage.setSuggestionStatus(Number(req.params.id), status));
  });
  app.delete("/api/admin/suggestions/:id", async (req, res) => { await storage.deleteSuggestion(Number(req.params.id)); res.json({ ok: true }); });

  // Workers
  app.get("/api/admin/workers", async (req, res) => res.json(await storage.listWorkers()));
  app.patch("/api/admin/workers/:id", async (req, res) => {
    const statut = String(req.body?.statut || "");
    if (!["nouveau", "contacte", "confirme"].includes(statut)) return res.status(400).json({ message: "Statut invalide" });
    res.json(await storage.setWorkerStatus(Number(req.params.id), statut));
  });
  app.post("/api/admin/workers/:id/chief", requireAdmin, async (req, res) => {
    const position = String((req.body || {}).position || "").trim();
    if (!["Chef principal", "Chef adjoint 1", "Chef adjoint 2"].includes(position)) {
      return res.status(400).json({ message: "Poste de chef invalide." });
    }
    const w: any = await storage.getWorkerById(Number(req.params.id));
    if (!w) return res.status(404).json({ message: "Ouvrier introuvable." });
    const department = await storage.getDepartmentByName(w.departement);
    if (!department) return res.status(400).json({ message: "Département introuvable pour cet ouvrier." });
    await storage.assignWorkerToDepartment(w.id, department.id, "chef", position);
    res.json({ ok: true });
  });
  

  app.post("/api/admin/workers/:id/password", requireAdmin, async (req, res) => {
    const password = String((req.body || {}).password || "");
    if (password.length < 8) {
      return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères." });
    }
    await storage.setWorkerPassword(Number(req.params.id), hashPassword(password));
    res.json({ ok: true });
  });

  app.delete("/api/admin/workers/:id", async (req, res) => { await storage.deleteWorker(Number(req.params.id)); res.json({ ok: true }); });

  // Contributions
  app.get("/api/admin/contributions", async (req, res) => res.json(await storage.listContributions()));
  app.delete("/api/admin/contributions/:id", async (req, res) => { await storage.deleteContribution(Number(req.params.id)); res.json({ ok: true }); });

  // Excel exports
  const fmtDate = (t: number) => new Date(t).toLocaleString("fr-FR", { timeZone: "Africa/Lubumbashi" });
  const safe = (v: string) => (/^[=+\-@]/.test(v) ? `'${v}` : v); // formula-injection guard
  async function sendXlsx(res: Response, filename: string, sheet: string, columns: { header: string; key: string; width: number }[], rows: any[]) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(sheet);
    ws.columns = columns;
    ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0A1931" } };
    rows.forEach((r) => ws.addRow(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "string" ? safe(v) : v]))));
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    await wb.xlsx.write(res);
    res.end();
  }
  app.get("/api/admin/export/workers", async (req, res) => {
    const dep = typeof req.query.departement === "string" ? req.query.departement : "";
    const statusLabel: Record<string, string> = { nouveau: "Nouveau", contacte: "Contacté", confirme: "Confirmé" };
    const rows = (await storage.listWorkers()).filter((w) => !dep || w.departement === dep).map((w) => ({
      date: fmtDate(w.createdAt), nom: w.nom, whatsapp: w.whatsapp, age: w.age, eglise: w.eglise,
      departement: w.departement, disponibilite: w.disponibilite, motivation: w.motivation, statut: statusLabel[w.statut] || w.statut,
    }));
    await sendXlsx(res, `ouvriers-envol${dep ? "-" + dep : ""}.xlsx`, "Ouvriers", [
      { header: "Date", key: "date", width: 20 }, { header: "Nom complet", key: "nom", width: 26 },
      { header: "WhatsApp", key: "whatsapp", width: 18 }, { header: "Âge", key: "age", width: 6 },
      { header: "Église d'origine", key: "eglise", width: 24 }, { header: "Département", key: "departement", width: 16 },
      { header: "Disponibilité", key: "disponibilite", width: 24 }, { header: "Motivation", key: "motivation", width: 40 },
      { header: "Statut", key: "statut", width: 12 },
    ], rows);
  });
  app.get("/api/admin/export/contributions", async (req, res) => {
    const rows = (await storage.listContributions()).map((c) => ({ date: fmtDate(c.createdAt), nom: c.nom, whatsapp: c.whatsapp, type: c.type, montant: c.montant, details: c.details }));
    await sendXlsx(res, "contributions-envol.xlsx", "Contributions", [
      { header: "Date", key: "date", width: 20 }, { header: "Nom", key: "nom", width: 26 },
      { header: "WhatsApp", key: "whatsapp", width: 18 }, { header: "Type", key: "type", width: 14 },
      { header: "Montant (info)", key: "montant", width: 16 }, { header: "Détails", key: "details", width: 44 },
    ], rows);
  });


  // ---------- Billetterie ----------

  app.post("/api/public/participants", async (req, res) => {
    const telephone = String(req.body?.telephone || "").trim();

    if (!telephone) {
      return res.status(400).json({ message: "Le numéro WhatsApp est requis." });
    }
    const parsed = insertParticipantSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    const activityId = req.body?.activityId ? Number(req.body.activityId) : null;
    const announcementId = req.body?.announcementId ? Number(req.body.announcementId) : null;

    if ((!activityId && !announcementId) || (activityId && announcementId)) {
      return res.status(400).json({
        message: "Choisis une seule inscription : annonce ou activité.",
      });
    }

    if (announcementId) {
      const announcement = (await storage.listAnnouncements(true)).find(
        (a: any) => a.id === announcementId
      );

      if (!announcement) {
        return res.status(404).json({
          message: "Annonce introuvable.",
        });
      }

      if (!announcement.registrationOpen) {
        return res.status(400).json({
          message: "Les inscriptions ne sont pas encore ouvertes.",
        });
      }

      const { participant } = await storage.createParticipant(parsed.data);
      const { registration } = await storage.createRegistration(
        participant.id,
        { announcementId }
      );

      return res.status(201).json({
        ok: true,
        ticketCode: registration.ticketCode,
        participant: {
          nom: participant.nom,
          postnom: participant.postnom,
          prenom: participant.prenom,
        },
        announcement: {
          title: announcement.title,
          date: announcement.date,
          lieu: announcement.lieu,
        },
      });
    }

    const activity = (await storage.listActivities(true)).find(
      (a: any) => a.id === activityId
    );

    if (!activity) {
      return res.status(404).json({
        message: "Activité introuvable.",
      });
    }

    const { participant } = await storage.createParticipant(parsed.data);
    const { registration } = await storage.createRegistration(
      participant.id,
      { activityId: activityId as number }
    );

    return res.status(201).json({
      ok: true,
      ticketCode: registration.ticketCode,
      participant: {
        nom: participant.nom,
        postnom: participant.postnom,
        prenom: participant.prenom,
      },
      activity: {
        title: activity.title,
        date: activity.date,
        lieu: activity.lieu,
      },
    });
  });

  app.post("/api/public/my-tickets/register", async (req, res) => {
    const telephone = String(req.body?.telephone || "").trim();
    const code = String(req.body?.code || "");
    const code2 = String(req.body?.code2 || "");

    if (!telephone) {
      return res.status(400).json({ message: "Numéro WhatsApp requis." });
    }

    if (code.length < 8) {
      return res.status(400).json({ message: "Le code de sécurité doit contenir au moins 8 caractères." });
    }

    if (code !== code2) {
      return res.status(400).json({ message: "Les deux codes ne correspondent pas." });
    }

    const existing = await storage.getTicketAccount(telephone);

    if (existing) {
      return res.status(409).json({ message: "Un compte existe déjà avec ce numéro." });
    }

    await storage.ensureTicketAccount(telephone, hashPassword(code));

    const token = crypto.randomBytes(32).toString("hex");
    ticketSessions.set(token, {
      telephone,
      exp: Date.now() + TICKET_SESSION_TTL,
    });

    res.status(201).json({ token, telephone });
  });

  app.post("/api/public/my-tickets/login", async (req, res) => {
    const telephone = String(req.body?.telephone || "").trim();
    const code = String(req.body?.code || "");

    if (!telephone || !code) {
      return res.status(400).json({ message: "Numéro WhatsApp et code de sécurité requis." });
    }

    const account = await storage.getTicketAccount(telephone);

    if (!account || !verifyPassword(code, account.codeHash)) {
      return res.status(401).json({ message: "Numéro ou code de sécurité incorrect." });
    }

    const token = crypto.randomBytes(32).toString("hex");
    ticketSessions.set(token, {
      telephone,
      exp: Date.now() + TICKET_SESSION_TTL,
    });

    res.json({ token, telephone });
  });

  app.get("/api/public/my-tickets", async (req, res) => {
    const session = getTicketSession(req);

    if (!session) {
      return res.status(401).json({ message: "Connexion requise." });
    }

    const tickets = (await storage.listTicketsByPhone(session.telephone)).map((ticket: any) => ({
      ticketCode: ticket.ticketCode,
      status: ticket.status,
      event: {
        title: ticket.eventTitle,
        date: ticket.eventDate,
        lieu: ticket.eventLieu,
        theme: ticket.eventTheme,
      },
    }));

    res.json(tickets);
  });

  app.post("/api/public/my-tickets/logout", async (req, res) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";

    if (token) ticketSessions.delete(token);

    res.json({ ok: true });
  });

  app.get("/api/public/tickets/:ticketCode", async (req, res) => {
    const ticket = await storage.getTicketByCode(
      String(req.params.ticketCode)
    );

    if (!ticket) {
      return res.status(404).json({
        message: "Billet introuvable.",
      });
    }

    res.json(ticket);
  });

  app.get("/api/public/tickets/:ticketCode/png", async (req, res) => {
    const ticket = await storage.getTicketByCode(
      String(req.params.ticketCode)
    );

    if (!ticket) {
      return res.status(404).json({
        message: "Billet introuvable.",
      });
    }

    const png = await QRCode.toBuffer(ticket.qrToken, {
      type: "png",
      width: 512,
      margin: 1,
      color: {
        dark: "#0A1931",
        light: "#FFFFFF",
      },
    });

    res.setHeader("Content-Type", "image/png");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="ENVOL2027-${ticket.ticketCode}.png"`
    );

    res.send(png);
  });


  // Scan d'un billet par un appareil

  // Liste des événements disponibles pour le scan.
  app.get("/api/worker/scan/events", requireWorker, async (_req, res) => {
    const announcements = (await storage.listAnnouncements(true)).filter((a: any) => a.registrationOpen);
    const activities = await storage.listActivities(true);

    res.json({
      announcements: announcements.map((a: any) => ({ id: a.id, title: a.title, date: a.date, lieu: a.lieu })),
      activities: activities.map((a: any) => ({ id: a.id, title: a.title, date: a.date, lieu: a.lieu })),
    });
  });

  // Aperçu du billet : aucune présence n'est enregistrée.
  app.get("/api/worker/scan/preview", requireWorker, async (req, res) => {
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

    const todayStr = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lubumbashi" });
    const scanTime = new Date(`${todayStr}T00:00:00Z`);
    const startDate = (ticket as any).announcementStartDate
      ? new Date(`${(ticket as any).announcementStartDate}T00:00:00Z`)
      : null;
    const endDate = (ticket as any).announcementEndDate
      ? new Date(`${(ticket as any).announcementEndDate}T00:00:00Z`)
      : null;

    if (startDate && scanTime < startDate) {
      return res.status(409).json({ result: "not_started", message: "Cette activité n'a pas encore commencé." });
    }
    if (startDate && endDate && scanTime > endDate) {
      return res.status(409).json({ result: "event_closed", message: "Cette activité est déjà terminée. Le scan n'est plus possible." });
    }

    const { qrToken, ...details } = ticket;

    return res.json({ result: ticket.status === "valid" ? "valid" : "cancelled", ticket: details });
  });

    // Enregistrement uniquement après confirmation de l'ouvrier.
  app.post("/api/worker/scan/confirm", requireWorker, async (req, res) => {
    try {
      const value = String(req.body?.ticketCode || "").trim();
      const deviceId = String(req.body?.deviceId || "").trim();
      const syncId = String(req.body?.syncId || "").trim();

      if (!value || value.length > 512) {
        return res.status(400).json({
          message: "Code de billet invalide.",
        });
      }

      if (!deviceId || !syncId ||
          deviceId.length > 128 || syncId.length > 128) {
        return res.status(400).json({
          message: "Identifiants d'enregistrement invalides.",
        });
      }

      const eventType = String(req.body?.eventType || "").trim();
      const eventId = Number(req.body?.eventId);

      if ((eventType !== "announcement" && eventType !== "activity") || !Number.isSafeInteger(eventId) || eventId <= 0) {
        return res.status(400).json({ result: "wrong_event", message: "Choisis d’abord l’annonce ou l’activité pour laquelle tu scannes." });
      }

      const ticket = await storage.getScannerTicket(value);

      if (!ticket) {
        return res.status(404).json({
          result: "unknown",
          message: "Billet introuvable.",
        });
      }

      const ok = eventType === "announcement" ? Number(ticket.announcementId) === eventId : Number(ticket.activityId) === eventId;

      if (!ok) {
        return res.status(409).json({ result: "wrong_event", message: "Ce billet ne correspond pas à l’événement sélectionné." });
      }

      if (ticket.status !== "valid") {
        return res.status(400).json({
          result: "cancelled",
          message: "Ce billet n'est pas valide.",
        });
      }

      const worker = (req as any).worker;

      const saved = await storage.recordScan({
        ticketCode: ticket.ticketCode,
        deviceId,
        syncId,
        source: "worker:" + worker.id,
      });

      if (saved.result === "event_closed") {
        return res.status(400).json({
          result: "event_closed",
          message: "Cette activité est déjà terminée. Le scan n'est plus possible.",
        });
      }

      if (saved.result === "not_started") {
        return res.status(400).json({
          result: "not_started",
          message: "Cette activité n'a pas encore commencé.",
        });
      }

      const { qrToken, ...details } = saved.ticket || {};

      return res.json({
        result: saved.result,
        ticket: details,
        message: saved.result === "already_scanned"
          ? "Ce participant est déjà enregistré présent."
          : "Présence enregistrée.",
      });
    } catch (error: any) {
      return res.status(400).json({
        message: error?.message || "Enregistrement impossible.",
      });
    }
  });


  // ---------- Liste et Excel des présences ----------

  function requireAttendanceAuth(req: Request, res: Response, next: NextFunction) {
    const h = req.headers.authorization || "";
    const token = h.startsWith("Bearer ") ? h.slice(7) : (typeof req.query.token === "string" ? req.query.token : "");
    const admin = token ? sessions.get(token) : undefined;
    if (admin && admin.exp >= Date.now()) {
      (req as any).admin = admin;
      (req as any).worker = { id: 0, nom: (admin as any).username || "Admin", departments: [] };
      return next();
    }
    const ws = token ? workerSessions.get(token) : undefined;
    if (!ws || ws.exp < Date.now()) {
      if (token) workerSessions.delete(token);
      return res.status(401).json({ message: "Session expirée. Reconnecte-toi." });
    }
    (req as any).worker = { id: ws.workerId, nom: ws.nom, departments: ws.departments ?? [] };
    next();
  }

  async function requireAttendanceAccess(
      req: Request, res: Response, next: NextFunction
    ) {
    if ((req as any).admin) return next();
    const worker = (req as any).worker;
    if (!await storage.canReadAttendance(worker.id)) {
      return res.status(403).json({
        message: "Accès réservé aux ouvriers activés du Protocole.",
      });
    }
    next();
  }

  function attendanceDate(value: number) {
    return new Intl.DateTimeFormat("fr-FR", {
      timeZone: "Africa/Lubumbashi",
      dateStyle: "short",
      timeStyle: "medium",
    }).format(new Date(Number(value)));
  }

  app.get(
    "/api/worker/attendance/activities",
    requireAttendanceAuth,
    requireAttendanceAccess,
    async (req, res) => {
      const activities = await storage.listActivitiesWithRegistrations();
      res.json(activities.map((a) => ({
        id: a.id,
        title: a.title,
        date: a.date,
        lieu: a.lieu,
      })));
    }
  );

  app.get(
    "/api/worker/attendance",
    requireAttendanceAuth,
    requireAttendanceAccess,
    async (req, res) => {
      const activityId = Number(req.query.activityId);

      if (!Number.isSafeInteger(activityId) || activityId === 0) {
        return res.status(400).json({
          message: "Choisis une activité.",
        });
      }

      const activity = (await storage.listActivitiesWithRegistrations()).find((a) => a.id === activityId);

      if (!activity) {
        return res.status(404).json({
          message: "Activité introuvable.",
        });
      }

      const dayRaw = Number(req.query.day);
      const day = Number.isSafeInteger(dayRaw) && dayRaw > 0 ? dayRaw : undefined;

      const rows = await storage.listActivityAttendance(activityId, day);
      res.setHeader("Cache-Control", "no-store");
      return res.json({
        activity: {
          id: activity.id,
          title: activity.title,
          date: activity.date,
          lieu: activity.lieu,
        },
        day: day || null,
        total: rows.length,
        rows,
      });
    }
  );

  app.post(
    "/api/worker/attendance/manual",
    requireAttendanceAuth,
    requireAttendanceAccess,
    async (req, res) => {
      try {
        const eventId = Number(req.body?.eventId);
        if (!Number.isSafeInteger(eventId) || eventId === 0) {
          return res.status(400).json({ message: "Choisis un événement." });
        }

        const nom = String(req.body?.nom || "").trim();
        const postnom = String(req.body?.postnom || "").trim();
        const prenom = String(req.body?.prenom || "").trim();
        const eglise = String(req.body?.eglise || "").trim();
        const quartier = String(req.body?.quartier || "").trim();
        let telephone = String(req.body?.telephone || "").trim();

        const nomsFournis = [nom, postnom, prenom].filter((v) => v.length > 0).length;
        if (nomsFournis < 2) {
          return res.status(400).json({ message: "Indique au moins deux noms (nom, postnom ou prénom)." });
        }

        if (!telephone) {
          telephone = "MANUEL-" + Date.now() + "-" + Math.floor(Math.random() * 100000);
        }

        const { participant } = await storage.createParticipant({
          nom,
          postnom,
          prenom,
          quartier: quartier || "Non renseigné",
          eglise,
          telephone,
        });

        const target = eventId < 0
          ? { announcementId: -eventId }
          : { activityId: eventId };

        const { registration } = await storage.createRegistration(participant.id, target);

        const worker = (req as any).worker;
        const deviceId = "manuel-" + (worker?.id ?? 0);
        const clientId = String(req.body?.clientId || "").trim().slice(0, 64);
        const syncId = clientId
          ? "manuel-" + clientId
          : "manuel-" + registration.id + "-" + Date.now();

        try {
          await storage.recordScan({
            ticketCode: registration.ticketCode,
            deviceId,
            syncId,
            source: "worker:" + (worker?.id ?? 0),
          });
        } catch {
          /* présence non bloquante */
        }

        return res.status(201).json({
          ok: true,
          ticketCode: registration.ticketCode,
          participant: { nom, postnom, prenom },
        });
      } catch (error: any) {
        return res.status(400).json({ message: error?.message || "Ajout impossible." });
      }
    }
  );

  app.get(
    "/api/worker/attendance/export",
    requireAttendanceAuth,
    requireAttendanceAccess,
    async (req, res, next) => {
      try {
        const activityId = Number(req.query.activityId);

        if (!Number.isSafeInteger(activityId) || activityId === 0) {
          return res.status(400).json({
            message: "Choisis une activité.",
          });
        }

        const activity = (await storage.listActivitiesWithRegistrations()).find((a) => a.id === activityId);

        if (!activity) {
          return res.status(404).json({
            message: "Activité introuvable.",
          });
        }

        const dayRaw = Number(req.query.day);
        const day = Number.isSafeInteger(dayRaw) && dayRaw > 0 ? dayRaw : undefined;

        const rows = await storage.listActivityAttendance(activityId, day);
        const worker = (req as any).worker;
        const generatedAt = Date.now();

        const wb = new ExcelJS.Workbook();
        wb.creator = "ENVOL 2027";
        wb.created = new Date(generatedAt);

        const ws = wb.addWorksheet("Présences");
        ws.columns = [
          { width: 7 },
          { width: 18 },
          { width: 10 },
          { width: 22 },
          { width: 22 },
          { width: 22 },
          { width: 21 },
          { width: 24 },
          { width: 28 },
          { width: 26 },
          { width: 28 },
        ];

        const headings = [
          "JEUNESSE AU SEUIL DE LA VIE",
          "ÉGLISE GLOIRE DE DIEU",
          "ENVOL 2027 — Prendre son envol",
          "FICHE DE PRÉSENCE",
          "Activité : " + activity.title + (day ? " — Jour " + day : ""),
          "Date de l'activité : " + (activity.date || "Non renseignée")
            + " — Lieu : " + (activity.lieu || "Non renseigné"),
          "Export : " + attendanceDate(generatedAt)
            + " CAT (UTC+2) — Par : " + worker.nom,
          "Total des participants présents : " + rows.length,
        ];

        headings.forEach((text, index) => {
          const rowNumber = index + 1;
          ws.mergeCells(rowNumber, 1, rowNumber, 11);
          const cell = ws.getCell(rowNumber, 1);
          cell.value = text;
          cell.font = {
            name: "Calibri",
            size: rowNumber === 4 ? 16 : 12,
            bold: rowNumber <= 4 || rowNumber === 8,
            color: { argb: "FF0A1931" },
          };
          cell.alignment = {
            vertical: "middle",
            horizontal: rowNumber <= 4 ? "center" : "left",
            wrapText: true,
          };
          ws.getRow(rowNumber).height = rowNumber === 6 ? 36 : 26;
        });

        ws.addRow([]);
        const header = ws.addRow([
          "N°", "Code du billet", "Jour", "Nom", "Postnom", "Prénom",
          "Téléphone", "Quartier", "Église",
          "Date / heure du scan — CAT", "Scanné par",
        ]);
        header.height = 32;
        header.eachCell((cell) => {
          cell.font = {
            bold: true,
            color: { argb: "FFFFFFFF" },
          };
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF0A1931" },
          };
          cell.alignment = {
            vertical: "middle",
            wrapText: true,
          };
        });

        rows.forEach((r, index) => {
          const line = ws.addRow([
            index + 1,
            String(r.ticketCode || ""),
            "Jour " + Number(r.dayNumber || 1),
            String(r.nom || ""),
            String(r.postnom || ""),
            String(r.prenom || ""),
            String(r.telephone || ""),
            String(r.quartier || ""),
            String(r.eglise || ""),
            attendanceDate(r.scannedAt),
            String(r.scannedBy || "Non renseigné"),
          ]);

          line.alignment = { vertical: "top", wrapText: true };

          if (index % 2 === 1) {
            line.eachCell((cell) => {
              cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FFF1F5F9" },
              };
            });
          }
        });

        ws.views = [{ state: "frozen", ySplit: 10 }];
        ws.autoFilter = {
          from: { row: 10, column: 1 },
          to: { row: Math.max(10, ws.rowCount), column: 11 },
        };
        ws.pageSetup = {
          orientation: "landscape",
          paperSize: 9,
          fitToPage: true,
          fitToWidth: 1,
          fitToHeight: 0,
          printTitlesRow: "1:10",
        };

        res.setHeader("Cache-Control", "no-store");
        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
          "Content-Disposition",
          'attachment; filename="presences-activite-' + activityId + (day ? '-jour-' + day : '') + '.xlsx"'
        );
        await wb.xlsx.write(res);
        res.end();
      } catch (error) {
        next(error);
      }
    }
  );

  app.post("/api/scan", (req: any, res: any) => {
    try {
      const result = (storage as any).recordScan({
        ticketCode: String(req.body.ticketCode || ""),
        deviceId: req.body.deviceId ? String(req.body.deviceId) : undefined,
        syncId: req.body.syncId ? String(req.body.syncId) : undefined,
        scannedAt: req.body.scannedAt ? Number(req.body.scannedAt) : undefined,
      });
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ message: error?.message || "Scan impossible." });
    }
  });

  // Synchronisation des scans effectues hors ligne
  app.post("/api/scan/sync", (req: any, res: any) => {
    try {
      const result = (storage as any).syncOfflineScans(
        String(req.body.deviceId || ""),
        Array.isArray(req.body.scans) ? req.body.scans : []
      );
      res.json({ results: result });
    } catch (error: any) {
      res.status(400).json({ message: error?.message || "Synchronisation impossible." });
    }
  });

  // Enregistrement d'un appareil de scan
  app.post("/api/scan/devices", (req: any, res: any) => {
    try {
      const result = (storage as any).registerScannerDevice(req.body);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ message: error?.message || "Enregistrement impossible." });
    }
  });


  // Export CSV des participants scannes
  app.get("/api/admin/export/scans", requireAdmin, (req: any, res: any) => {
    const scans: any[] = (storage as any).listScanLogs();
    const rows: string[][] = [["ticketCode", "participant", "departement", "dateScan", "statut"]];
    for (const s of scans) {
      const ticket: any = (storage as any).getTicketByCode(String(s.ticketCode || ""));
      rows.push([
        String(s.ticketCode || ""),
        String(ticket?.participantName ?? ticket?.fullName ?? ticket?.name ?? ""),
        String(ticket?.departmentName ?? ticket?.department ?? ""),
        s.scannedAt ? new Date(Number(s.scannedAt)).toISOString() : "",
        String(s.status ?? ""),
      ]);
    }
    const csv = rows
      .map((r) => r.map((v) => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(","))
      .join("\n")
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="participants-scannes.csv"');
    res.send("\uFEFF" + csv);
  });

  return httpServer;
}
