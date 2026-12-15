import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_contact_leads_budget_range" AS ENUM('di-bawah-5jt', '5-15jt', '15-50jt', 'di-atas-50jt', 'belum-tahu');
  CREATE TYPE "public"."enum_contact_leads_status" AS ENUM('baru', 'dihubungi', 'proposal', 'menang', 'kalah', 'spam');
  CREATE TYPE "public"."enum_contact_leads_source" AS ENUM('kontak', 'advertise');
  CREATE TABLE "contact_leads" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"phone" varchar,
  	"company" varchar,
  	"service_interest_id" integer,
  	"budget_range" "enum_contact_leads_budget_range",
  	"message" varchar NOT NULL,
  	"status" "enum_contact_leads_status" DEFAULT 'baru' NOT NULL,
  	"source" "enum_contact_leads_source" NOT NULL,
  	"consent_at" timestamp(3) with time zone NOT NULL,
  	"notes" varchar,
  	"ip_hash" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "contact_leads_id" integer;
  ALTER TABLE "contact_leads" ADD CONSTRAINT "contact_leads_service_interest_id_services_id_fk" FOREIGN KEY ("service_interest_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "contact_leads_service_interest_idx" ON "contact_leads" USING btree ("service_interest_id");
  CREATE INDEX "contact_leads_ip_hash_idx" ON "contact_leads" USING btree ("ip_hash");
  CREATE INDEX "contact_leads_updated_at_idx" ON "contact_leads" USING btree ("updated_at");
  CREATE INDEX "contact_leads_created_at_idx" ON "contact_leads" USING btree ("created_at");
  CREATE INDEX "ipHash_createdAt_idx" ON "contact_leads" USING btree ("ip_hash","created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_contact_leads_fk" FOREIGN KEY ("contact_leads_id") REFERENCES "public"."contact_leads"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_contact_leads_id_idx" ON "payload_locked_documents_rels" USING btree ("contact_leads_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "contact_leads" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "contact_leads" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_contact_leads_fk";
  
  DROP INDEX "payload_locked_documents_rels_contact_leads_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "contact_leads_id";
  DROP TYPE "public"."enum_contact_leads_budget_range";
  DROP TYPE "public"."enum_contact_leads_status";
  DROP TYPE "public"."enum_contact_leads_source";`)
}
