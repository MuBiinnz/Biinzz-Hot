# Kode aplikasi BiinzzHot

Next.js (App Router) + Payload CMS 3 + PostgreSQL + Tailwind CSS 4. Desainnya ada di [TDD rinci](../hasil/2026-12-14-tdd-rinci.md), dan urutan pekerjaannya di [backlog](../hasil/2026-12-14-backlog-mvp.md).

## Prasyarat
- **Node.js ≥ 24.22.3.** Ini syarat Payload 3.96. Jalankan `nvm use` untuk memakai versi dari `.nvmrc`.
- npm 11+.
- PostgreSQL 16+. Mulai FND-02, PostgreSQL disediakan lewat `docker-compose.dev.yml`.

## Menjalankan
```bash
nvm use
npm install
# buat file .env (JANGAN di-commit). Isi minimal:
#   DATABASE_URL=postgres://...
#   PAYLOAD_SECRET=<openssl rand -hex 32>
npm run dev      # http://localhost:3000 dan http://localhost:3000/admin
```

## Script
| Script | Fungsi |
|---|---|
| `npm run dev` | Server dev |
| `npm run build` / `npm start` | Build & jalankan production |
| `npm run lint` | ESLint (flat config, `eslint-config-next`) |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run format` / `format:check` | Prettier |
| `npm run generate:types` | Regenerasi `src/payload-types.ts` |
| `npm run generate:importmap` | Regenerasi import map admin |

## Catatan teknis
- **GraphQL Payload dimatikan** (TDD §7.3, A7).
- `.npmrc` memakai `legacy-peer-deps=true` bawaan template Payload. Alasannya, peer range React/Next di paket Payload belum selalu sinkron.
- **Install script npm:** hanya `esbuild` yang diizinkan (`allowScripts` di `package.json`).
- **Test** (Vitest, Playwright) disiapkan di task FND-07.
