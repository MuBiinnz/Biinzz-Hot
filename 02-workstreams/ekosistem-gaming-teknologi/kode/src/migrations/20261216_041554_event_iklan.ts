import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_ad_events_type" AS ENUM('impression', 'click');
  CREATE TABLE "ad_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"creative_id" integer NOT NULL,
  	"campaign_id" integer NOT NULL,
  	"slot_id" integer NOT NULL,
  	"type" "enum_ad_events_type" NOT NULL,
  	"occurred_at" timestamp(3) with time zone NOT NULL,
  	"dedupe_key" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "ad_events_id" integer;
  ALTER TABLE "ad_events" ADD CONSTRAINT "ad_events_creative_id_ad_creatives_id_fk" FOREIGN KEY ("creative_id") REFERENCES "public"."ad_creatives"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ad_events" ADD CONSTRAINT "ad_events_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ad_events" ADD CONSTRAINT "ad_events_slot_id_ad_slots_id_fk" FOREIGN KEY ("slot_id") REFERENCES "public"."ad_slots"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "ad_events_creative_idx" ON "ad_events" USING btree ("creative_id");
  CREATE INDEX "ad_events_campaign_idx" ON "ad_events" USING btree ("campaign_id");
  CREATE INDEX "ad_events_slot_idx" ON "ad_events" USING btree ("slot_id");
  CREATE UNIQUE INDEX "ad_events_dedupe_key_idx" ON "ad_events" USING btree ("dedupe_key");
  CREATE INDEX "ad_events_updated_at_idx" ON "ad_events" USING btree ("updated_at");
  CREATE INDEX "ad_events_created_at_idx" ON "ad_events" USING btree ("created_at");
  CREATE INDEX "campaign_type_occurredAt_idx" ON "ad_events" USING btree ("campaign_id","type","occurred_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ad_events_fk" FOREIGN KEY ("ad_events_id") REFERENCES "public"."ad_events"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_ad_events_id_idx" ON "payload_locked_documents_rels" USING btree ("ad_events_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ad_events" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "ad_events" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_ad_events_fk";
  
  DROP INDEX "payload_locked_documents_rels_ad_events_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "ad_events_id";
  DROP TYPE "public"."enum_ad_events_type";`)
}
