# Biinzz Web

Monorepo Bun: `apps/web` (Next.js + Payload CMS, PostgreSQL + pgvector).
Konteks proyek ada di [`../README.md`](../README.md) (workstream website-produk-berita).

## Prasyarat

- [Bun](https://bun.sh) 1.x
- Docker (untuk Postgres lokal dan menjalankan image)

## Menjalankan di lokal

```bash
bun install
cp .env.example apps/web/.env   # isi PAYLOAD_SECRET, PAYOUT_ENCRYPTION_KEY, dan nilai lain
cd apps/web
bun run db:up                   # Postgres + pgvector di port 54329 (docker-compose.dev.yml)
bun run dev                     # http://localhost:3000, panel admin di /admin
```

Pengguna pertama yang dibuat lewat `/admin` otomatis menjadi admin. `PAYOUT_ENCRYPTION_KEY`
dibuat dengan `openssl rand -base64 32`.

## Tes

Dari `apps/web`, dengan Postgres dev menyala:

```bash
bun run test:int                # tes integrasi (database biinzz_test)
bun run test:e2e --workers=1    # tes end-to-end Playwright
bun run lint
```

## Build

```bash
cd apps/web && bun run build                                # build Next.js
docker build -f apps/web/Dockerfile -t biinzz-web:lokal .   # image produksi (dari folder ini)
```

Uji asap image beserta Postgres: lihat komentar di `deploy/docker-compose.smoke.yml`.

## Deploy dan backup

- Panduan deploy lengkap (VPS, Cloudflare, Neon, R2, backup, rollback, restore): [`deploy/RUNBOOK.md`](deploy/RUNBOOK.md)
- Backup dan restore database: `deploy/backup/` (uji: `bash deploy/backup/uji-lokal.sh`)
- CI/CD: `.github/workflows/{ci,image,deploy}-website.yml` di akar repo
