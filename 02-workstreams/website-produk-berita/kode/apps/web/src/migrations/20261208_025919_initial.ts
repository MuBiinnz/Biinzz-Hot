import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'penulis', 'developer');
  CREATE TYPE "public"."enum_users_status" AS ENUM('menunggu', 'disetujui', 'ditolak', 'dibekukan');
  CREATE TYPE "public"."enum_produk_tautan_toko_platform" AS ENUM('play-store', 'app-store', 'steam', 'itch-io', 'lainnya');
  CREATE TYPE "public"."enum_produk_status" AS ENUM('draf', 'terbit', 'diturunkan');
  CREATE TYPE "public"."enum_artikel_jenis" AS ENUM('biasa', 'bersponsor', 'promo-jasa-web', 'kurasi');
  CREATE TYPE "public"."enum_artikel_status" AS ENUM('draf', 'terbit', 'menunggu-persetujuan', 'diturunkan');
  CREATE TYPE "public"."enum_brief_jenis_website" AS ENUM('company-profile', 'toko-online', 'landing-page', 'aplikasi-web', 'lainnya');
  CREATE TYPE "public"."enum_brief_anggaran_kisaran" AS ENUM('<2jt', '2-5jt', '5-10jt', '>10jt', 'belum-tahu');
  CREATE TYPE "public"."enum_brief_status" AS ENUM('baru', 'dihubungi', 'selesai');
  CREATE TYPE "public"."enum_laporan_jenis_target" AS ENUM('artikel', 'produk');
  CREATE TYPE "public"."enum_laporan_status" AS ENUM('baru', 'ditangani');
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nama" varchar NOT NULL,
  	"slug" varchar,
  	"role" "enum_users_role" DEFAULT 'penulis' NOT NULL,
  	"status" "enum_users_status" DEFAULT 'menunggu' NOT NULL,
  	"disetujui_pada" timestamp(3) with time zone,
  	"alasan_daftar" varchar,
  	"bio" varchar,
  	"foto_id" integer,
  	"nama_studio" varchar,
  	"rekening_bank" varchar,
  	"rekening_nomor" varchar,
  	"rekening_atas_nama" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "media" (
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
  
  CREATE TABLE "kategori" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nama" varchar NOT NULL,
  	"slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "jenis_produk" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nama" varchar NOT NULL,
  	"slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "produk_spesifikasi" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"nilai" varchar NOT NULL
  );
  
  CREATE TABLE "produk_galeri" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"gambar_id" integer NOT NULL
  );
  
  CREATE TABLE "produk_tautan_toko" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" "enum_produk_tautan_toko_platform" NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "produk" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nama" varchar NOT NULL,
  	"slug" varchar,
  	"jenis_id" integer NOT NULL,
  	"sampul_id" integer NOT NULL,
  	"deskripsi" jsonb,
  	"trailer_url" varchar,
  	"demo_url" varchar,
  	"pemilik_id" integer NOT NULL,
  	"unggulan" boolean DEFAULT false,
  	"status" "enum_produk_status" DEFAULT 'draf' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "paket_fitur" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"teks" varchar NOT NULL
  );
  
  CREATE TABLE "paket" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nama" varchar NOT NULL,
  	"harga_mulai" numeric NOT NULL,
  	"urutan" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "paket_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"produk_id" integer
  );
  
  CREATE TABLE "artikel" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"judul" varchar NOT NULL,
  	"slug" varchar,
  	"sampul_id" integer NOT NULL,
  	"ringkasan" varchar,
  	"konten" jsonb,
  	"produk_terkait_id" integer,
  	"paket_terkait_id" integer,
  	"kategori_id" integer,
  	"penulis_id" integer NOT NULL,
  	"jenis" "enum_artikel_jenis" DEFAULT 'biasa' NOT NULL,
  	"status" "enum_artikel_status" DEFAULT 'draf' NOT NULL,
  	"tanggal_terbit" timestamp(3) with time zone,
  	"sumber_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "brief" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nama" varchar NOT NULL,
  	"kontak_wa" varchar NOT NULL,
  	"nama_usaha" varchar,
  	"paket_id" integer,
  	"jenis_website" "enum_brief_jenis_website" NOT NULL,
  	"keinginan_desain" varchar,
  	"anggaran_kisaran" "enum_brief_anggaran_kisaran",
  	"status" "enum_brief_status" DEFAULT 'baru' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "faq" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"pertanyaan" varchar NOT NULL,
  	"jawaban" varchar NOT NULL,
  	"urutan" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "laporan" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"jenis_target" "enum_laporan_jenis_target" NOT NULL,
  	"id_target" varchar NOT NULL,
  	"alasan" varchar NOT NULL,
  	"status" "enum_laporan_status" DEFAULT 'baru' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"media_id" integer,
  	"kategori_id" integer,
  	"jenis_produk_id" integer,
  	"produk_id" integer,
  	"paket_id" integer,
  	"artikel_id" integer,
  	"brief_id" integer,
  	"faq_id" integer,
  	"laporan_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users" ADD CONSTRAINT "users_foto_id_media_id_fk" FOREIGN KEY ("foto_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "produk_spesifikasi" ADD CONSTRAINT "produk_spesifikasi_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."produk"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "produk_galeri" ADD CONSTRAINT "produk_galeri_gambar_id_media_id_fk" FOREIGN KEY ("gambar_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "produk_galeri" ADD CONSTRAINT "produk_galeri_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."produk"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "produk_tautan_toko" ADD CONSTRAINT "produk_tautan_toko_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."produk"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "produk" ADD CONSTRAINT "produk_jenis_id_jenis_produk_id_fk" FOREIGN KEY ("jenis_id") REFERENCES "public"."jenis_produk"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "produk" ADD CONSTRAINT "produk_sampul_id_media_id_fk" FOREIGN KEY ("sampul_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "produk" ADD CONSTRAINT "produk_pemilik_id_users_id_fk" FOREIGN KEY ("pemilik_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "paket_fitur" ADD CONSTRAINT "paket_fitur_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."paket"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "paket_rels" ADD CONSTRAINT "paket_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."paket"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "paket_rels" ADD CONSTRAINT "paket_rels_produk_fk" FOREIGN KEY ("produk_id") REFERENCES "public"."produk"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "artikel" ADD CONSTRAINT "artikel_sampul_id_media_id_fk" FOREIGN KEY ("sampul_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "artikel" ADD CONSTRAINT "artikel_produk_terkait_id_produk_id_fk" FOREIGN KEY ("produk_terkait_id") REFERENCES "public"."produk"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "artikel" ADD CONSTRAINT "artikel_paket_terkait_id_paket_id_fk" FOREIGN KEY ("paket_terkait_id") REFERENCES "public"."paket"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "artikel" ADD CONSTRAINT "artikel_kategori_id_kategori_id_fk" FOREIGN KEY ("kategori_id") REFERENCES "public"."kategori"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "artikel" ADD CONSTRAINT "artikel_penulis_id_users_id_fk" FOREIGN KEY ("penulis_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "brief" ADD CONSTRAINT "brief_paket_id_paket_id_fk" FOREIGN KEY ("paket_id") REFERENCES "public"."paket"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_kategori_fk" FOREIGN KEY ("kategori_id") REFERENCES "public"."kategori"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_jenis_produk_fk" FOREIGN KEY ("jenis_produk_id") REFERENCES "public"."jenis_produk"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_produk_fk" FOREIGN KEY ("produk_id") REFERENCES "public"."produk"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_paket_fk" FOREIGN KEY ("paket_id") REFERENCES "public"."paket"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_artikel_fk" FOREIGN KEY ("artikel_id") REFERENCES "public"."artikel"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_brief_fk" FOREIGN KEY ("brief_id") REFERENCES "public"."brief"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_faq_fk" FOREIGN KEY ("faq_id") REFERENCES "public"."faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_laporan_fk" FOREIGN KEY ("laporan_id") REFERENCES "public"."laporan"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "users_slug_idx" ON "users" USING btree ("slug");
  CREATE INDEX "users_foto_idx" ON "users" USING btree ("foto_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE UNIQUE INDEX "kategori_slug_idx" ON "kategori" USING btree ("slug");
  CREATE INDEX "kategori_updated_at_idx" ON "kategori" USING btree ("updated_at");
  CREATE INDEX "kategori_created_at_idx" ON "kategori" USING btree ("created_at");
  CREATE UNIQUE INDEX "jenis_produk_slug_idx" ON "jenis_produk" USING btree ("slug");
  CREATE INDEX "jenis_produk_updated_at_idx" ON "jenis_produk" USING btree ("updated_at");
  CREATE INDEX "jenis_produk_created_at_idx" ON "jenis_produk" USING btree ("created_at");
  CREATE INDEX "produk_spesifikasi_order_idx" ON "produk_spesifikasi" USING btree ("_order");
  CREATE INDEX "produk_spesifikasi_parent_id_idx" ON "produk_spesifikasi" USING btree ("_parent_id");
  CREATE INDEX "produk_galeri_order_idx" ON "produk_galeri" USING btree ("_order");
  CREATE INDEX "produk_galeri_parent_id_idx" ON "produk_galeri" USING btree ("_parent_id");
  CREATE INDEX "produk_galeri_gambar_idx" ON "produk_galeri" USING btree ("gambar_id");
  CREATE INDEX "produk_tautan_toko_order_idx" ON "produk_tautan_toko" USING btree ("_order");
  CREATE INDEX "produk_tautan_toko_parent_id_idx" ON "produk_tautan_toko" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "produk_slug_idx" ON "produk" USING btree ("slug");
  CREATE INDEX "produk_jenis_idx" ON "produk" USING btree ("jenis_id");
  CREATE INDEX "produk_sampul_idx" ON "produk" USING btree ("sampul_id");
  CREATE INDEX "produk_pemilik_idx" ON "produk" USING btree ("pemilik_id");
  CREATE INDEX "produk_updated_at_idx" ON "produk" USING btree ("updated_at");
  CREATE INDEX "produk_created_at_idx" ON "produk" USING btree ("created_at");
  CREATE INDEX "paket_fitur_order_idx" ON "paket_fitur" USING btree ("_order");
  CREATE INDEX "paket_fitur_parent_id_idx" ON "paket_fitur" USING btree ("_parent_id");
  CREATE INDEX "paket_updated_at_idx" ON "paket" USING btree ("updated_at");
  CREATE INDEX "paket_created_at_idx" ON "paket" USING btree ("created_at");
  CREATE INDEX "paket_rels_order_idx" ON "paket_rels" USING btree ("order");
  CREATE INDEX "paket_rels_parent_idx" ON "paket_rels" USING btree ("parent_id");
  CREATE INDEX "paket_rels_path_idx" ON "paket_rels" USING btree ("path");
  CREATE INDEX "paket_rels_produk_id_idx" ON "paket_rels" USING btree ("produk_id");
  CREATE UNIQUE INDEX "artikel_slug_idx" ON "artikel" USING btree ("slug");
  CREATE INDEX "artikel_sampul_idx" ON "artikel" USING btree ("sampul_id");
  CREATE INDEX "artikel_produk_terkait_idx" ON "artikel" USING btree ("produk_terkait_id");
  CREATE INDEX "artikel_paket_terkait_idx" ON "artikel" USING btree ("paket_terkait_id");
  CREATE INDEX "artikel_kategori_idx" ON "artikel" USING btree ("kategori_id");
  CREATE INDEX "artikel_penulis_idx" ON "artikel" USING btree ("penulis_id");
  CREATE INDEX "artikel_updated_at_idx" ON "artikel" USING btree ("updated_at");
  CREATE INDEX "artikel_created_at_idx" ON "artikel" USING btree ("created_at");
  CREATE INDEX "brief_paket_idx" ON "brief" USING btree ("paket_id");
  CREATE INDEX "brief_updated_at_idx" ON "brief" USING btree ("updated_at");
  CREATE INDEX "brief_created_at_idx" ON "brief" USING btree ("created_at");
  CREATE INDEX "faq_updated_at_idx" ON "faq" USING btree ("updated_at");
  CREATE INDEX "faq_created_at_idx" ON "faq" USING btree ("created_at");
  CREATE INDEX "laporan_updated_at_idx" ON "laporan" USING btree ("updated_at");
  CREATE INDEX "laporan_created_at_idx" ON "laporan" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_kategori_id_idx" ON "payload_locked_documents_rels" USING btree ("kategori_id");
  CREATE INDEX "payload_locked_documents_rels_jenis_produk_id_idx" ON "payload_locked_documents_rels" USING btree ("jenis_produk_id");
  CREATE INDEX "payload_locked_documents_rels_produk_id_idx" ON "payload_locked_documents_rels" USING btree ("produk_id");
  CREATE INDEX "payload_locked_documents_rels_paket_id_idx" ON "payload_locked_documents_rels" USING btree ("paket_id");
  CREATE INDEX "payload_locked_documents_rels_artikel_id_idx" ON "payload_locked_documents_rels" USING btree ("artikel_id");
  CREATE INDEX "payload_locked_documents_rels_brief_id_idx" ON "payload_locked_documents_rels" USING btree ("brief_id");
  CREATE INDEX "payload_locked_documents_rels_faq_id_idx" ON "payload_locked_documents_rels" USING btree ("faq_id");
  CREATE INDEX "payload_locked_documents_rels_laporan_id_idx" ON "payload_locked_documents_rels" USING btree ("laporan_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "kategori" CASCADE;
  DROP TABLE "jenis_produk" CASCADE;
  DROP TABLE "produk_spesifikasi" CASCADE;
  DROP TABLE "produk_galeri" CASCADE;
  DROP TABLE "produk_tautan_toko" CASCADE;
  DROP TABLE "produk" CASCADE;
  DROP TABLE "paket_fitur" CASCADE;
  DROP TABLE "paket" CASCADE;
  DROP TABLE "paket_rels" CASCADE;
  DROP TABLE "artikel" CASCADE;
  DROP TABLE "brief" CASCADE;
  DROP TABLE "faq" CASCADE;
  DROP TABLE "laporan" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_users_status";
  DROP TYPE "public"."enum_produk_tautan_toko_platform";
  DROP TYPE "public"."enum_produk_status";
  DROP TYPE "public"."enum_artikel_jenis";
  DROP TYPE "public"."enum_artikel_status";
  DROP TYPE "public"."enum_brief_jenis_website";
  DROP TYPE "public"."enum_brief_anggaran_kisaran";
  DROP TYPE "public"."enum_brief_status";
  DROP TYPE "public"."enum_laporan_jenis_target";
  DROP TYPE "public"."enum_laporan_status";`)
}
