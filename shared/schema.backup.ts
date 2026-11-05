import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const admins = sqliteTable("admins", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const slides = sqliteTable("slides", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  image: text("image").notNull(),
  position: integer("position").notNull().default(0),
});

export const announcements = sqliteTable("announcements", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  lieu: text("lieu").notNull().default(""),
  tag: text("tag").notNull().default("Général"),
  description: text("description").notNull().default(""),
  image: text("image").notNull().default(""),
  published: integer("published", { mode: "boolean" }).notNull().default(true),
});

export const activities = sqliteTable("activities", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  category: text("category").notNull(), // culte | conference | speciale
  description: text("description").notNull().default(""),
  date: text("date").notNull().default(""),
  lieu: text("lieu").notNull().default(""),
  image: text("image").notNull().default(""),
  fbPhotos: text("fb_photos").notNull().default(""),
  fbVideos: text("fb_videos").notNull().default(""),
  schedule: text("schedule").notNull().default(""), // jour/heure (culte)
  theme: text("theme").notNull().default(""),
  speakers: text("speakers").notNull().default(""),
  programUrl: text("program_url").notNull().default(""),
  gallery: text("gallery").notNull().default("[]"), // JSON string[]
  upcoming: integer("upcoming", { mode: "boolean" }).notNull().default(false),
  published: integer("published", { mode: "boolean" }).notNull().default(true),
});

export const suggestions = sqliteTable("suggestions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  content: text("content").notNull(),
  category: text("category").notNull().default("Autre"),
  status: text("status").notNull().default("pending"), // pending | approved | rejected
  likes: integer("likes").notNull().default(0),
  createdAt: integer("created_at").notNull(),
});

export const workers = sqliteTable("workers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nom: text("nom").notNull(),
  whatsapp: text("whatsapp").notNull(),
  age: text("age").notNull().default(""),
  eglise: text("eglise").notNull().default(""),
  departement: text("departement").notNull(),
  disponibilite: text("disponibilite").notNull().default(""),
  motivation: text("motivation").notNull().default(""),
  statut: text("statut").notNull().default("nouveau"), // nouveau | contacte | confirme
  createdAt: integer("created_at").notNull(),
});

export const contributions = sqliteTable("contributions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nom: text("nom").notNull(),
  whatsapp: text("whatsapp").notNull(),
  type: text("type").notNull(),
  details: text("details").notNull().default(""),
  montant: text("montant").notNull().default(""),
  createdAt: integer("created_at").notNull(),
});

import { DEPARTEMENTS, CONTRIB_TYPES, SUGG_CATS, ACT_CATS, WA_REGEX } from "./constants";
export { DEPARTEMENTS, CONTRIB_TYPES, SUGG_CATS, ACT_CATS };

const opt = (n: number) => z.string().max(n).default("");
const optUrl = z.string().max(400).refine((v) => v === "" || /^https?:\/\//.test(v), "Lien invalide (doit commencer par https://)").default("");
const waRegex = WA_REGEX;

export const insertAnnouncementSchema = createInsertSchema(announcements, {
  title: z.string().trim().min(3, "Titre trop court").max(140),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
  lieu: opt(140),
  tag: z.string().max(40).default("Général"),
  description: opt(1200),
  image: opt(300),
  published: z.boolean().default(true),
}).omit({ id: true });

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

export const insertSuggestionSchema = z.object({
  content: z.string().trim().min(10, "Votre suggestion est trop courte (10 caractères min.)").max(800, "800 caractères maximum"),
  category: z.enum(SUGG_CATS).default("Autre"),
  anonymousConfirm: z.literal(true, { message: "Veuillez confirmer l'anonymat" }),
  captchaToken: z.string(),
  captchaAnswer: z.string().trim().min(1, "Répondez à la question anti-robot"),
});

export const insertWorkerSchema = createInsertSchema(workers, {
  nom: z.string().trim().min(3, "Nom complet requis").max(80),
  whatsapp: z.string().trim().regex(waRegex, "Numéro WhatsApp invalide (ex : +243 970 000 000)"),
  age: z.string().regex(/^\d{0,3}$/, "Âge invalide").default(""),
  eglise: opt(100),
  departement: z.enum(DEPARTEMENTS, { message: "Choisissez un département" }),
  disponibilite: opt(120),
  motivation: opt(500),
}).omit({ id: true, statut: true, createdAt: true });

export const insertContributionSchema = createInsertSchema(contributions, {
  nom: z.string().trim().min(2, "Nom requis").max(80),
  whatsapp: z.string().trim().regex(waRegex, "Numéro WhatsApp invalide (ex : +243 970 000 000)"),
  type: z.enum(CONTRIB_TYPES, { message: "Choisissez un type" }),
  details: opt(600),
  montant: opt(40),
}).omit({ id: true, createdAt: true });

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
export type Contribution = typeof contributions.$inferSelect;
export type InsertContribution = z.infer<typeof insertContributionSchema>;

export type TeamMember = { name: string; role: string; photo: string };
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
