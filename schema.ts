
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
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

// =====================================================
// 1. ADMINISTRATEURS
// =====================================================

export const admins = sqliteTable("admins", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
});

// =====================================================
// 2. PARAMÈTRES DU SITE
// =====================================================

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

// =====================================================
// 3. DIAPORAMA
// =====================================================

export const slides = sqliteTable("slides", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  image: text("image").notNull(),
  position: integer("position").notNull().default(0),
});

// =====================================================
// 4. ANNONCES GÉNÉRALES
// =====================================================

export const announcements = sqliteTable("announcements", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  date: text("date").notNull(),
  lieu: text("lieu").notNull().default(""),
  tag: text("tag").notNull().default("GÃ©nÃ©ral"),
  description: text("description").notNull().default(""),
  image: text("image").notNull().default(""),
  published: integer("published", { mode: "boolean" })
    .notNull()
    .default(true),
});

// =====================================================
// 5. ACTIVITÉS
// =====================================================

export const activities = sqliteTable("activities", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  date: text("date").notNull().default(""),
  lieu: text("lieu").notNull().default(""),
  image: text("image").notNull().default(""),
  fbPhotos: text("fb_photos").notNull().default(""),
  fbVideos: text("fb_videos").notNull().default(""),
  schedule: text("schedule").notNull().default(""),
  theme: text("theme").notNull().default(""),
  speakers: text("speakers").notNull().default(""),
  programUrl: text("program_url").notNull().default(""),
  gallery: text("gallery").notNull().default("[]"),
  upcoming: integer("upcoming", { mode: "boolean" })
    .notNull()
    .default(false),
  published: integer("published", { mode: "boolean" })
    .notNull()
    .default(true),
});

// =====================================================
// 6. SUGGESTIONS ET TÉMOIGNAGES
// =====================================================

export const suggestions = sqliteTable("suggestions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  content: text("content").notNull(),
  category: text("category").notNull().default("Autre"),
  status: text("status").notNull().default("pending"),
  likes: integer("likes").notNull().default(0),
  createdAt: integer("created_at").notNull(),
});

// =====================================================
// 7. OUVRIERS
// =====================================================

export const workers = sqliteTable("workers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nom: text("nom").notNull(),
  whatsapp: text("whatsapp").notNull(),
  age: text("age").notNull().default(""),
  eglise: text("eglise").notNull().default(""),

  // Ancien champ conservé pour compatibilité
  departement: text("departement").notNull(),

  disponibilite: text("disponibilite").notNull().default(""),
  motivation: text("motivation").notNull().default(""),
  statut: text("statut").notNull().default("nouveau"),
  createdAt: integer("created_at").notNull(),

  // Compte personnel de l'ouvrier
  // Ces champs pourront être renseignés lors de l'activation
  passwordHash: text("password_hash"),
  accountEnabled: integer("account_enabled", { mode: "boolean" })
    .notNull()
    .default(false),
});

// =====================================================
// 8. DÉPARTEMENTS
// =====================================================

export const departments = sqliteTable("departments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  description: text("description").notNull().default(""),
  active: integer("active", { mode: "boolean" })
    .notNull()
    .default(true),
  createdAt: integer("created_at").notNull(),
});

// =====================================================
// 9. APPARTENANCE DES OUVRIERS AUX DÉPARTEMENTS
// =====================================================

export const workerDepartments = sqliteTable("worker_departments", {
  id: integer("id").primaryKey({ autoIncrement: true }),

  workerId: integer("worker_id")
    .notNull()
    .references(() => workers.id, { onDelete: "cascade" }),

  departmentId: integer("department_id")
    .notNull()
    .references(() => departments.id, { onDelete: "cascade" }),

  // member | chief
  role: text("role").notNull().default("member"),

  // principal | adjoint1 | adjoint2
  chiefPosition: text("chief_position"),

  assignedAt: integer("assigned_at").notNull(),
});

// La règle des trois chefs maximum sera vérifiée par le serveur.

// =====================================================
// 10. ANNONCES DES DÉPARTEMENTS
// =====================================================

export const departmentAnnouncements = sqliteTable(
  "department_announcements",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),

    departmentId: integer("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "cascade" }),

    authorId: integer("author_id")
      .references(() => workers.id, { onDelete: "set null" }),

    title: text("title").notNull(),
    content: text("content").notNull(),

    published: integer("published", { mode: "boolean" })
      .notNull()
      .default(true),

    createdAt: integer("created_at").notNull(),
  }
);

// =====================================================
// 11. CHAT GÉNÉRAL DES OUVRIERS
// =====================================================

export const workerMessages = sqliteTable("worker_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),

  workerId: integer("worker_id")
    .notNull()
    .references(() => workers.id, { onDelete: "cascade" }),

  content: text("content").notNull(),

  // visible | hidden
  status: text("status").notNull().default("visible"),

  createdAt: integer("created_at").notNull(),
});

// =====================================================
// 12. CONTRIBUTIONS
// =====================================================

export const contributions = sqliteTable("contributions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nom: text("nom").notNull(),
  whatsapp: text("whatsapp").notNull(),
  type: text("type").notNull(),
  details: text("details").notNull().default(""),
  montant: text("montant").notNull().default(""),
  createdAt: integer("created_at").notNull(),
});

// =====================================================
// 13. PARTICIPANTS AUX ACTIVITÉS
// =====================================================

export const participants = sqliteTable("participants", {
  id: integer("id").primaryKey({ autoIncrement: true }),

  nom: text("nom").notNull(),
  postnom: text("postnom").notNull(),
  prenom: text("prenom").notNull(),

  quartier: text("quartier").notNull(),
  eglise: text("eglise").notNull().default(""),
  telephone: text("telephone").notNull(),

  createdAt: integer("created_at").notNull(),
});

// =====================================================
// 14. INSCRIPTIONS ET BILLETS
// =====================================================

export const registrations = sqliteTable("registrations", {
  id: integer("id").primaryKey({ autoIncrement: true }),

  participantId: integer("participant_id")
    .notNull()
    .references(() => participants.id, { onDelete: "cascade" }),

  activityId: integer("activity_id")
    .notNull()
    .references(() => activities.id, { onDelete: "cascade" }),

  // Identifiant unique du billet
  ticketCode: text("ticket_code").notNull().unique(),

  // Jeton signé destiné à la vérification du QR
  qrToken: text("qr_token").notNull().unique(),

  createdAt: integer("created_at").notNull(),
});

// =====================================================
// 15. PRÉSENCES
// =====================================================

export const attendance = sqliteTable("attendance", {
  id: integer("id").primaryKey({ autoIncrement: true }),

  registrationId: integer("registration_id")
    .notNull()
    .unique()
    .references(() => registrations.id, { onDelete: "cascade" }),

  scannedAt: integer("scanned_at").notNull(),

  // Identifiant de l'appareil ayant effectué le scan
  deviceId: text("device_id").notNull(),

  // Identifiant unique de l'opération pour la synchronisation
  syncId: text("sync_id").notNull().unique(),
});

// =====================================================
// 16. SCHÉMAS DE VALIDATION
// =====================================================

const opt = (n: number) => z.string().max(n).default("");

const optUrl = z.string()
  .max(400)
  .refine(
    (v) => v === "" || /^https?:\/\//.test(v),
    "Lien invalide (doit commencer par https://)"
  )
  .default("");

const waRegex = WA_REGEX;

// Annonces générales
export const insertAnnouncementSchema = createInsertSchema(announcements, {
  title: z.string().trim().min(3, "Titre trop court").max(140),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
  lieu: opt(140),
  tag: z.string().max(40).default("GÃ©nÃ©ral"),
  description: opt(1200),
  image: opt(300),
  published: z.boolean().default(true),
}).omit({ id: true });

// Activités
export const insertActivitySchema = createInsertSchema(activities, {
  title: z.string().trim().min(3, "Titre trop court").max(140),
  category: z.enum(["culte", "conference", "speciale"]),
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

// Suggestions
export const insertSuggestionSchema = z.object({
  content: z.string()
    .trim()
    .min(10, "Votre suggestion est trop courte (10 caractÃ¨res min.)")
    .max(800, "800 caractÃ¨res maximum"),

  category: z.enum(SUGG_CATS).default("Autre"),

  anonymousConfirm: z.literal(true, {
    message: "Veuillez confirmer l'anonymat",
  }),

  captchaToken: z.string(),
  captchaAnswer: z.string()
    .trim()
    .min(1, "RÃ©pondez Ã  la question anti-robot"),
});

// Inscription des ouvriers
export const insertWorkerSchema = createInsertSchema(workers, {
  nom: z.string().trim().min(3, "Nom complet requis").max(80),

  whatsapp: z.string()
    .trim()
    .regex(
      waRegex,
      "NumÃ©ro WhatsApp invalide (ex : +243 970 000 000)"
    ),

  age: z.string()
    .regex(/^\d{0,3}$/, "Ã‚ge invalide")
    .default(""),

  eglise: opt(100),

  departement: z.enum(DEPARTEMENTS, {
    message: "Choisissez un dÃ©partement",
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

// Contributions
export const insertContributionSchema = createInsertSchema(contributions, {
  nom: z.string().trim().min(2, "Nom requis").max(80),

  whatsapp: z.string()
    .trim()
    .regex(
      waRegex,
      "NumÃ©ro WhatsApp invalide (ex : +243 970 000 000)"
    ),

  type: z.enum(CONTRIB_TYPES, {
    message: "Choisissez un type",
  }),

  details: opt(600),
  montant: opt(40),
}).omit({
  id: true,
  createdAt: true,
});

// Départements
export const insertDepartmentSchema = createInsertSchema(departments, {
  name: z.string().trim().min(2).max(80),
  description: opt(500),
}).omit({
  id: true,
  createdAt: true,
});

// Annonces départementales
export const insertDepartmentAnnouncementSchema = createInsertSchema(
  departmentAnnouncements,
  {
    title: z.string().trim().min(3).max(140),
    content: z.string().trim().min(5).max(2000),
  }
).omit({
  id: true,
  authorId: true,
  createdAt: true,
});

// Messages du chat
export const insertWorkerMessageSchema = createInsertSchema(
  workerMessages,
  {
    content: z.string().trim().min(1).max(2000),
  }
).omit({
  id: true,
  workerId: true,
  status: true,
  createdAt: true,
});

// Participants
export const insertParticipantSchema = createInsertSchema(participants, {
  nom: z.string().trim().min(2).max(80),
  postnom: z.string().trim().min(2).max(80),
  prenom: z.string().trim().min(2).max(80),
  quartier: z.string().trim().min(2).max(120),
  eglise: opt(120),
  telephone: z.string().trim().min(8).max(30),
}).omit({
  id: true,
  createdAt: true,
});

// Inscriptions et billets
export const insertRegistrationSchema = createInsertSchema(registrations)
  .omit({
    id: true,
    ticketCode: true,
    qrToken: true,
    createdAt: true,
  });

// Présences
export const insertAttendanceSchema = createInsertSchema(attendance)
  .omit({
    id: true,
  });

// =====================================================
// 17. TYPES TYPESCRIPT
// =====================================================

export type Admin = typeof admins.$inferSelect;

export type Slide = typeof slides.$inferSelect;

export type Announcement = typeof announcements.$inferSelect;
export type InsertAnnouncement = z.infer<
  typeof insertAnnouncementSchema
>;

export type Activity = typeof activities.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;

export type Suggestion = typeof suggestions.$inferSelect;
export type InsertSuggestion = z.infer<typeof insertSuggestionSchema>;

export type Worker = typeof workers.$inferSelect;
export type InsertWorker = z.infer<typeof insertWorkerSchema>;

export type Department = typeof departments.$inferSelect;
export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;

export type WorkerDepartment = typeof workerDepartments.$inferSelect;

export type DepartmentAnnouncement =
  typeof departmentAnnouncements.$inferSelect;

export type WorkerMessage = typeof workerMessages.$inferSelect;

export type Contribution = typeof contributions.$inferSelect;
export type InsertContribution = z.infer<
  typeof insertContributionSchema
>;

export type Participant = typeof participants.$inferSelect;
export type InsertParticipant = z.infer<
  typeof insertParticipantSchema
>;

export type Registration = typeof registrations.$inferSelect;
export type InsertRegistration = z.infer<
  typeof insertRegistrationSchema
>;

export type Attendance = typeof attendance.$inferSelect;
export type InsertAttendance = z.infer<
  typeof insertAttendanceSchema
>;

// =====================================================
// 18. PARAMÈTRES DU SITE
// =====================================================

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
  team: TeamMember[];
  suggestionGoal: number;
};


export const choraleSongs = sqliteTable("chorale_songs", {
  id: serial("id").primaryKey(),
  activityId: integer("activity_id"),
  titre: text("titre").notNull(),
  artiste: text("artiste"),
  tonalite: text("tonalite"),
  audioUrl: text("audio_url"),
  parolesUrl: text("paroles_url"),
  intervenants: text("intervenants"),
  notes: text("notes"),
  creePar: integer("cree_par"),
  creeLe: text("cree_le").notNull(),
});

export const choraleRepetitions = sqliteTable("chorale_repetitions", {
  id: serial("id").primaryKey(),
  titre: text("titre").notNull(),
  date: text("date").notNull(),
  heure: text("heure"),
  lieu: text("lieu"),
  notes: text("notes"),
  creePar: integer("cree_par"),
  creeLe: text("cree_le").notNull(),
});

export const choralePresences = sqliteTable("chorale_presences", {
  id: serial("id").primaryKey(),
  repetitionId: integer("repetition_id").notNull(),
  workerId: integer("worker_id").notNull(),
  statut: text("statut").notNull().default("en_attente"),
  confirmeLe: text("confirme_le"),
});

export const choraleAcces = sqliteTable("chorale_acces", {
  id: serial("id").primaryKey(),
  workerId: integer("worker_id").notNull(),
  peutAnnoncer: integer("peut_annoncer").notNull().default(0),
  peutRepertoire: integer("peut_repertoire").notNull().default(0),
  peutAppel: integer("peut_appel").notNull().default(0),
  accordePar: integer("accorde_par"),
  creeLe: text("cree_le").notNull(),
});
