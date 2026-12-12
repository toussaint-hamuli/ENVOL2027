
import type { Express, Request, Response, NextFunction } from "express";
import express from "express";
import type { Server } from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import { z } from "zod";
import { storage } from "./storage";
import { seedIfEmpty } from "./seed";
import {
  insertAnnouncementSchema,
  insertActivitySchema,
  insertSuggestionSchema,
  insertWorkerSchema,
  insertContributionSchema,
} from "@shared/schema";

// ---------- Security ----------

const SECRET =
  process.env.APP_SECRET || crypto.randomBytes(32).toString("hex");

export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pw, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(pw: string, stored: string) {
  try {
    const [, salt, hash] = stored.split("$");
    if (!salt || !hash) return false;

    const test = crypto.scryptSync(pw, salt, 64);
    const expected = Buffer.from(hash, "hex");

    return (
      test.length === expected.length &&
      crypto.timingSafeEqual(test, expected)
    );
  } catch {
    return false;
  }
}

type AdminSession = {
  adminId: number;
  username: string;
  exp: number;
};

type WorkerSession = {
  workerId: number;
  nom: string;
  exp: number;
};

const sessions = new Map<string, AdminSession>();
const workerSessions = new Map<string, WorkerSession>();

const SESSION_TTL = 1000 * 60 * 60 * 8;

function bearerToken(req: Request) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}

function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const token = bearerToken(req);
  const session = token ? sessions.get(token) : undefined;

  if (!session || session.exp < Date.now()) {
    if (token) sessions.delete(token);
    return res.status(401).json({
      message: "Session expirée, reconnectez-vous.",
    });
  }

  (req as any).admin = session;
  next();
}

function requireWorker(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const token = bearerToken(req);
  const session = token ? workerSessions.get(token) : undefined;

  if (!session || session.exp < Date.now()) {
    if (token) workerSessions.delete(token);
    return res.status(401).json({
      message: "Session ouvrière expirée.",
    });
  }

  (req as any).worker = session;
  next();
}

const loginAttempts = new Map<
  string,
  { n: number; until: number }
>();

const UPLOAD_DIR = path.resolve(
  process.env.UPLOAD_DIR || "uploads"
);

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const zErr = (e: z.ZodError) => ({
  message: e.issues[0]?.message || "Données invalides",
  issues: e.issues,
});

const SUGG_WINDOW = 5 * 60 * 1000;
const suggLimiter = new Map<string, number>();

function clientKey(req: Request) {
  const id =
    String(req.headers["x-client-id"] || "") +
    "|" +
    String(req.headers["user-agent"] || "");

  return crypto
    .createHmac("sha256", SECRET)
    .update(id)
    .digest("hex");
}

// ---------- Captcha ----------

function makeCaptcha() {
  const a = 2 + Math.floor(Math.random() * 8);
  const b = 1 + Math.floor(Math.random() * 9);
  const exp = Date.now() + 10 * 60 * 1000;

  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(`${a + b}.${exp}`)
    .digest("hex");

  return {
    question: `Combien font ${a} + ${b} ?`,
    token: `${exp}.${sig}`,
  };
}

const usedCaptchas = new Set<string>();

function checkCaptcha(token: string, answer: string) {
  const [expStr, sig] = token.split(".");
  const exp = Number(expStr);

  if (!exp || exp < Date.now() || usedCaptchas.has(token)) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", SECRET)
    .update(`${answer.trim()}.${exp}`)
    .digest("hex");

  const ok =
    !!sig &&
    sig.length === expected.length &&
    crypto.timingSafeEqual(
      Buffer.from(sig),
      Buffer.from(expected)
    );

  if (ok) {
    usedCaptchas.add(token);
    setTimeout(
      () => usedCaptchas.delete(token),
      11 * 60 * 1000
    );
  }

  return ok;
}

// ---------- Routes ----------

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  seedIfEmpty(hashPassword);

  app.use(
    "/api/uploads",
    express.static(UPLOAD_DIR, {
      maxAge: "30d",
      immutable: true,
    })
  );

  // ---------- Public ----------

  app.get("/api/public/site", (_req, res) => {
    res.json({
      settings: storage.getSettings(),
      slides: storage.listSlides(),
    });
  });

  app.get("/api/public/announcements", (_req, res) => {
    res.json(storage.listAnnouncements(false));
  });

  app.get("/api/public/activities", (_req, res) => {
    res.json(storage.listActivities(false));
  });

  app.get("/api/public/suggestions", (_req, res) => {
    const list = storage
      .listSuggestions("approved")
      .map(({ status, ...s }) => s);

    res.json({
      items: list,
      total: list.length,
      goal: storage.getSettings().suggestionGoal || 100,
    });
  });

  app.get("/api/public/captcha", (_req, res) => {
    res.json(makeCaptcha());
  });

  app.post("/api/public/suggestions", (req, res) => {
    const parsed = insertSuggestionSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    const key = clientKey(req);
    const last = suggLimiter.get(key);

    if (last && Date.now() - last < SUGG_WINDOW) {
      const wait = Math.ceil(
        (SUGG_WINDOW - (Date.now() - last)) / 60000
      );

      return res.status(429).json({
        message: `Merci ! Patientez encore ${wait} min.`,
      });
    }

    if (
      !checkCaptcha(
        parsed.data.captchaToken,
        parsed.data.captchaAnswer
      )
    ) {
      return res.status(400).json({
        message: "Réponse anti-robot incorrecte ou expirée.",
      });
    }

    storage.createSuggestion(
      parsed.data.content,
      parsed.data.category
    );

    suggLimiter.set(key, Date.now());

    setTimeout(
      () => suggLimiter.delete(key),
      SUGG_WINDOW
    );

    res.status(201).json({ ok: true });
  });

  app.post("/api/public/suggestions/:id/like", (req, res) => {
    const delta = req.body?.undo ? -1 : 1;
    const suggestion = storage.likeSuggestion(
      Number(req.params.id),
      delta
    );

    if (!suggestion || suggestion.status !== "approved") {
      return res.status(404).json({
        message: "Suggestion introuvable",
      });
    }

    res.json({
      id: suggestion.id,
      likes: suggestion.likes,
    });
  });

  app.post("/api/public/workers", (req, res) => {
    const parsed = insertWorkerSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    storage.createWorker(parsed.data);

    res.status(201).json({
      ok: true,
      message:
        "Inscription reçue. Le compte doit être activé par l'administration.",
    });
  });

  app.post("/api/public/contributions", (req, res) => {
    const parsed = insertContributionSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    storage.createContribution(parsed.data);

    res.status(201).json({ ok: true });
  });

  // ---------- Admin authentication ----------

  app.post("/api/auth/login", (req, res) => {
    const { username = "", password = "" } = req.body || {};
    const key = String(username).toLowerCase();
    const attempt = loginAttempts.get(key);

    if (attempt && attempt.until > Date.now()) {
      return res.status(429).json({
        message: "Trop de tentatives. Réessayez dans 10 minutes.",
      });
    }

    const admin = storage.getAdminByUsername(String(username));

    if (
      !admin ||
      !verifyPassword(String(password), admin.passwordHash)
    ) {
      const n = (attempt?.n || 0) + 1;

      loginAttempts.set(key, {
        n,
        until:
          n >= 5 ? Date.now() + 10 * 60 * 1000 : 0,
      });

      return res.status(401).json({
        message: "Identifiant ou mot de passe incorrect.",
      });
    }

    loginAttempts.delete(key);

    const token = crypto.randomBytes(32).toString("hex");

    sessions.set(token, {
      adminId: admin.id,
      username: admin.username,
      exp: Date.now() + SESSION_TTL,
    });

    res.json({
      token,
      username: admin.username,
    });
  });

  app.post("/api/auth/logout", requireAdmin, (req, res) => {
    sessions.delete(bearerToken(req));
    res.json({ ok: true });
  });

  // ---------- Worker authentication ----------

  app.post("/api/ouvriers/connexion", (req, res) => {
    const telephone = String(req.body?.telephone || "").trim();
    const password = String(req.body?.motDePasse || "");
    const department = String(req.body?.departement || "");

    const key = `worker:${telephone}`;
    const attempt = loginAttempts.get(key);

    if (attempt && attempt.until > Date.now()) {
      return res.status(429).json({
        message: "Trop de tentatives. Réessayez plus tard.",
      });
    }

    const worker = storage.getWorkerByWhatsapp(telephone);

    if (
      !worker ||
      !worker.account_enabled ||
      !worker.password_hash ||
      !verifyPassword(password, worker.password_hash)
    ) {
      const n = (attempt?.n || 0) + 1;

      loginAttempts.set(key, {
        n,
        until:
          n >= 5 ? Date.now() + 10 * 60 * 1000 : 0,
      });

      return res.status(401).json({
        message:
          "Compte non activé ou identifiants incorrects.",
      });
    }

    const departments = storage.getWorkerDepartments(
      worker.id
    );

    const allowed = departments.some(
      (d) => d.name === department
    );

    if (!allowed) {
      return res.status(403).json({
        message:
          "Tu n'es pas autorisé à accéder à ce département.",
      });
    }

    loginAttempts.delete(key);

    const token = crypto.randomBytes(32).toString("hex");

    workerSessions.set(token, {
      workerId: worker.id,
      nom: worker.nom,
      exp: Date.now() + SESSION_TTL,
    });

    res.json({
      token,
      ouvrier: {
        id: worker.id,
        nom: worker.nom,
        departements: departments.map((d) => d.name),
        roles: departments.map((d) => ({
          name: d.name,
          role: d.role,
          chiefPosition: d.chiefPosition,
        })),
        isChef: departments.some((d) => d.role === "responsable"),
      },
    });
  });

  app.post(
    "/api/ouvriers/deconnexion",
    requireWorker,
    (req, res) => {
      workerSessions.delete(bearerToken(req));
      res.json({ ok: true });
    }
  );

  app.get(
    "/api/ouvriers/profil",
    requireWorker,
    (req, res) => {
      const session = (req as any).worker;

      const departments = storage.getWorkerDepartments(
        session.workerId
      );

      res.json({
        id: session.workerId,
        nom: session.nom,
        departements: departments,
      });
    }
  );

  // ---------- Admin protected routes ----------

  app.use("/api/admin", requireAdmin);
  app.get("/api/admin/departments", (_req, res) => {
  res.json(storage.listDepartments());
  });
  app.get("/api/admin/department-announcements", (_req, res) => {
  res.json(storage.listAllDepartmentAnnouncements());
  });
  app.get("/api/admin/stats", (_req, res) => {
    res.json(storage.stats());
  });

  app.post("/api/admin/password", (req, res) => {
    const { current = "", next = "" } = req.body || {};
    const session = (req as any).admin;

    const admin = storage.getAdminByUsername(
      session.username
    );

    if (
      !admin ||
      !verifyPassword(String(current), admin.passwordHash)
    ) {
      return res.status(400).json({
        message: "Mot de passe actuel incorrect.",
      });
    }

    if (String(next).length < 8) {
      return res.status(400).json({
        message: "8 caractères minimum.",
      });
    }

    storage.updateAdminPassword(
      admin.id,
      hashPassword(String(next))
    );

    res.json({ ok: true });
  });

  // ---------- Uploads ----------

  app.post("/api/admin/upload", (req, res) => {
    const { dataUrl } = req.body || {};

    const match =
      /^data:image\/(webp|jpeg|png);base64,(.+)$/.exec(
        String(dataUrl || "")
      );

    if (!match) {
      return res.status(400).json({
        message: "Format d'image non supporté.",
      });
    }

    const buffer = Buffer.from(match[2], "base64");

    if (buffer.length > 3 * 1024 * 1024) {
      return res.status(400).json({
        message: "Image trop lourde (3 Mo maximum).",
      });
    }

    const name =
      `${Date.now()}-${crypto.randomBytes(4).toString("hex")}.` +
      (match[1] === "jpeg" ? "jpg" : match[1]);

    fs.writeFileSync(path.join(UPLOAD_DIR, name), buffer);

    res.json({ url: `/api/uploads/${name}` });
  });

  // ---------- Settings ----------

  app.get("/api/admin/settings", (_req, res) => {
    res.json(storage.getSettings());
  });

  app.patch("/api/admin/settings", (req, res) => {
    const body = req.body || {};

    if (typeof body !== "object") {
      return res.status(400).json({
        message: "Données invalides.",
      });
    }

    res.json(storage.setSettings(body));
  });

  // ---------- Slides ----------

  app.get("/api/admin/slides", (_req, res) => {
    res.json(storage.listSlides());
  });

  app.post("/api/admin/slides", (req, res) => {
    const list = storage.listSlides();

    if (list.length >= 5) {
      return res.status(400).json({
        message: "Maximum 5 images dans le slider.",
      });
    }

    const image = String(req.body?.image || "");

    if (!image) {
      return res.status(400).json({
        message: "Image requise.",
      });
    }

    res.status(201).json(
      storage.addSlide(image, list.length)
    );
  });

  app.patch("/api/admin/slides/:id", (req, res) => {
    res.json(
      storage.updateSlide(
        Number(req.params.id),
        String(req.body?.image || "")
      )
    );
  });

  app.delete("/api/admin/slides/:id", (req, res) => {
    storage.deleteSlide(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------- Announcements ----------

  app.get("/api/admin/announcements", (_req, res) => {
    res.json(storage.listAnnouncements(true));
  });

  app.post("/api/admin/announcements", (req, res) => {
    const parsed = insertAnnouncementSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    res.status(201).json(
      storage.createAnnouncement(parsed.data)
    );
  });

  app.patch("/api/admin/announcements/:id", (req, res) => {
    const parsed = insertAnnouncementSchema
      .partial()
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    res.json(
      storage.updateAnnouncement(
        Number(req.params.id),
        parsed.data
      )
    );
  });

  app.delete("/api/admin/announcements/:id", (req, res) => {
    storage.deleteAnnouncement(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------- Activities ----------

  app.get("/api/admin/activities", (_req, res) => {
    res.json(storage.listActivities(true));
  });

  app.post("/api/admin/activities", (req, res) => {
    const parsed = insertActivitySchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    res.status(201).json(
      storage.createActivity(parsed.data)
    );
  });

  app.patch("/api/admin/activities/:id", (req, res) => {
    const parsed = insertActivitySchema
      .partial()
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    res.json(
      storage.updateActivity(
        Number(req.params.id),
        parsed.data
      )
    );
  });

  app.delete("/api/admin/activities/:id", (req, res) => {
    storage.deleteActivity(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------- Suggestions ----------

  app.get("/api/admin/suggestions", (_req, res) => {
    res.json(storage.listSuggestions());
  });

  app.patch("/api/admin/suggestions/:id", (req, res) => {
    const status = String(req.body?.status || "");

    if (
      !["pending", "approved", "rejected"].includes(status)
    ) {
      return res.status(400).json({
        message: "Statut invalide.",
      });
    }

    res.json(
      storage.setSuggestionStatus(
        Number(req.params.id),
        status
      )
    );
  });

  app.delete("/api/admin/suggestions/:id", (req, res) => {
    storage.deleteSuggestion(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------- Workers ----------

  app.get("/api/admin/workers", (_req, res) => {
    res.json(storage.listWorkers());
  });

  app.patch("/api/admin/workers/:id", (req, res) => {
    const status = String(req.body?.statut || "");

    if (
      !["nouveau", "contacte", "confirme"].includes(status)
    ) {
      return res.status(400).json({
        message: "Statut invalide.",
      });
    }

    res.json(
      storage.setWorkerStatus(
        Number(req.params.id),
        status
      )
    );
  });

  app.delete("/api/admin/workers/:id", (req, res) => {
    storage.deleteWorker(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------- Departments ----------

  app.get("/api/admin/departments", (_req, res) => {
    res.json(storage.listDepartments());
  });

  app.post("/api/admin/departments", (req, res) => {
    const name = String(req.body?.name || "").trim();
    const description = String(
      req.body?.description || ""
    ).trim();

    if (!name || name.length > 80) {
      return res.status(400).json({
        message: "Nom de département invalide.",
      });
    }

    try {
      storage.createDepartment(name, description);
      res.status(201).json({ ok: true });
    } catch {
      res.status(409).json({
        message: "Ce département existe déjà.",
      });
    }
  });

  app.post(
    "/api/admin/departments/:id/workers",
    (req, res) => {
      const workerId = Number(req.body?.workerId);
      const departmentId = Number(req.params.id);
      const role = String(req.body?.role || "ouvrier");
      const position = String(
        req.body?.chiefPosition || ""
      );

      if (
        !Number.isInteger(workerId) ||
        workerId <= 0 ||
        !Number.isInteger(departmentId) ||
        departmentId <= 0
      ) {
        return res.status(400).json({
          message: "Identifiants invalides.",
        });
      }

      if (
        !["ouvrier", "responsable"].includes(role)
      ) {
        return res.status(400).json({
          message: "Rôle invalide.",
        });
      }

      if (
        role === "responsable" &&
        !["principal", "adjoint1", "adjoint2"].includes(
          position
        )
      ) {
        return res.status(400).json({
          message: "Fonction de responsable invalide.",
        });
      }

      storage.assignWorkerToDepartment(
        workerId,
        departmentId,
        role,
        position
      );

      res.status(201).json({ ok: true });
    }
  );

  // ---------- Contributions ----------

  app.get("/api/admin/contributions", (_req, res) => {
    res.json(storage.listContributions());
  });

  app.delete("/api/admin/contributions/:id", (_req, res) => {
    storage.deleteContribution(Number(_req.params.id));
    res.json({ ok: true });
  });

  // ---------- Excel exports ----------
  const fmtDate = (t: number) =>
    new Date(t).toLocaleString("fr-FR", {
      timeZone: "Africa/Lubumbashi",
    });

  const safe = (value: string) =>
    /^[=+\-@]/.test(value) ? `'${value}` : value;

  async function sendXlsx(
    res: Response,
    filename: string,
    sheet: string,
    columns: {
      header: string;
      key: string;
      width: number;
    }[],
    rows: any[]
  ) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(sheet);

    worksheet.columns = columns;

    worksheet.getRow(1).font = {
      bold: true,
      color: { argb: "FFFFFFFF" },
    };

    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0A1931" },
    };

    rows.forEach((row) => {
      worksheet.addRow(
        Object.fromEntries(
          Object.entries(row).map(([key, value]) => [
            key,
            typeof value === "string"
              ? safe(value)
              : value,
          ])
        )
      );
    });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );
    TypeScript

import type { Express, Request, Response, NextFunction } from "express";
import express from "express";
import type { Server } from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import { z } from "zod";
import { storage } from "./storage";
import { seedIfEmpty } from "./seed";
import {
  insertAnnouncementSchema,
  insertActivitySchema,
  insertSuggestionSchema,
  insertWorkerSchema,
  insertContributionSchema,
} from "@shared/schema";

// ---------- Security ----------

const SECRET =
  process.env.APP_SECRET || crypto.randomBytes(32).toString("hex");

export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pw, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(pw: string, stored: string) {
  try {
    const [, salt, hash] = stored.split("$");
    if (!salt || !hash) return false;

    const test = crypto.scryptSync(pw, salt, 64);
    const expected = Buffer.from(hash, "hex");

    return (
      test.length === expected.length &&
      crypto.timingSafeEqual(test, expected)
    );
  } catch {
    return false;
  }
}

type AdminSession = {
  adminId: number;
  username: string;
  exp: number;
};

type WorkerSession = {
  workerId: number;
  nom: string;
  exp: number;
};

const sessions = new Map<string, AdminSession>();
const workerSessions = new Map<string, WorkerSession>();

const SESSION_TTL = 1000 * 60 * 60 * 8;

id)
    .digest("hex");
}

// ---------- Captcha ----------

function makeCaptcha() {
  const a = 2 + Math.floor(Math.random() * 8);
  const b = 1 + Math.floor(Math.random() * 9);
  const exp = Date.now() + 10 * 60 * 1000;

  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(`${a + b}.${exp}`)
    .digest("hex");

  return {
    question: `Combien font ${a} + ${b} ?`,
    token: `${exp}.${sig}`,
  };
}

const usedCaptchas = new Set<string>();

function checkCaptcha(token: string, answer: string) {
  const [expStr, sig] = token.split(".");
  const exp = Number(expStr);

  if (!exp || exp < Date.now() || usedCaptchas.has(token)) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", SECRET)
    .update(`${answer.trim()}.${exp}`)
    .digest("hex");

  const ok =
    !!sig &&
    sig.length === expected.length &&
    crypto.timingSafeEqual(
      Buffer.from(sig),
      Buffer.from(expected)
    );

  if (ok) {
    usedCaptchas.add(token);
    setTimeout(
      () => usedCaptchas.delete(token),
      11 * 60 * 1000
    );
  }

  return ok;
}

// ---------- Routes ----------

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  seedIfEmpty(hashPassword);

  app.use(
    "/api/uploads",
    express.static(UPLOAD_DIR, {
      maxAge: "30d",
      immutable: true,
    })
  );

  // ---------- Public ----------

  app.get("/api/public/site", (_req, res) => {
    res.json({
      settings: storage.getSettings(),
      slides: storage.listSlides(),
    });
  });

  app.get("/api/public/announcements", (_req, res) => {
    res.json(storage.listAnnouncements(false));
  });

  app.get("/api/public/activities", (_req, res) => {
    res.json(storage.listActivities(false));
  });

  app.get("/api/public/suggestions", (_req, res) => {
    const list = storage
      .listSuggestions("approved")
      .map(({ status, ...s }) => s);

    res.json({
      items: list,
      total: list.length,
      goal: storage.getSettings().suggestionGoal || 100,
    });
  });

  app.get("/api/public/captcha", (_req, res) => {
    res.json(makeCaptcha());
  });

  app.post("/api/public/suggestions", (req, res) => {
    const parsed = insertSuggestionSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    const key = clientKey(req);
    const last = suggLimiter.get(key);

    if (last && Date.now() - last < SUGG_WINDOW) {
      const wait = Math.ceil(
        (SUGG_WINDOW - (Date.now() - last)) / 60000
      );

      return res.status(429).json({
        message: `Merci ! Patientez encore ${wait} min.`,
      });
    }

    if (
      !checkCaptcha(
        parsed.data.captchaToken,
        parsed.data.captchaAnswer
      )
    ) {
      return res.status(400).json({
        message: "Réponse anti-robot incorrecte ou expirée.",
      });
    }

    storage.createSuggestion(
      parsed.data.content,
      parsed.data.category
    );

    suggLimiter.set(key, Date.now());

    setTimeout(
      () => suggLimiter.delete(key),
      SUGG_WINDOW
    );

    res.status(201).json({ ok: true });
  });

  app.post("/api/public/suggestions/:id/like", (req, res) => {
    const delta = req.body?.undo ? -1 : 1;
    const suggestion = storage.likeSuggestion(
      Number(req.params.id),
      delta
    );

    if (!suggestion || suggestion.status !== "approved") {
      return res.status(404).json({
        message: "Suggestion introuvable",
      });
    }

    res.json({
      id: suggestion.id,
      likes: suggestion.likes,
    });
  });

  app.post("/api/public/workers", (req, res) => {
    const parsed = insertWorkerSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    storage.createWorker(parsed.data);

    res.status(201).json({
      ok: true,
      message:
        "Inscription reçue. Le compte doit être activé par l'administration.",
    });
  });

  app.post("/api/public/contributions", (req, res) => {
    const parsed = insertContributionSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    storage.createContribution(parsed.data);

    res.status(201).json({ ok: true });
  });

  // ---------- Admin authentication ----------

  app.post("/api/auth/login", (req, res) => {
    const { username = "", password = "" } = req.body || {};
    const key = String(username).toLowerCase();
    const attempt = loginAttempts.get(key);

    if (attempt && attempt.until > Date.now()) {
      return res.status(429).json({
        message: "Trop de tentatives. Réessayez dans 10 minutes.",
      });
    }

    const admin = storage.getAdminByUsername(String(username));

    if (
      !admin ||
      !verifyPassword(String(password), admin.passwordHash)
    ) {
      const n = (attempt?.n || 0) + 1;

      loginAttempts.set(key, {
        n,
        until:
          n >= 5 ? Date.now() + 10 * 60 * 1000 : 0,
      });

      return res.status(401).json({
        message: "Identifiant ou mot de passe incorrect.",
      });
    }

    loginAttempts.delete(key);

    const token = crypto.randomBytes(32).toString("hex");

    sessions.set(token, {
      adminId: admin.id,
      username: admin.username,
      exp: Date.now() + SESSION_TTL,
    });

    res.json({
      token,
      username: admin.username,
    });
  });

  app.post("/api/auth/logout", requireAdmin, (req, res) => {
    sessions.delete(bearerToken(req));
    res.json({ ok: true });
  });
  
  // ---------- Worker authentication ----------

  app.post("/api/ouvriers/connexion", (req, res) => {
    const telephone = String(req.body?.telephone || "").trim();
    const password = String(req.body?.motDePasse || "");
    const department = String(req.body?.departement || "");

    const key = `worker:${telephone}`;
    const attempt = loginAttempts.get(key);

    if (attempt && attempt.until > Date.now()) {
      return res.status(429).json({
        message: "Trop de tentatives. Réessayez plus tard.",
      });
    }

    const worker = storage.getWorkerByWhatsapp(telephone);

    if (
      !worker ||
      !worker.account_enabled ||
      !worker.password_hash ||
      !verifyPassword(password, worker.password_hash)
    ) {
      const n = (attempt?.n || 0) + 1;

      loginAttempts.set(key, {
        n,
        until:
          n >= 5 ? Date.now() + 10 * 60 * 1000 : 0,
      });

      return res.status(401).json({
        message:
          "Compte non activé ou identifiants incorrects.",
      });
    }

    const departments = storage.getWorkerDepartments(
      worker.id
    );

    const allowed = departments.some(
      (d) => d.name === department
    );

    if (!allowed) {
      return res.status(403).json({
        message:
          "Tu n'es pas autorisé à accéder à ce département.",
      });
    }

    loginAttempts.delete(key);

    const token = crypto.randomBytes(32).toString("hex");

    workerSessions.set(token, {
      workerId: worker.id,
      nom: worker.nom,
      exp: Date.now() + SESSION_TTL,
    });

    res.json({
      token,
      ouvrier: {
        id: worker.id,
        nom: worker.nom,
        departements: departments.map((d) => d.name),
        roles: departments.map((d) => ({
          name: d.name,
          role: d.role,
          chiefPosition: d.chiefPosition,
        })),
        isChef: departments.some((d) => d.role === "responsable"),
      },
    });
  });

  app.post(
    "/api/ouvriers/deconnexion",
    requireWorker,
    (req, res) => {
      workerSessions.delete(bearerToken(req));
      res.json({ ok: true });
    }
  );

  app.get(
    "/api/ouvriers/profil",
    requireWorker,
    (req, res) => {
      const session = (req as any).worker;

      const departments = storage.getWorkerDepartments(
        session.workerId
      );

      res.json({
        id: session.workerId,
        nom: session.nom,
        departements: departments,
      });
    }
  );
  
  // Annonces accessibles à l'ouvrier
  app.get(
    "/api/ouvriers/annonces",
    requireWorker,
    (req, res) => {
      const session = (req as any).worker;

      const annonces = storage.listDepartmentAnnouncements(
        session.workerId
      );

      res.json(annonces);
    }
  );
  
  // Consulter les messages de tous les ouvriers
  app.get(
    "/api/ouvriers/messages",
    requireWorker,
    (_req, res) => {
      const messages = storage.listWorkerMessages(100);
      res.json(messages.reverse());
    }
  );

  // Envoyer un message dans la discussion générale
  app.post(
    "/api/ouvriers/messages",
    requireWorker,
    (req, res) => {
      const session = (req as any).worker;
      const message = String(req.body?.message || "").trim();

      if (!message) {
        return res.status(400).json({
          message: "Le message ne peut pas être vide."
        });
      }

      if (message.length > 2000) {
        return res.status(400).json({
          message: "Le message ne doit pas dépasser 2000 caractères."
        });
      }

      storage.addWorkerMessage(
        session.workerId,
        message
      );

      return res.status(201).json({
        ok: true,
        message: "Message envoyé."
      });
    }
  );

  // Publication d'une annonce par un responsable de département
  app.post(
    "/api/ouvriers/annonces",
    requireWorker,
    (req, res) => {
      const session = (req as any).worker;

      const departmentId = Number(req.body?.departmentId);
      const title = String(req.body?.title || "").trim();
      const content = String(req.body?.content || "").trim();

      if (
        !Number.isInteger(departmentId) ||
        departmentId <= 0 ||
        !title ||
        !content
      ) {
        return res.status(400).json({
          message: "Informations invalides."
        });
      }

      if (title.length > 120 || content.length > 5000) {
        return res.status(400).json({
          message: "Le titre ou le contenu est trop long."
        });
      }

      const departments = storage.getWorkerDepartments(
        session.workerId
      );

      const membership = departments.find(
        (d: any) => d.id === departmentId
      );

      if (
        !membership ||
        membership.role !== "responsable" ||
        !["principal", "adjoint"].includes(
          membership.chief_position
        )
      ) {
        return res.status(403).json({
          message: "Tu n'es pas autorisé à publier dans ce département."
        });
      }

      storage.createDepartmentAnnouncement(
        departmentId,
        title,
        content,
        session.nom
      );

      return res.status(201).json({
        ok: true,
        message: "Annonce publiée."
      });
    }
  );


  // ---------- Admin protected routes ----------

  app.use("/api/admin", requireAdmin);
  
  // Consulter toutes les annonces des départements
  app.get(
    "/api/admin/department-announcements",
    (_req, res) => {
      const annonces = storage.listAllDepartmentAnnouncements();
      res.json(annonces);
    }
  );

  // Publier une annonce générale ou départementale
  app.post(
    "/api/admin/department-announcements",
    (req, res) => {
      const rawDepartmentId = req.body?.departmentId;

      const departmentId =
        rawDepartmentId === null ||
        rawDepartmentId === undefined ||
        rawDepartmentId === ""
          ? null
          : Number(rawDepartmentId);

      const title = String(req.body?.title || "").trim();
      const content = String(req.body?.content || "").trim();

      if (
        (departmentId !== null &&
          (!Number.isInteger(departmentId) || departmentId <= 0)) ||
        !title ||
        !content
      ) {
        return res.status(400).json({
          message: "Informations invalides."
        });
      }

      if (title.length > 120 || content.length > 5000) {
        return res.status(400).json({
          message: "Le titre ou le contenu est trop long."
        });
      }

      try {
        storage.createDepartmentAnnouncement(
          departmentId,
          title,
          content,
          "Administration"
        );

        return res.status(201).json({
          ok: true,
          message: "Annonce publiée."
        });
      } catch (error) {
        return res.status(400).json({
          message: "Impossible de publier cette annonce."
        });
      }
    }
  );

  app.get("/api/admin/stats", (_req, res) => {
    res.json(storage.stats());
  });

  app.post("/api/admin/password", (req, res) => {
    const { current = "", next = "" } = req.body || {};
    const session = (req as any).admin;

    const admin = storage.getAdminByUsername(
      session.username
    );

    if (
      !admin ||
      !verifyPassword(String(current), admin.passwordHash)
    ) {
      return res.status(400).json({
        message: "Mot de passe actuel incorrect.",
      });
    }

    if (String(next).length < 8) {
      return res.status(400).json({
        message: "8 caractères minimum.",
      });
    }

    storage.updateAdminPassword(
      admin.id,
      hashPassword(String(next))
    );

    res.json({ ok: true });
  });

  // ---------- Uploads ----------

  app.post("/api/admin/upload", (req, res) => {
    const { dataUrl } = req.body || {};

    const match =
      /^data:image\/(webp|jpeg|png);base64,(.+)$/.exec(
        String(dataUrl || "")
      );

    if (!match) {
      return res.status(400).json({
        message: "Format d'image non supporté.",
      });
    }

    const buffer = Buffer.from(match[2], "base64");

    if (buffer.length > 3 * 1024 * 1024) {
      return res.status(400).json({
        message: "Image trop lourde (3 Mo maximum).",
      });
    }

    const name =
      `${Date.now()}-${crypto.randomBytes(4).toString("hex")}.` +
      (match[1] === "jpeg" ? "jpg" : match[1]);

    fs.writeFileSync(path.join(UPLOAD_DIR, name), buffer);

    res.json({ url: `/api/uploads/${name}` });
  });

  // ---------- Settings ----------

  app.get("/api/admin/settings", (_req, res) => {
    res.json(storage.getSettings());
  });

  app.patch("/api/admin/settings", (req, res) => {
    const body = req.body || {};

    if (typeof body !== "object") {
      return res.status(400).json({
        message: "Données invalides.",
      });
    }

    res.json(storage.setSettings(body));
  });

  // ---------- Slides ----------

  app.get("/api/admin/slides", (_req, res) => {
    res.json(storage.listSlides());
  });

  app.post("/api/admin/slides", (req, res) => {
    const list = storage.listSlides();

    if (list.length >= 5) {
      return res.status(400).json({
        message: "Maximum 5 images dans le slider.",
      });
    }

    const image = String(req.body?.image || "");

    if (!image) {
      return res.status(400).json({
        message: "Image requise.",
      });
    }

    res.status(201).json(
      storage.addSlide(image, list.length)
    );
  });

  app.patch("/api/admin/slides/:id", (req, res) => {
    res.json(
      storage.updateSlide(
        Number(req.params.id),
        String(req.body?.image || "")
      )
    );
  });

  app.delete("/api/admin/slides/:id", (req, res) => {
    storage.deleteSlide(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------- Announcements ----------

  app.get("/api/admin/announcements", (_req, res) => {
    res.json(storage.listAnnouncements(true));
  });

  app.post("/api/admin/announcements", (req, res) => {
    const parsed = insertAnnouncementSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    res.status(201).json(
      storage.createAnnouncement(parsed.data)
    );
  });

  app.patch("/api/admin/announcements/:id", (req, res) => {
    const parsed = insertAnnouncementSchema
      .partial()
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    res.json(
      storage.updateAnnouncement(
        Number(req.params.id),
        parsed.data
      )
    );
  });

  app.delete("/api/admin/announcements/:id", (req, res) => {
    storage.deleteAnnouncement(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------- Activities ----------

  app.get("/api/admin/activities", (_req, res) => {
    res.json(storage.listActivities(true));
  });

  app.post("/api/admin/activities", (req, res) => {
    const parsed = insertActivitySchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    res.status(201).json(
      storage.createActivity(parsed.data)
    );
  });

  app.patch("/api/admin/activities/:id", (req, res) => {
    const parsed = insertActivitySchema
      .partial()
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json(zErr(parsed.error));
    }

    res.json(
      storage.updateActivity(
        Number(req.params.id),
        parsed.data
      )
    );
  });

  app.delete("/api/admin/activities/:id", (req, res) => {
    storage.deleteActivity(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------- Suggestions ----------

  app.get("/api/admin/suggestions", (_req, res) => {
    res.json(storage.listSuggestions());
  });

  app.patch("/api/admin/suggestions/:id", (req, res) => {
    const status = String(req.body?.status || "");

    if (
      !["pending", "approved", "rejected"].includes(status)
    ) {
      return res.status(400).json({
        message: "Statut invalide.",
      });
    }

    res.json(
      storage.setSuggestionStatus(
        Number(req.params.id),
        status
      )
    );
  });

  app.delete("/api/admin/suggestions/:id", (req, res) => {
    storage.deleteSuggestion(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------- Workers ----------

  app.get("/api/admin/workers", (_req, res) => {
    res.json(storage.listWorkers());
  });
  
app.post(
  "/api/admin/workers/:id/activate",
  (req, res) => {
    const id = Number(req.params.id);
    const password = String(req.body?.motDePasse || "");

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Identifiant ouvrier invalide.",
      });
    }

    if (password.length < 10) {
      return res.status(400).json({
        message: "Le mot de passe doit contenir au moins 10 caractères.",
      });
    }

    const worker = storage.listWorkers().find(
      (w) => w.id === id
    );

    if (!worker) {
      return res.status(404).json({
        message: "Ouvrier introuvable.",
      });
    }

    const passwordHash = hashPassword(password);

    const result = storage.setWorkerPassword(
      id,
      passwordHash
    );

    if (result.changes !== 1) {
      return res.status(500).json({
        message: "Impossible d'activer ce compte.",
      });
    }

    return res.json({
      ok: true,
      message: "Compte ouvrier activé.",
    });
  }
);


  app.patch("/api/admin/workers/:id", (req, res) => {
    const status = String(req.body?.statut || "");

    if (
      !["nouveau", "contacte", "confirme"].includes(status)
    ) {
      return res.status(400).json({
        message: "Statut invalide.",
      });
    }

    res.json(
      storage.setWorkerStatus(
        Number(req.params.id),
        status
      )
    );
  });

  app.delete("/api/admin/workers/:id", (req, res) => {
    storage.deleteWorker(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------- Departments ----------

  app.post("/api/admin/departments", (req, res) => {
    const name = String(req.body?.name || "").trim();
    const description = String(
      req.body?.description || ""
    ).trim();

    if (!name || name.length > 80) {
      return res.status(400).json({
        message: "Nom de département invalide.",
      });
    }

    try {
      storage.createDepartment(name, description);
      res.status(201).json({ ok: true });
    } catch {
      res.status(409).json({
        message: "Ce département existe déjà.",
      });
    }
  });

  
  app.post(
    "/api/admin/departments/:id/workers",
    (req, res) => {
      const workerId = Number(req.body?.workerId);
      const departmentId = Number(req.params.id);
      const role = String(req.body?.role || "ouvrier");
      const requestedPosition = String(
        req.body?.chiefPosition || ""
      );
  
      if (
        !Number.isInteger(workerId) ||
        workerId <= 0 ||
        !Number.isInteger(departmentId) ||
        departmentId <= 0
      ) {
        return res.status(400).json({
          message: "Identifiants invalides.",
        });
      }
  
      if (!["ouvrier", "responsable"].includes(role)) {
        return res.status(400).json({
          message: "Rôle invalide.",
        });
      }
  
      let position = "";
  
      if (role === "responsable") {
        if (
          !["principal", "adjoint1", "adjoint2"].includes(
            requestedPosition
          )
        ) {
          return res.status(400).json({
            message: "Fonction de responsable invalide.",
          });
        }
  
        position =
          requestedPosition === "principal"
            ? "principal"
            : "adjoint";
      }
  
      try {
        const result = storage.assignWorkerToDepartment(
          workerId,
          departmentId,
          role,
          position
        );
  
        if (result.changes !== 1) {
          return res.status(400).json({
            message: "Affectation impossible.",
          });
        }
  
        return res.status(201).json({
          ok: true,
          message: "Ouvrier affecté au département.",
        });
      } catch (error) {
        return res.status(409).json({
          message:
            error instanceof Error
              ? error.message
              : "Impossible d'effectuer cette affectation.",
        });
      }
    }
  );


  // ---------- Contributions ----------

  app.get("/api/admin/contributions", (_req, res) => {
    res.json(storage.listContributions());
  });

  app.delete("/api/admin/contributions/:id", (_req, res) => {
    storage.deleteContribution(Number(_req.params.id));
    res.json({ ok: true });
  });

  // ---------- Excel exports ----------

  const fmtDate = (t: number) =>
    new Date(t).toLocaleString("fr-FR", {
      timeZone: "Africa/Lubumbashi",
    });

  const safe = (value: string) =>
    /^[=+\-@]/.test(value) ? `'${value}` : value;

  async function sendXlsx(
    res: Response,
    filename: string,
    sheet: string,
    columns: {
      header: string;
      key: string;
      width: number;
    }[],
    rows: any[]
  ) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(sheet);

    worksheet.columns = columns;

    worksheet.getRow(1).font = {
      bold: true,
      color: { argb: "FFFFFFFF" },
    };

    worksheet.getRow(1).fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF0A1931" },
};

rows.forEach((row) => {
  worksheet.addRow(
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => [
        key,
        typeof value === "string" ?
        safe(value) :
        value,
      ])
    )
  );
});

res.setHeader(
  "Content-Type",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
);

res.setHeader(
  "Content-Disposition",
  `attachment; filename="${filename}"`
);

await workbook.xlsx.write(res);
res.end();
}
app.get(
    "/api/admin/export/workers",
    async (req, res) => {
      const department =
        typeof req.query.departement === "string"
          ? req.query.departement
          : "";

      const statusLabel: Record<string, string> = {
        nouveau: "Nouveau",
        contacte: "Contacté",
        confirme: "Confirmé",
      };

      const rows = storage
        .listWorkers()
        .filter(
          (worker) =>
            !department ||
            worker.departement === department
        )
        .map((worker) => ({
          date: fmtDate(worker.createdAt),
          nom: worker.nom,
          whatsapp: worker.whatsapp,
          age: worker.age,
          eglise: worker.eglise,
          departement: worker.departement,
          disponibilite: worker.disponibilite,
          motivation: worker.motivation,
          statut:
            statusLabel[worker.statut] || worker.statut,
        }));
      await sendXlsx(
        res,
        `ouvriers-envol${department ? "-" + department : ""}.xlsx`,
        "Ouvriers",
        [
          { header: "Date", key: "date", width: 20 },
          { header: "Nom complet", key: "nom", width: 26 },
          { header: "WhatsApp", key: "whatsapp", width: 18 },
          { header: "Âge", key: "age", width: 6 },
          { header: "Église d'origine", key: "eglise", width: 24 },
          { header: "Département", key: "departement", width: 16 },
          { header: "Disponibilité", key: "disponibilite", width: 24 },
          { header: "Motivation", key: "motivation", width: 40 },
          { header: "Statut", key: "statut", width: 12 },
        ],
        rows
      );
    }
  );

  app.get(
    "/api/admin/export/contributions",
    async (_req, res) => {
      const rows = storage
        .listContributions()
        .map((contribution) => ({
          date: fmtDate(contribution.createdAt),
          nom: contribution.nom,
          whatsapp: contribution.whatsapp,
          type: contribution.type,
          montant: contribution.montant,
          details: contribution.details,
        }));
      await sendXlsx(
        res,
        "contributions-envol.xlsx",
        "Contributions",
        [
          { header: "Date", key: "date", width: 20 },
          { header: "Nom", key: "nom", width: 26 },
          { header: "WhatsApp", key: "whatsapp", width: 18 },
          { header: "Type", key: "type", width: 14 },
          { header: "Montant (info)", key: "montant", width: 16 },
          { header: "Détails", key: "details", width: 44 },
        ],
        rows
      );
    }
  );

  return httpServer;
  
}