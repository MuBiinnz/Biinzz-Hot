import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "model_3d" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "beranda" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"model_showcase_id" integer,
  	"judul_hero" varchar DEFAULT 'Biinzz',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "produk" ADD COLUMN "model3d_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "model_3d_id" integer;
  ALTER TABLE "beranda" ADD CONSTRAINT "beranda_model_showcase_id_model_3d_id_fk" FOREIGN KEY ("model_showcase_id") REFERENCES "public"."model_3d"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "model_3d_updated_at_idx" ON "model_3d" USING btree ("updated_at");
  CREATE INDEX "model_3d_created_at_idx" ON "model_3d" USING btree ("created_at");
  CREATE UNIQUE INDEX "model_3d_filename_idx" ON "model_3d" USING btree ("filename");
  CREATE INDEX "beranda_model_showcase_idx" ON "beranda" USING btree ("model_showcase_id");
  ALTER TABLE "produk" ADD CONSTRAINT "produk_model3d_id_model_3d_id_fk" FOREIGN KEY ("model3d_id") REFERENCES "public"."model_3d"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_model_3d_fk" FOREIGN KEY ("model_3d_id") REFERENCES "public"."model_3d"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "produk_model3d_idx" ON "produk" USING btree ("model3d_id");
  CREATE INDEX "payload_locked_documents_rels_model_3d_id_idx" ON "payload_locked_documents_rels" USING btree ("model_3d_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "model_3d" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "beranda" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "model_3d" CASCADE;
  DROP TABLE "beranda" CASCADE;
  ALTER TABLE "produk" DROP CONSTRAINT "produk_model3d_id_model_3d_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_model_3d_fk";
  
  DROP INDEX "produk_model3d_idx";
  DROP INDEX "payload_locked_documents_rels_model_3d_id_idx";
  ALTER TABLE "produk" DROP COLUMN "model3d_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "model_3d_id";`)
}
