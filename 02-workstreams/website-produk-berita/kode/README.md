# Biinzz Web

Monorepo Bun: `apps/web` (Next.js + Payload CMS, PostgreSQL + pgvector).

## Mulai

```bash
bun install
cp .env.example apps/web/.env   # isi PAYLOAD_SECRET dan nilai lain
cd apps/web
bun run db:up                   # Postgres lokal di port 54329
bun run dev                     # http://localhost:3000/admin
bun run test:int                # tes integrasi (database biinzz_test)
```
