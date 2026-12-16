import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_advertisers_status" AS ENUM('aktif', 'nonaktif');
  CREATE TYPE "public"."enum_campaigns_payments_method" AS ENUM('transfer', 'tunai', 'lainnya');
  CREATE TYPE "public"."enum_campaigns_payments_status" AS ENUM('menunggu', 'lunas', 'batal');
  CREATE TYPE "public"."enum_campaigns_status" AS ENUM('draft', 'submitted', 'under_review', 'awaiting_payment', 'scheduled', 'active', 'paused', 'completed', 'rejected', 'cancelled');
  CREATE TYPE "public"."enum_ad_creatives_format" AS ENUM('banner', 'sidebar', 'in-article', 'featured');
  CREATE TYPE "public"."enum_ad_creatives_approval_status" AS ENUM('menunggu', 'disetujui', 'ditolak');
  CREATE TYPE "public"."enum_ad_slots_key" AS ENUM('beranda-atas', 'artikel-tengah', 'artikel-sidebar');
  CREATE TYPE "public"."enum_ad_slots_format" AS ENUM('banner', 'sidebar', 'in-article', 'featured');
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'rapikanStatusKampanye';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'rapikanStatusKampanye';
  CREATE TABLE "advertisers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"company_name" varchar NOT NULL,
  	"contact_name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"phone" varchar,
  	"status" "enum_advertisers_status" DEFAULT 'aktif' NOT NULL,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "campaigns_payments" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"amount" numeric NOT NULL,
  	"paid_at" timestamp(3) with time zone NOT NULL,
  	"method" "enum_campaigns_payments_method" DEFAULT 'transfer' NOT NULL,
  	"reference" varchar,
  	"status" "enum_campaigns_payments_status" DEFAULT 'menunggu' NOT NULL
  );
  
  CREATE TABLE "campaigns" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"advertiser_id" integer NOT NULL,
  	"name" varchar NOT NULL,
  	"objective" varchar,
  	"start_at" timestamp(3) with time zone NOT NULL,
  	"end_at" timestamp(3) with time zone NOT NULL,
  	"agreed_price" numeric DEFAULT 0 NOT NULL,
  	"status" "enum_campaigns_status" DEFAULT 'draft' NOT NULL,
  	"status_reason" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "campaigns_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"ad_slots_id" integer
  );
  
  CREATE TABLE "ad_creatives" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"campaign_id" integer NOT NULL,
  	"name" varchar NOT NULL,
  	"format" "enum_ad_creatives_format" NOT NULL,
  	"media_id" integer NOT NULL,
  	"destination_url" varchar NOT NULL,
  	"alt_text" varchar NOT NULL,
  	"sponsor_label" varchar DEFAULT 'Iklan' NOT NULL,
  	"approval_status" "enum_ad_creatives_approval_status" DEFAULT 'menunggu' NOT NULL,
  	"weight" numeric DEFAULT 1 NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "ad_slots" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" "enum_ad_slots_key" NOT NULL,
  	"placement" varchar NOT NULL,
  	"format" "enum_ad_slots_format" NOT NULL,
  	"width" numeric NOT NULL,
  	"height" numeric NOT NULL,
  	"enabled" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "advertisers_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "campaigns_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "ad_creatives_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "ad_slots_id" integer;
  ALTER TABLE "campaigns_payments" ADD CONSTRAINT "campaigns_payments_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_advertiser_id_advertisers_id_fk" FOREIGN KEY ("advertiser_id") REFERENCES "public"."advertisers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "campaigns_rels" ADD CONSTRAINT "campaigns_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "campaigns_rels" ADD CONSTRAINT "campaigns_rels_ad_slots_fk" FOREIGN KEY ("ad_slots_id") REFERENCES "public"."ad_slots"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ad_creatives" ADD CONSTRAINT "ad_creatives_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ad_creatives" ADD CONSTRAINT "ad_creatives_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "advertisers_updated_at_idx" ON "advertisers" USING btree ("updated_at");
  CREATE INDEX "advertisers_created_at_idx" ON "advertisers" USING btree ("created_at");
  CREATE INDEX "campaigns_payments_order_idx" ON "campaigns_payments" USING btree ("_order");
  CREATE INDEX "campaigns_payments_parent_id_idx" ON "campaigns_payments" USING btree ("_parent_id");
  CREATE INDEX "campaigns_advertiser_idx" ON "campaigns" USING btree ("advertiser_id");
  CREATE INDEX "campaigns_updated_at_idx" ON "campaigns" USING btree ("updated_at");
  CREATE INDEX "campaigns_created_at_idx" ON "campaigns" USING btree ("created_at");
  CREATE INDEX "status_startAt_endAt_idx" ON "campaigns" USING btree ("status","start_at","end_at");
  CREATE INDEX "campaigns_rels_order_idx" ON "campaigns_rels" USING btree ("order");
  CREATE INDEX "campaigns_rels_parent_idx" ON "campaigns_rels" USING btree ("parent_id");
  CREATE INDEX "campaigns_rels_path_idx" ON "campaigns_rels" USING btree ("path");
  CREATE INDEX "campaigns_rels_ad_slots_id_idx" ON "campaigns_rels" USING btree ("ad_slots_id");
  CREATE INDEX "ad_creatives_campaign_idx" ON "ad_creatives" USING btree ("campaign_id");
  CREATE INDEX "ad_creatives_media_idx" ON "ad_creatives" USING btree ("media_id");
  CREATE INDEX "ad_creatives_updated_at_idx" ON "ad_creatives" USING btree ("updated_at");
  CREATE INDEX "ad_creatives_created_at_idx" ON "ad_creatives" USING btree ("created_at");
  CREATE UNIQUE INDEX "ad_slots_key_idx" ON "ad_slots" USING btree ("key");
  CREATE INDEX "ad_slots_updated_at_idx" ON "ad_slots" USING btree ("updated_at");
  CREATE INDEX "ad_slots_created_at_idx" ON "ad_slots" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_advertisers_fk" FOREIGN KEY ("advertisers_id") REFERENCES "public"."advertisers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_campaigns_fk" FOREIGN KEY ("campaigns_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ad_creatives_fk" FOREIGN KEY ("ad_creatives_id") REFERENCES "public"."ad_creatives"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ad_slots_fk" FOREIGN KEY ("ad_slots_id") REFERENCES "public"."ad_slots"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_advertisers_id_idx" ON "payload_locked_documents_rels" USING btree ("advertisers_id");
  CREATE INDEX "payload_locked_documents_rels_campaigns_id_idx" ON "payload_locked_documents_rels" USING btree ("campaigns_id");
  CREATE INDEX "payload_locked_documents_rels_ad_creatives_id_idx" ON "payload_locked_documents_rels" USING btree ("ad_creatives_id");
  CREATE INDEX "payload_locked_documents_rels_ad_slots_id_idx" ON "payload_locked_documents_rels" USING btree ("ad_slots_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "advertisers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "campaigns_payments" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "campaigns" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "campaigns_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "ad_creatives" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "ad_slots" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "advertisers" CASCADE;
  DROP TABLE "campaigns_payments" CASCADE;
  DROP TABLE "campaigns" CASCADE;
  DROP TABLE "campaigns_rels" CASCADE;
  DROP TABLE "ad_creatives" CASCADE;
  DROP TABLE "ad_slots" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_advertisers_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_campaigns_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_ad_creatives_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_ad_slots_fk";
  
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'rapikanJadwalArtikel');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'rapikanJadwalArtikel');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  DROP INDEX "payload_locked_documents_rels_advertisers_id_idx";
  DROP INDEX "payload_locked_documents_rels_campaigns_id_idx";
  DROP INDEX "payload_locked_documents_rels_ad_creatives_id_idx";
  DROP INDEX "payload_locked_documents_rels_ad_slots_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "advertisers_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "campaigns_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "ad_creatives_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "ad_slots_id";
  DROP TYPE "public"."enum_advertisers_status";
  DROP TYPE "public"."enum_campaigns_payments_method";
  DROP TYPE "public"."enum_campaigns_payments_status";
  DROP TYPE "public"."enum_campaigns_status";
  DROP TYPE "public"."enum_ad_creatives_format";
  DROP TYPE "public"."enum_ad_creatives_approval_status";
  DROP TYPE "public"."enum_ad_slots_key";
  DROP TYPE "public"."enum_ad_slots_format";`)
}
