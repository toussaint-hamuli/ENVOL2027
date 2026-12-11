import {
  pgTable,
  serial,
  text,
  integer,
  bigint,
  boolean,
  primaryKey,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

import {
  DEPARTEMENTS,
  CONTRIB_TYPES,
  SUGG_CATS,
  ACT_CATS,
  WA_REGEX,
} from "./constants";

export { DEPARTEMENTS, CONTRIB_TYPES, SUGG_CATS, ACT_CATS };

const createdAt = (name = "created_at") =>
  bigint(name, { mode: "number" }).notNull();

export const admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const publications = pgTable("publications", {
  id: serial("id").primaryKey(),
  title: text("title").notNull().default(""),
  content: text("content").notNull().default(""),
  mediaType: text("media_type").notNull().default("image"),
  mediaUrl: text("media_url").notNull().default(""),
  position: integer("position").notNull().default(0),
  published: boolean("published").notNull().default(true),
  createdAt: createdAt(),
});

export const publicationLikes = pgTable(
  "publication_likes",
  {
    publicationId: integer("publication_id")
      .notNull()
      .references(() => publications.id, { onDelete: "cascade" }),
    visitorId: text("visitor_id").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({
      columns: [table.publicationId, table.visitorId],
    }),
  ]
);

export const publicationComments = pgTable("publication_comments", {
  id: serial("id").primaryKey(),
  publicationId: integer("publication_id")
    .notNull()
    .references(() => publications.id, { onDelete: "cascade" }),
  visitorId: text("visitor_id").notNull(),
  name: text("name").notNull(),
  content: text("content").notNull(),
  createdAt: createdAt(),
});

export const slides = pgTable("slides", {
  id: serial("id").primaryKey(),
  image: text("image").notNull(),
  position: integer("position").notNull().default(0),
});

export const announcements = pgTable("announcements", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  date: text("date").notNull(),
  endDate: text("end_date"),
  lieu: text("lieu").notNull().default(""),
  tag: text("tag").notNull().default("Général"),
  description: text("description").notNull().default(""),
  image: text("image").notNull().default(""),
  published: boolean("published").notNull().default(true),
  featured: boolean("featured").notNull().default(false),
  activityId: integer("activity_id").references(() => activities.id, {
    onDelete: "set null",
  }),
  registrationOpen: boolean("registration_open").notNull().default(false),
  isPaid: boolean("is_paid").notNull().default(false),
  price: text("price").notNull().default(""),
  paymentInstructions: text("payment_instructions").notNull().default(""),
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  date: text("date").notNull().default(""),
  lieu: text("lieu").notNull().default(""),
  image: text("image").notNull().default(""),
  fbPhotos: text("fb_photos").notNull().default(""),
  fbVideos: text("fb_videos").notNull().default(""),
  instagramUrl: text("instagram_url").notNull().default(""),
  tiktokUrl: text("tiktok_url").notNull().default(""),
  schedule: text("schedule").notNull().default(""),
  theme: text("theme").notNull().default(""),
  speakers: text("speakers").notNull().default(""),
  programUrl: text("program_url").notNull().default(""),
  gallery: text("gallery").notNull().default("[]"),
  upcoming: boolean("upcoming").notNull().default(false),
  published: boolean("published").notNull().default(true),
});

export const suggestions = pgTable("suggestions", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  category: text("category").notNull().default("Autre"),
  status: text("status").notNull().default("pending"),
  likes: integer("likes").notNull().default(0),
  createdAt: createdAt(),
});

export const workers = pgTable("workers", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  whatsapp: text("whatsapp").notNull(),
  age: text("age").notNull().default(""),
  eglise: text("eglise").notNull().default(""),
  departement: text("departement").notNull(),
  disponibilite: text("disponibilite").notNull().default(""),
  motivation: text("motivation").notNull().default(""),
  statut: text("statut").notNull().default("nouveau"),
  createdAt: createdAt(),
  passwordHash: text("password_hash"),
  accountEnabled: boolean("account_enabled").notNull().default(false),
});

export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description").notNull().default(""),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const workerDepartments = pgTable("worker_departments", {
  id: serial("id").primaryKey(),
  workerId: integer("worker_id")
    .notNull()
    .references(() => workers.id, { onDelete: "cascade" }),
  departmentId: integer("department_id")
    .notNull()
    .references(() => departments.id, { onDelete: "cascade" }),
  role: text("role").notNull().default("ouvrier"),
  chiefPosition: text("chief_position").notNull().default(""),
});

export const departmentAnnouncements = pgTable("department_announcements", {
  id: serial("id").primaryKey(),
  departmentId: integer("department_id").references(() => departments.id, {
    onDelete: "cascade",
  }),
  title: text("title").notNull(),
  content: text("content").notNull(),
  author: text("author").notNull(),
  published: boolean("published").notNull().default(true),
  createdAt: createdAt(),
});

export const workerMessages = pgTable("worker_messages", {
  id: serial("id").primaryKey(),
  workerId: integer("worker_id")
    .notNull()
    .references(() => workers.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  status: text("status").notNull().default("visible"),
  createdAt: createdAt(),
});

export const contributions = pgTable("contributions", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  whatsapp: text("whatsapp").notNull(),
  type: text("type").notNull(),
  details: text("details").notNull().default(""),
  montant: text("montant").notNull().default(""),
  createdAt: createdAt(),
});

export const participants = pgTable(
  "participants",
  {
    id: serial("id").primaryKey(),
    nom: text("nom").notNull(),
    postnom: text("postnom").notNull(),
    prenom: text("prenom").notNull(),
    quartier: text("quartier").notNull(),
    eglise: text("eglise").notNull().default(""),
    telephone: text("telephone").notNull(),
    dedupeKey: text("dedupe_key").notNull().unique(),
    createdAt: createdAt(),
  },
);

export const ticketAccounts = pgTable(
  "ticket_accounts",
  {
    id: serial("id").primaryKey(),
    telephone: text("telephone").notNull().unique(),
    codeHash: text("code_hash").notNull(),
    createdAt: createdAt(),
  },
);

export const registrations = pgTable(
  "registrations",
  {
    id: serial("id").primaryKey(),
    participantId: integer("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    activityId: integer("activity_id")
      .references(() => activities.id, { onDelete: "cascade" }),
    announcementId: integer("announcement_id")
      .references(() => announcements.id, { onDelete: "cascade" }),
    ticketCode: text("ticket_code").notNull().unique(),
    qrToken: text("qr_token").notNull().unique(),
    status: text("status").notNull().default("valid"),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("registrations_participant_activity_unique").on(
      table.participantId,
      table.activityId
    ),
    uniqueIndex("registrations_participant_announcement_unique").on(
      table.participantId,
      table.announcementId
    ),
  ]
);

export const attendance = pgTable(
  "attendance",
  {
    id: serial("id").primaryKey(),
    registrationId: integer("registration_id")
      .notNull()
      .references(() => registrations.id, { onDelete: "cascade" }),
    scannedAt: bigint("scanned_at", { mode: "number" }).notNull(),
    deviceId: text("device_id").notNull(),
    syncId: text("sync_id").notNull().unique(),
    source: text("source").notNull().default("online"),
    dayNumber: integer("day_number").notNull().default(1),
  },
  (table) => [
    uniqueIndex("attendance_registration_day_unique").on(table.registrationId, table.dayNumber),
  ]
);

export const scannerDevices = pgTable("scanner_devices", {
  id: serial("id").primaryKey(),
  deviceId: text("device_id").notNull().unique(),
  name: text("name").notNull(),
  department: text("department").notNull().default("Protocole"),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
  lastSyncAt: bigint("last_sync_at", { mode: "number" }),
});

export const scanLogs = pgTable("scan_logs", {
  id: serial("id").primaryKey(),
  registrationId: integer("registration_id").references(() => registrations.id, {
    onDelete: "set null",
  }),
  ticketCode: text("ticket_code").notNull(),
  deviceId: text("device_id").notNull(),
  result: text("result").notNull(),
  scannedAt: bigint("scanned_at", { mode: "number" }).notNull(),
  syncId: text("sync_id").notNull().unique(),
});

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  workerId: integer("worker_id")
    .notNull()
    .references(() => workers.id, { onDelete: "cascade" }),
  nom: text("nom").notNull(),
  content: text("content").notNull(),
  createdAt: text("created_at").notNull(),
});

const opt = (n: number) => z.string().max(n).default("");

const optUrl = z.string()
  .max(400)
  .refine(
    (v) => v === "" || /^https?:\/\//.test(v),
    "Lien invalide (doit commencer par https://)"
  )
  .default("");

const waRegex = WA_REGEX;

export const insertPublicationSchema = createInsertSchema(publications, {
  title: z.string().trim().max(160).default(""),
  content: z.string().trim().max(2000).default(""),
  mediaType: z.enum(["image", "video"]).default("image"),
  mediaUrl: optUrl,
  position: z.number().int().min(0).max(999).default(0),
  published: z.boolean().default(true),
}).omit({ id: true, createdAt: true });

export type Publication = typeof publications.$inferSelect;
export type InsertPublication = z.infer<typeof insertPublicationSchema>;

export const insertAnnouncementSchema = createInsertSchema(announcements, {
  title: z.string().trim().min(3, "Titre trop court").max(140),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date de fin invalide").nullable().optional(),
  lieu: opt(140),
  tag: z.string().max(40).default("Général"),
  description: opt(1200),
  image: opt(300),
  published: z.boolean().default(true),
  activityId: z.number().int().positive().nullable().optional(),
  registrationOpen: z.boolean().default(false),
  isPaid: z.boolean().default(false),
  price: opt(40),
  paymentInstructions: opt(600),
}).omit({ id: true });

export const insertActivitySchema = createInsertSchema(activities, {
  title: z.string().trim().min(3, "Titre trop court").max(140),
  category: z.enum([
    "formation",
    "culte",
    "conference",
    "banquet",
    "sortie",
    "evangelisation",
    "autre",
    "speciale",
  ]),
  description: opt(2000),
  date: opt(20),
  lieu: opt(140),
  image: opt(300),
  fbPhotos: optUrl,
  fbVideos: optUrl,
  programUrl: optUrl,
  schedule: opt(120),
  theme: opt(200),
  speakers: opt(300),
  gallery: z.string().max(2000).default("[]"),
  upcoming: z.boolean().default(false),
  published: z.boolean().default(true),
}).omit({ id: true });

export const insertSuggestionSchema = z.object({
  content: z.string()
    .trim()
    .min(10, "Votre suggestion est trop courte (10 caractères min.)")
    .max(800, "800 caractères maximum"),
  category: z.enum(SUGG_CATS).default("Autre"),
  anonymousConfirm: z.literal(true, {
    message: "Veuillez confirmer l'anonymat",
  }),
  captchaToken: z.string(),
  captchaAnswer: z.string()
    .trim()
    .min(1, "Répondez à la question anti-robot"),
});

export const insertWorkerSchema = createInsertSchema(workers, {
  nom: z.string().trim().min(3, "Nom complet requis").max(80),
  whatsapp: z.string()
    .trim()
    .regex(waRegex, "Numéro WhatsApp invalide (ex : +243 970 000 000)"),
  age: z.string()
    .regex(/^\d{0,3}$/, "Âge invalide")
    .default(""),
  eglise: opt(100),
  departement: z.enum(DEPARTEMENTS, {
    message: "Choisissez un département",
  }),
  disponibilite: opt(120),
  motivation: opt(500),
}).omit({
  id: true,
  statut: true,
  createdAt: true,
  passwordHash: true,
  accountEnabled: true,
});

export const insertContributionSchema = createInsertSchema(contributions, {
  nom: z.string().trim().min(2, "Nom requis").max(80),
  whatsapp: z.string()
    .trim()
    .regex(waRegex, "Numéro WhatsApp invalide (ex : +243 970 000 000)"),
  type: z.enum(CONTRIB_TYPES, {
    message: "Choisissez un type",
  }),
  details: opt(600),
  montant: opt(40),
}).omit({
  id: true,
  createdAt: true,
});

export const insertDepartmentSchema = createInsertSchema(departments, {
  name: z.string().trim().min(2).max(80),
  description: opt(500),
}).omit({
  id: true,
  createdAt: true,
});

export const insertDepartmentAnnouncementSchema = createInsertSchema(
  departmentAnnouncements,
  {
    title: z.string().trim().min(3).max(140),
    content: z.string().trim().min(5).max(2000),
    author: z.string().trim().min(1).max(120),
  }
).omit({
  id: true,
  createdAt: true,
});

export const insertWorkerMessageSchema = createInsertSchema(workerMessages, {
  content: z.string().trim().min(1).max(2000),
}).omit({
  id: true,
  workerId: true,
  status: true,
  createdAt: true,
});

export const insertParticipantSchema = createInsertSchema(participants, {
  nom: z.string().trim().min(2).max(80),
  postnom: z.string().trim().min(2).max(80),
  prenom: z.string().trim().min(2).max(80),
  quartier: z.string().trim().min(2).max(120),
  eglise: opt(120),
  telephone: z.string().trim().refine((v) => v === "" || (v.length >= 8 && v.length <= 30), { message: "Téléphone invalide : 8 à 30 caractères." }).default(""),
}).omit({
  id: true,
  createdAt: true,
  dedupeKey: true,
});

export const insertRegistrationSchema = createInsertSchema(registrations)
  .omit({
    id: true,
    ticketCode: true,
    qrToken: true,
    createdAt: true,
  });

export const insertAttendanceSchema = createInsertSchema(attendance)
  .omit({
    id: true,
  });

export const insertScannerDeviceSchema = createInsertSchema(scannerDevices, {
  deviceId: z.string().trim().min(6).max(120),
  name: z.string().trim().min(2).max(100),
  department: opt(80),
}).omit({
  id: true,
  createdAt: true,
  lastSyncAt: true,
});

export const offlineScanSchema = z.object({
  deviceId: z.string().trim().min(6).max(120),
  scans: z
    .array(
      z.object({
        ticketCode: z.string().trim().min(6).max(120),
        scannedAt: z.number().int().positive(),
        syncId: z.string().trim().min(6).max(120),
      })
    )
    .min(1)
    .max(1000),
});

export type Admin = typeof admins.$inferSelect;
export type Slide = typeof slides.$inferSelect;
export type Announcement = typeof announcements.$inferSelect;
export type InsertAnnouncement = z.infer<typeof insertAnnouncementSchema>;
export type Activity = typeof activities.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type Suggestion = typeof suggestions.$inferSelect;
export type InsertSuggestion = z.infer<typeof insertSuggestionSchema>;
export type Worker = typeof workers.$inferSelect;
export type InsertWorker = z.infer<typeof insertWorkerSchema>;
export type Department = typeof departments.$inferSelect;
export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;
export type WorkerDepartment = typeof workerDepartments.$inferSelect;
export type DepartmentAnnouncement = typeof departmentAnnouncements.$inferSelect;
export type WorkerMessage = typeof workerMessages.$inferSelect;
export type Contribution = typeof contributions.$inferSelect;
export type InsertContribution = z.infer<typeof insertContributionSchema>;
export type Participant = typeof participants.$inferSelect;
export type InsertParticipant = z.infer<typeof insertParticipantSchema>;
export type Registration = typeof registrations.$inferSelect;
export type InsertRegistration = z.infer<typeof insertRegistrationSchema>;
export type Attendance = typeof attendance.$inferSelect;
export type InsertAttendance = z.infer<typeof insertAttendanceSchema>;
export type ScannerDevice = typeof scannerDevices.$inferSelect;
export type InsertScannerDevice = z.infer<typeof insertScannerDeviceSchema>;
export type ScanLog = typeof scanLogs.$inferSelect;
export type OfflineScan = z.infer<typeof offlineScanSchema>;

export type TeamMember = {
  name: string;
  role: string;
  photo: string;
};

export type SiteSettings = {
  devise: string;
  annee: string;
  editionTitle: string;
  conferenceDates: string;
  conferenceLieu: string;
  facebook: string;
  youtube: string;
  whatsapp: string;
  email: string;
  adresse: string;
  mapsQuery: string;
  airtelMoney: string;
  mpesa: string;
  paiementNom: string;
  vision: string;
  mission: string;
  objectif: string;
  valeurs: string;
  histoireJeunesse: string;
  histoireEglise: string;
  homePresentationEnabled: boolean;
  homePresentationTitle: string;
  homePresentationContent: string;
  homePresentationImage: string;
  team: TeamMember[];
  suggestionGoal: number;
};
