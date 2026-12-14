# Log Workstream: ekosistem-gaming-teknologi

Format entri: lihat `docs/aturan/02-dokumentasi.md`.

## 2026-12-14

### Workstream dibuat
- **Dikerjakan:** folder dibuat dari template.

### Dokumen induk dicatat
- **Perintah user:** "sekarang kamu baca pdf tersebut ya, itu desain websitenya nanti" (PDF `PRD_TDD_Master_Development_Prompt_Roadmap_Testing.pdf`, 23 halaman).
- **Dikerjakan:** isi PDF disalin ke `hasil/2026-12-14-dokumen-induk-v1.md`. README diisi dengan tujuan dan tahapan W0–W6 sesuai roadmap.
- **Hasil / status:** desain tercatat. Belum ada kode. Langkah berikutnya W0 (audit + keputusan produk Lampiran A), menunggu persetujuan user.

### W0: audit, keputusan produk, TDD rinci, backlog
- **Perintah user:** "lanjut ke W0, pakai saran dokumen untuk keputusannya".
- **Dikerjakan:**
  - audit repo dan lingkungan (`hasil/2026-12-14-w0-audit.md`); temuannya: belum ada kode, dan implementasi lama Payload CMS di riwayat git hanya dipakai sebagai referensi pola;
  - enam keputusan produk Lampiran A ditetapkan sesuai saran dokumen (`03-pengetahuan/keputusan/2026-12-14-keputusan-produk-mvp.md`);
  - TDD rinci (`hasil/2026-12-14-tdd-rinci.md`);
  - backlog MVP: 38 task, 34 di antaranya P0 (`hasil/2026-12-14-backlog-mvp.md`).
- **Hasil / status:** W0 menunggu persetujuan user untuk TDD, backlog, stack Payload, dan hosting VPS. Belum ada kode.

### W0 disetujui, FND-01 scaffold
- **Perintah user:** "setuju lanjut ke W1". TDD dan backlog berstatus Accepted.
- **Dikerjakan (FND-01):**
  - aplikasi dibuat dari template `create-payload-app` 3.96.0 (blank, postgres) di `kode/`; dirapikan menjadi npm, tanpa Mongo/GraphQL/template test;
  - ditambahkan Tailwind 4, ESLint flat config, Prettier, halaman beranda placeholder `(situs)`.
- **Temuan:**
  - Payload 3.96 butuh Node ≥ 24.22.3, sedangkan mesin ini punya 24.18.1. Node 24.24.0 dipasang lewat nvm (default nvm user tidak diubah) dan `.nvmrc` ditambahkan;
  - config ESLint dari template (FlatCompat) crash dengan eslint-config-next 16, jadi diganti flat config native;
  - npm 11 memblokir install script; hanya esbuild yang diizinkan.
- **Verifikasi:** lint ✓, typecheck ✓, format ✓, `npm run build` ✓; dev server: `/` 200 (Tailwind ter-compile), `/admin` 200 (halaman create-first-user) dengan Postgres sementara di Docker.
- **PR:** #20

### FND-02 DB dev + validasi env
- **Dikerjakan:**
  - `docker-compose.dev.yml`: Postgres 17, port 127.0.0.1:5433, dengan healthcheck;
  - script `db:up`/`db:down`;
  - `src/lib/env.ts` (Zod): DATABASE_URL harus postgres, PAYLOAD_SECRET ≥32 karakter, NEXT_PUBLIC_SITE_URL default; error hanya menyebut nama variabel;
  - `.env.example` tanpa nilai; `payload.config` memakai `getEnv()`.
- **Keputusan kecil:** Vitest dipasang minimal di task ini, karena backlog meminta unit test env sementara FND-07 belum dikerjakan. FND-07 akan menambah test integrasi dan Playwright. `vite` dipasang eksplisit karena `legacy-peer-deps`.
- **Verifikasi:** 6 unit test lulus (TDD: gagal dulu, lalu lulus); tanpa env → pesan daftar variabel yang kurang; dengan env → `/` dan `/admin` 200, tabel Payload terbuat; lint, typecheck, build ✓.
- **PR:** #21

### FND-03 Logger, request ID, error page, health check
- **Dikerjakan:**
  - `src/lib/logger.ts`: JSON satu baris, level, `child`, sensor key sensitif, aman dari referensi melingkar;
  - `src/lib/request-id.ts` + `src/proxy.ts` (konvensi Next 16) untuk header `x-request-id`;
  - `/api/sehat`;
  - `error.tsx`, `not-found.tsx`, `global-error.tsx`;
  - redaksi pino untuk log Payload.
- **Temuan:** URL yang tidak cocok memakai 404 bawaan Next karena ada dua root layout. Solusinya catch-all `(situs)/[...tidakAda]` → `notFound()`; `global-not-found` sengaja tidak dipakai karena masih eksperimental.
- **Verifikasi:**
  - 16 unit test lulus (TDD);
  - `/api/sehat` 200 `{ok:true}`, lalu 503 `{ok:false}` saat DB dimatikan (log JSON dengan requestId), lalu 200 lagi setelah DB pulih;
  - request ID aman dipakai ulang, yang berbahaya diganti UUID;
  - 404 kustom tampil; `/admin` dan `/api/*` tetap 200;
  - lint, typecheck, build ✓.
- **PR:** #22
