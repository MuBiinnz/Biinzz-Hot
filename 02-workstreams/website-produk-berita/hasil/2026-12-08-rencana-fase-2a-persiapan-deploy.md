# Rencana Implementasi Fase 2a: Persiapan Deploy (tanpa VPS & domain)

> **Untuk agen:** WAJIB pakai superpowers:subagent-driven-development untuk mengeksekusi rencana ini task demi task. Langkah ditandai dengan checkbox (`- [ ]`).

**Tujuan:** Semua bagian F2 yang tidak butuh VPS atau domain sudah siap. Pada hari VPS dan domain disewa, deploy cukup dengan mengikuti runbook.

**Arsitektur:**
- `apps/web` dikemas sebagai image Docker (Next.js `output: 'standalone'`).
- Di VPS, Docker Compose produksi menjalankan `web` (produksi + staging) di belakang Caddy.
- Database memakai Neon, media memakai R2.
- Skema database berpindah dari *push* dev ke **migrasi Payload** yang dijalankan saat kontainer start.
- GitHub Actions menjalankan semua tes di setiap PR, lalu membangun dan mendorong image ke GHCR saat `main` berubah.
- Langkah deploy ke VPS ditulis di runbook dan di workflow manual. Workflow itu mati sampai secret VPS diisi.

**Tech stack:** Docker multi-stage (Bun untuk install, Node 22 untuk runtime), Caddy 2, GitHub Actions, GHCR, `pg_dump` + `rclone` untuk backup ke R2.

**Spec:** `hasil/2026-12-07-desain-website.md` §6, §14, §15. Backlog F2 di README workstream (hasil review akhir F1).

## Batasan global

- Lokasi kode: `02-workstreams/website-produk-berita/kode/`. Semua path di bawah relatif ke folder ini, kecuali `.github/`, yang berada di root repo.
- **Repo publik.** Tidak ada rahasia di file mana pun. Semua nilai produksi masuk lewat env atau GitHub Secrets. Contohnya ditulis di `.env.example` dengan placeholder.
- Bahasa pesan error dan dokumentasi: Bahasa Indonesia.
- Anggaran: 1 VPS 4 vCPU / 8 GB. Produksi dan staging berjalan di VPS yang sama, dengan subdomain dan database terpisah.
- Redis, rate limit, dan `apps/svc` **bukan** bagian fase ini (F3).
- Perilaku F1 tidak boleh berubah. `bun run test:int`, `bun run test:e2e --workers=1`, `bunx tsc --noEmit`, dan `bun run build` tetap hijau.

## Fokus review

1. **Kontainer start dengan env produksi yang kurang** (mis. `PAYLOAD_SECRET` atau `NEXT_PUBLIC_SERVER_URL` kosong). Yang diharapkan: kontainer gagal start dengan pesan jelas yang menyebut nama variabelnya, bukan situs yang jalan dengan URL `localhost`. Tes ada di Task 2.
2. **Migrasi pada database kosong vs database yang sudah berisi data F1.** Yang diharapkan: database kosong naik penuh, dan migrasi yang dijalankan ulang tidak mengubah apa pun. Tes ada di Task 1.
3. **`DEMO_ORIGIN` sama dengan origin situs di produksi.** Yang diharapkan: start ditolak, karena isolasi sandbox akan hilang. Tes ada di Task 2.
4. **Tautan `javascript:` atau `data:` di rich text artikel.** Yang diharapkan: tautan dirender tanpa `href` berbahaya. Tes ada di Task 2.
5. **Backup gagal di tengah jalan** (R2 tidak terjangkau). Yang diharapkan: skrip keluar dengan kode ≠ 0, berkas setengah jadi tidak dianggap backup yang sah, dan backup lama tidak terhapus. Tes ada di Task 4.

---

### Task 1: Migrasi Payload + image Docker + compose produksi

**Files:**
- Create: `apps/web/src/migrations/*` (hasil `payload migrate:create` awal), `apps/web/Dockerfile`, `.dockerignore`, `deploy/docker-compose.prod.yml`, `deploy/Caddyfile`, `deploy/docker-compose.smoke.yml` (Postgres lokal untuk uji asap)
- Modify:
  - `apps/web/src/payload.config.ts`: `push` hanya aktif di dev/test; `prodMigrations` dari folder migrasi.
  - `apps/web/next.config.ts`: `output: 'standalone'`.
- Hapus: route contoh template `apps/web/src/app/my-route`.

**Langkah:**
- [ ] Buat migrasi awal dari skema F1. Tes int: `payload.db.migrate()` pada database kosong menghasilkan semua tabel. Pemanggilan kedua tidak mengubah apa pun.
- [ ] Buat `Dockerfile` multi-stage:
  - install memakai `bun install --frozen-lockfile`;
  - build memakai `next build`;
  - runtime memakai `node:22-slim`, user non-root, dan hanya berisi `.next/standalone` + `static` + `public`.
  - `HEALTHCHECK` memanggil `GET /api/sehat`, endpoint baru yang mengembalikan `{ ok: true }` beserta status koneksi DB.
- [ ] Siapkan `deploy/docker-compose.prod.yml` dengan isi berikut:
  - layanan `web` (produksi), `web-staging`, dan `caddy`;
  - image dari `ghcr.io/mubiinnz/biinzz-web:<tag>`;
  - env dari `deploy/.env.prod` dan `deploy/.env.staging`, yang di-ignore git, dengan contoh `deploy/env.prod.example`;
  - restart `unless-stopped` dan batas memori per layanan.
- [ ] Siapkan `deploy/Caddyfile`:
  - `{$DOMAIN}` → `web:3000` dan `staging.{$DOMAIN}` → `web-staging:3000`;
  - `{$DEMO_DOMAIN}` disiapkan, tapi dikomentari, untuk origin demo;
  - header keamanan dasar: HSTS, `X-Content-Type-Options`, `Referrer-Policy`.
- [ ] Uji asap lokal:
  - `docker build` berhasil;
  - `docker compose -f deploy/docker-compose.smoke.yml up` (web + Postgres lokal) berjalan;
  - `curl /api/sehat` mengembalikan 200, dan `curl /` mengembalikan 200.
  - Catat ukuran image di laporan.
- [ ] Commit `feat(deploy): migrasi payload, image docker, compose produksi & caddy`.

### Task 2: Pengerasan produksi (backlog F2 dari review akhir F1)

**Files:**
- Create: `apps/web/src/lib/env.ts`, `apps/web/src/lib/tautanAman.ts`
- Modify:
  - `payload.config.ts`: `serverURL`, `cookiePrefix`, `csrf`/`cors` dari `NEXT_PUBLIC_SERVER_URL`, dan auth cookie `secure` di produksi;
  - renderer rich text artikel;
  - `lib/data.ts` dan `berita/page.tsx`: batas `halaman` dan `q`;
  - `jasa-web/brief/actions.ts`: `Object.hasOwn`, `getPayload` di dalam `try`.

**Langkah:**
- [ ] `validasiEnv(env, mode)`. Di `mode === 'production'`, fungsi ini melempar error yang menyebut **semua** variabel wajib yang kosong:
  - `DATABASE_URI`, `PAYLOAD_SECRET`, `PAYOUT_ENCRYPTION_KEY` (base64 32 byte), `NEXT_PUBLIC_SERVER_URL` (https, bukan localhost), `WA_ADMIN`, `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `DEMO_ORIGIN` (wajib beda origin dari `NEXT_PUBLIC_SERVER_URL`).
  - `RESEND_API_KEY` dan `R2_*` opsional. Bila kosong, tampilkan peringatan di log.
  - Di dev/test, fungsi ini hanya memberi peringatan.
  - Fungsi ini dipanggil saat boot, lewat `instrumentation.ts` atau `payload.config.ts`.
  - Tes unit mencakup tiap aturan.
- [ ] `tautanAman(url)` hanya meloloskan `http:`, `https:`, `mailto:`, dan path relatif. Selain itu, `href` dihilangkan. Converter tautan rich text di halaman berita memakai fungsi ini. Ada tes unit, ditambah tes render untuk tautan `javascript:` dan `data:`.
- [ ] Batas input portal berita:
  - `halaman` dibatasi bilangan bulat 1..1000;
  - di atas halaman terakhir, tampilkan daftar kosong dengan navigasi kembali, bukan 500;
  - `q` dipotong menjadi 100 karakter.
  - Tes e2e mencakup `?halaman=1e21` dan `?halaman=999` (status 200).
- [ ] Commit `feat(web): validasi env produksi, tautan rich text aman, batas input berita`.

### Task 3: CI GitHub Actions

**Files:**
- Create (di root repo): `.github/workflows/ci-website.yml`, `.github/workflows/image-website.yml`, `.github/workflows/deploy-website.yml`

**Langkah:**
- [ ] `ci-website.yml` berjalan pada PR dan push yang menyentuh `02-workstreams/website-produk-berita/kode/**`:
  - service `pgvector/pgvector:pg17`;
  - Bun dengan cache;
  - membuat DB `biinzz` dan `biinzz_test`;
  - menyalin `.env.example`, dengan nilai CI berupa kunci Turnstile tes dan kunci acak yang dibuat saat job berjalan;
  - menjalankan `tsc`, `test:int`, Playwright (install chromium, `--workers=1`), dan `build`.
  - Artefak laporan Playwright diunggah bila gagal.
- [ ] `image-website.yml` berjalan pada push ke `main` (path yang sama):
  - build `apps/web/Dockerfile`;
  - push ke `ghcr.io/mubiinnz/biinzz-web` dengan tag `sha-<7>` dan `main`;
  - izin `packages: write` memakai `GITHUB_TOKEN`, tanpa secret tambahan.
- [ ] `deploy-website.yml` hanya `workflow_dispatch`, dengan input `lingkungan` (staging/produksi) dan `tag`:
  - SSH ke VPS memakai secret `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`;
  - menjalankan `docker compose pull && up -d <layanan>`.
  - Job berhenti dengan pesan jelas bila secret belum diisi.
- [ ] Verifikasi nyata: PR fase ini memicu `ci-website.yml`, dan job harus hijau sebelum merge. Image workflow diverifikasi setelah merge: package muncul di GHCR.
- [ ] Commit `ci: tes otomatis website di setiap PR, image ke GHCR, deploy manual`.

### Task 4: Backup harian ke R2 + runbook deploy

**Files:**
- Create: `deploy/backup/backup.sh`, `deploy/backup/restore.sh`, `deploy/RUNBOOK.md`
- Modify: `kode/README.md` (ganti sisa README template Mongo dengan cara menjalankan proyek ini), `.env.example` / `deploy/env.prod.example`

**Langkah:**
- [ ] `backup.sh` menjalankan:
  - `pg_dump -Fc` → `biinzz-<YYYYMMDD-HHMM>.dump` ke folder sementara;
  - verifikasi `pg_restore --list`;
  - `rclone copyto` ke `r2:<bucket>/backup/db/`;
  - rotasi: simpan 14 harian dan 8 mingguan;
  - `set -euo pipefail`, keluar ≠ 0 pada kegagalan apa pun, dan berkas sementara selalu dihapus.
  - Tanpa variabel R2, skrip menyimpan ke folder lokal (mode uji).
- [ ] `restore.sh <berkas>` mengembalikan dump ke database tujuan. Database tujuan wajib disebut eksplisit, dan skrip menolak berjalan bila tujuannya produksi tanpa `--yakin`.
- [ ] Uji lokal terhadap Postgres docker:
  - backup lalu restore ke DB baru, dan jumlah baris tabel utama harus sama;
  - simulasi R2 gagal (remote palsu) harus menghasilkan kode keluar ≠ 0 tanpa menghapus backup lama.
- [ ] `RUNBOOK.md` (Bahasa Indonesia, langkah demi langkah):
  - sewa VPS (spesifikasi §15) dan pengerasan dasar (user non-root, SSH key, ufw 22/80/443, update otomatis);
  - instal Docker;
  - domain dan DNS Cloudflare (A record, proxy, SSL Full strict);
  - Neon: buat DB produksi dan staging, aktifkan `vector`;
  - R2: bucket, token, URL publik;
  - Turnstile produksi dan Resend (verifikasi domain);
  - isi `deploy/.env.prod`;
  - deploy pertama;
  - **buat admin pertama segera**;
  - cron backup `0 2 * * *` WIB;
  - cara rollback ke tag sebelumnya, restore dari backup, dan cek kesehatan.
- [ ] Commit `feat(deploy): backup harian ke r2, restore, runbook deploy`.

## Selesai Fase 2a bila

- Image Docker berjalan lokal dengan migrasi, dan `/api/sehat` mengembalikan 200.
- CI hijau di PR fase ini.
- Image ada di GHCR setelah merge.
- Backup dan restore terbukti di lokal.
- Runbook cukup diikuti user tanpa bantuan untuk deploy pertama setelah VPS dan domain tersedia.
- PR dibuat dan di-merge sesuai `docs/aturan/03-git-workflow.md`. README, LOG, dan log harian diperbarui.
