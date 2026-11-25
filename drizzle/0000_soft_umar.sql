CREATE TABLE "activities" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"date" text DEFAULT '' NOT NULL,
	"lieu" text DEFAULT '' NOT NULL,
	"image" text DEFAULT '' NOT NULL,
	"fb_photos" text DEFAULT '' NOT NULL,
	"fb_videos" text DEFAULT '' NOT NULL,
	"schedule" text DEFAULT '' NOT NULL,
	"theme" text DEFAULT '' NOT NULL,
	"speakers" text DEFAULT '' NOT NULL,
	"program_url" text DEFAULT '' NOT NULL,
	"gallery" text DEFAULT '[]' NOT NULL,
	"upcoming" boolean DEFAULT false NOT NULL,
	"published" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admins" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	CONSTRAINT "admins_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "announcements" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"date" text NOT NULL,
	"lieu" text DEFAULT '' NOT NULL,
	"tag" text DEFAULT 'Général' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"image" text DEFAULT '' NOT NULL,
	"published" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance" (
	"id" serial PRIMARY KEY NOT NULL,
	"registration_id" integer NOT NULL,
	"scanned_at" bigint NOT NULL,
	"device_id" text NOT NULL,
	"sync_id" text NOT NULL,
	"source" text DEFAULT 'online' NOT NULL,
	CONSTRAINT "attendance_sync_id_unique" UNIQUE("sync_id")
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"worker_id" integer NOT NULL,
	"nom" text NOT NULL,
	"content" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contributions" (
	"id" serial PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"whatsapp" text NOT NULL,
	"type" text NOT NULL,
	"details" text DEFAULT '' NOT NULL,
	"montant" text DEFAULT '' NOT NULL,
	"created_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "department_announcements" (
	"id" serial PRIMARY KEY NOT NULL,
	"department_id" integer,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"author" text NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"created_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "departments" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" bigint NOT NULL,
	CONSTRAINT "departments_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "participants" (
	"id" serial PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"postnom" text NOT NULL,
	"prenom" text NOT NULL,
	"quartier" text NOT NULL,
	"eglise" text DEFAULT '' NOT NULL,
	"telephone" text NOT NULL,
	"dedupe_key" text NOT NULL,
	"created_at" bigint NOT NULL,
	CONSTRAINT "participants_dedupe_key_unique" UNIQUE("dedupe_key")
);
--> statement-breakpoint
CREATE TABLE "publication_comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"publication_id" integer NOT NULL,
	"visitor_id" text NOT NULL,
	"name" text NOT NULL,
	"content" text NOT NULL,
	"created_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "publication_likes" (
	"publication_id" integer NOT NULL,
	"visitor_id" text NOT NULL,
	"created_at" bigint NOT NULL,
	CONSTRAINT "publication_likes_publication_id_visitor_id_pk" PRIMARY KEY("publication_id","visitor_id")
);
--> statement-breakpoint
CREATE TABLE "publications" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"media_type" text DEFAULT 'image' NOT NULL,
	"media_url" text DEFAULT '' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"created_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registrations" (
	"id" serial PRIMARY KEY NOT NULL,
	"participant_id" integer NOT NULL,
	"activity_id" integer NOT NULL,
	"ticket_code" text NOT NULL,
	"qr_token" text NOT NULL,
	"status" text DEFAULT 'valid' NOT NULL,
	"created_at" bigint NOT NULL,
	CONSTRAINT "registrations_ticket_code_unique" UNIQUE("ticket_code"),
	CONSTRAINT "registrations_qr_token_unique" UNIQUE("qr_token")
);
--> statement-breakpoint
CREATE TABLE "scan_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"registration_id" integer,
	"ticket_code" text NOT NULL,
	"device_id" text NOT NULL,
	"result" text NOT NULL,
	"scanned_at" bigint NOT NULL,
	"sync_id" text NOT NULL,
	CONSTRAINT "scan_logs_sync_id_unique" UNIQUE("sync_id")
);
--> statement-breakpoint
CREATE TABLE "scanner_devices" (
	"id" serial PRIMARY KEY NOT NULL,
	"device_id" text NOT NULL,
	"name" text NOT NULL,
	"department" text DEFAULT 'Protocole' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" bigint NOT NULL,
	"last_sync_at" bigint,
	CONSTRAINT "scanner_devices_device_id_unique" UNIQUE("device_id")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "slides" (
	"id" serial PRIMARY KEY NOT NULL,
	"image" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suggestions" (
	"id" serial PRIMARY KEY NOT NULL,
	"content" text NOT NULL,
	"category" text DEFAULT 'Autre' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"likes" integer DEFAULT 0 NOT NULL,
	"created_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ticket_accounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"telephone" text NOT NULL,
	"code_hash" text NOT NULL,
	"created_at" bigint NOT NULL,
	CONSTRAINT "ticket_accounts_telephone_unique" UNIQUE("telephone")
);
--> statement-breakpoint
CREATE TABLE "worker_departments" (
	"id" serial PRIMARY KEY NOT NULL,
	"worker_id" integer NOT NULL,
	"department_id" integer NOT NULL,
	"role" text DEFAULT 'ouvrier' NOT NULL,
	"chief_position" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "worker_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"worker_id" integer NOT NULL,
	"content" text NOT NULL,
	"status" text DEFAULT 'visible' NOT NULL,
	"created_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workers" (
	"id" serial PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"whatsapp" text NOT NULL,
	"age" text DEFAULT '' NOT NULL,
	"eglise" text DEFAULT '' NOT NULL,
	"departement" text NOT NULL,
	"disponibilite" text DEFAULT '' NOT NULL,
	"motivation" text DEFAULT '' NOT NULL,
	"statut" text DEFAULT 'nouveau' NOT NULL,
	"created_at" bigint NOT NULL,
	"password_hash" text,
	"account_enabled" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_registration_id_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "department_announcements" ADD CONSTRAINT "department_announcements_department_id_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."departments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publication_comments" ADD CONSTRAINT "publication_comments_publication_id_publications_id_fk" FOREIGN KEY ("publication_id") REFERENCES "public"."publications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publication_likes" ADD CONSTRAINT "publication_likes_publication_id_publications_id_fk" FOREIGN KEY ("publication_id") REFERENCES "public"."publications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_participant_id_participants_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."participants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scan_logs" ADD CONSTRAINT "scan_logs_registration_id_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."registrations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "worker_departments" ADD CONSTRAINT "worker_departments_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "worker_departments" ADD CONSTRAINT "worker_departments_department_id_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."departments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "worker_messages" ADD CONSTRAINT "worker_messages_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_registration_unique" ON "attendance" USING btree ("registration_id");--> statement-breakpoint
CREATE UNIQUE INDEX "participants_dedupe_key_unique" ON "participants" USING btree ("dedupe_key");--> statement-breakpoint
CREATE UNIQUE INDEX "registrations_participant_activity_unique" ON "registrations" USING btree ("participant_id","activity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ticket_accounts_telephone_unique" ON "ticket_accounts" USING btree ("telephone");