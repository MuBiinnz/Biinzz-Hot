# Fase 1: Fondasi Konten & Akun — Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aplikasi Next.js + Payload yang berjalan lokal: akun kontributor dengan persetujuan admin, konten (artikel, produk, paket, brief, FAQ, laporan) dengan aturan terbit sesuai desain, dan semua halaman publik dalam bentuk dasar.

**Architecture:** Satu aplikasi Next.js (App Router) dengan Payload CMS terpasang di dalamnya (`/admin`), PostgreSQL + pgvector lokal via Docker. Kontributor memakai panel `/admin` Payload yang dibatasi aksesnya (bukan dashboard buatan sendiri di fase ini). Semua aturan bisnis ditegakkan di access control & hook Payload, jadi berlaku sama untuk UI maupun REST API.

**Tech Stack:** Bun (package manager & workspace), Node 22 (runtime `web`), Next.js 15 + Payload 3 (versi dari `create-payload-app@latest`), `@payloadcms/db-postgres` (Drizzle), `@payloadcms/richtext-lexical`, `@payloadcms/storage-s3` (R2), `@payloadcms/email-resend`, Tailwind CSS 4, Vitest (integrasi via Payload Local API), Playwright (e2e), Docker image `pgvector/pgvector:pg17`.

**Spec:** `02-workstreams/website-produk-berita/hasil/2026-12-07-desain-website.md`

## Peta fase (keseluruhan proyek)

| Fase | Isi | Bagian desain | Syarat mulai |
|---|---|---|---|
| **F1** | Fondasi konten & akun (rencana ini) | §7, §8, §9, §14 sebagian | — |
| F2 | Deploy VPS: Docker Compose, Caddy, GitHub Actions, staging, backup harian ke R2, Turnstile & R2 produksi | §15, §6 | F1 selesai + user menyewa VPS & domain |
| F3 | Layanan Hono-Bun: pencatat tayangan, Redis, rate limit (login, daftar, brief, laporkan, `/views`, `/search`), embedding, pencarian semantik, iklan di halaman konten | §6, §10, §11 (tayangan), §14 | F2 |
| F4 | Kurasi berita otomatis (RSS → LLM ringkasan → terbit) | §10 | F3 |
| F5 | Bagi hasil bulanan: tutup buku, laporan kontributor, data rekening di dashboard | §11 | F3 |
| F6 | Showcase 3D (R3F, WebGPU/WebGL, 3 tingkat perangkat), GSAP + Lenis, desain visual final, target LCP | §12, §13 | F1 |
| — | Otomasi model 3D via Blender | non-goal v1 | workstream terpisah |

Setiap fase punya rencana sendiri, ditulis setelah fase sebelumnya selesai.

## Global Constraints

- Lokasi kode: `02-workstreams/website-produk-berita/kode/` (semua path di bawah relatif ke folder ini). Monorepo: `apps/web` sekarang; `apps/svc` & `packages/shared` menyusul di F3.
- Bahasa antarmuka & pesan error: Bahasa Indonesia.
- Repo publik: tidak ada rahasia di kode; semua kunci lewat env, contoh di `.env.example` tanpa nilai asli.
- Tabel milik Payload saja di fase ini; prefix `svc_` dicadangkan untuk layanan Hono (F3). Jangan membuat tabel `svc_*` di sini.
- Peran: `admin`, `penulis`, `developer`. Status akun: `menunggu`, `disetujui`, `ditolak`, `dibekukan`.
- Artikel penulis & produk game developer **langsung terbit**; pengecualian: `bersponsor` → `menunggu-persetujuan`; `promo-jasa-web` & `kurasi` hanya admin.
- Akun baru (disetujui < 30 hari): maksimal **5** terbitan artikel per hari.
- Setiap produk & artikel **wajib punya sampul**.
- Demo web & model 3D hanya diisi admin; demo dimuat di `iframe` dari origin terpisah (`DEMO_ORIGIN`) hanya setelah klik "Main demo".
- Halaman berita tidak boleh mengimpor Three.js/GSAP/Lenis.
- Alur git mengikuti `docs/aturan/03-git-workflow.md`: satu branch fitur untuk seluruh fase, commit per task, PR di akhir.

## Review Focus

1. **Kontributor `menunggu`/`ditolak`/`dibekukan` memanggil REST API langsung** (`POST /api/artikel`) → harus 403, bukan hanya disembunyikan di UI. Tes di Task 4.
2. **Kontributor mengubah `role`/`status` dirinya sendiri lewat `PATCH /api/users/:id`** → nilai tidak berubah. Tes di Task 2.
3. **Kontributor membaca data rekening orang lain** lewat `GET /api/users/:id` → field `rekening` tidak ikut dikembalikan. Tes di Task 2.
4. **Dua artikel/produk dengan judul sama** → slug kedua otomatis `-2`, bukan error. Tes di Task 3.
5. **Brief berisi baris baru, emoji, `&`, `#`** → tautan WhatsApp ter-encode benar dan pesan utuh. Tes di Task 7.

---

### Task 1: Kerangka monorepo, Payload, database lokal, harness tes

**Files:**
- Create: `package.json` (Bun workspaces `["apps/*"]`), `docker-compose.dev.yml`, `.env.example`, `README.md`
- Create: `apps/web/` lewat `bunx create-payload-app@latest apps/web -t blank --db postgres --use-bun`
- Create: `apps/web/vitest.config.mts`, `apps/web/tests/helpers/payload.ts`, `apps/web/tests/int/kesehatan.int.spec.ts`
- Modify: `.gitignore` di root repo: tambahkan `**/node_modules`, `**/.next`, `**/.env`

**Interfaces:**
- Produces: `getTestPayload(): Promise<Payload>`, `bersihkan(payload: Payload): Promise<void>` (hapus semua dokumen di semua koleksi terdaftar), `buatUser(payload, data: Partial<User> & { role: User['role']; status?: User['status'] }): Promise<User>` (default `status: 'disetujui'`, email & password acak).
- Script: `bun run dev`, `bun run test:int` (Vitest, `tests/int/**/*.int.spec.ts`), `bun run test:e2e` (Playwright), `bun run db:up` (`docker compose -f ../../docker-compose.dev.yml up -d`).

- [ ] **Step 1:** `docker-compose.dev.yml` berisi satu layanan `db` dengan image `pgvector/pgvector:pg17`, port `5432`, dua database: `biinzz` dan `biinzz_test` (lewat skrip init). `.env.example`: `DATABASE_URI`, `DATABASE_URI_TEST`, `PAYLOAD_SECRET`, `PAYOUT_ENCRYPTION_KEY`, `ADMIN_EMAIL`, `WA_ADMIN`, `DEMO_ORIGIN`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `R2_*`.
- [ ] **Step 2: Tes gagal** `kesehatan.int.spec.ts`:

```ts
it('payload terhubung ke database tes', async () => {
  const payload = await getTestPayload()
  const res = await payload.find({ collection: 'users', limit: 1 })
  expect(res.totalDocs).toBe(0)
})
```

- [ ] **Step 3:** Jalankan `bun run db:up && bun run test:int` → gagal karena helper belum ada.
- [ ] **Step 4:** Tulis helper; `getTestPayload` memakai `DATABASE_URI_TEST` dan `bersihkan` di `beforeEach`.
- [ ] **Step 5:** `bun run test:int` → PASS. `bun run dev` → `/admin` menampilkan form buat admin pertama.
- [ ] **Step 6: Commit** `chore(web): kerangka monorepo, payload, db lokal, harness tes`

### Task 2: Koleksi Users: peran, status, pendaftaran aman, rekening terenkripsi

**Files:**
- Create: `apps/web/src/collections/Users/index.ts`, `apps/web/src/collections/Users/hooks.ts`, `apps/web/src/access/index.ts`, `apps/web/src/lib/enkripsi.ts`
- Test: `apps/web/tests/int/users.int.spec.ts`, `apps/web/tests/int/enkripsi.int.spec.ts`

**Interfaces:**
- Produces (access): `isAdmin(user: User | null | undefined): boolean`, `isKontributorAktif(user): boolean` (peran penulis/developer **dan** status `disetujui`), `adminAtauPemilik(field: string): Access` (admin → `true`; user lain → `{ [field]: { equals: user.id } }`; anonim → `false`).
- Produces (lib): `enkripsi(teks: string): string`, `dekripsi(sandi: string): string` (AES-256-GCM, kunci base64 32 byte dari `PAYOUT_ENCRYPTION_KEY`, keluaran `iv:tag:data` base64).
- Produces (field User): `nama`, `slug`, `role`, `status`, `disetujuiPada` (date), `alasanDaftar` (textarea), `bio`, `foto` (upload `media`), `namaStudio` (developer), `rekening` (group: `bank`, `nomor`, `atasNama`).

- [ ] **Step 1: Tes gagal** di `users.int.spec.ts`:
  - `pendaftar anonim selalu berstatus menunggu`: `payload.create({ collection:'users', data:{ role:'penulis', status:'disetujui', ... }, overrideAccess:false })` → hasil `status === 'menunggu'`.
  - `pendaftar anonim tidak bisa menjadi admin`: `role:'admin'` → melempar error.
  - `kontributor tidak bisa mengubah role/status sendiri`: penulis `menunggu` memanggil `update` dirinya dengan `{ status:'disetujui', role:'admin' }`, `overrideAccess:false, user` → dokumen tetap `menunggu` & `penulis`.
  - `admin menyetujui mengisi disetujuiPada`: update status → `disetujuiPada` terisi tanggal hari ini.
  - `rekening hanya terbaca pemilik dan admin`: penulis A `findByID` penulis B dengan `overrideAccess:false` → `rekening` undefined; A membaca dirinya → `rekening.nomor === '1234567890'`.
  - `nomor rekening tersimpan terenkripsi`: query SQL mentah `select rekening_nomor from users` → bukan `'1234567890'`.
- [ ] **Step 2:** Tes `enkripsi.int.spec.ts`: `dekripsi(enkripsi('abc')) === 'abc'`; dua kali `enkripsi('abc')` hasilnya berbeda (IV acak).
- [ ] **Step 3:** Jalankan `bun run test:int` → FAIL.
- [ ] **Step 4:** Implementasi. Akses koleksi: `create` publik; `read` publik untuk profil (field sensitif dibatasi field-level access); `update` → `adminAtauPemilik('id')`; `delete` admin; `admin` (masuk panel) → admin atau `isKontributorAktif`. Field `role`, `status`, `disetujuiPada` punya `access.update` admin saja. Hook `beforeChange` `paksaPendaftaranAman` (non-admin create → tolak `role` admin, paksa `status: 'menunggu'`) dan `catatPersetujuan`. Field `rekening.nomor` dienkripsi di `beforeChange`, didekripsi di `afterRead`.
- [ ] **Step 5:** `bun run test:int` → PASS.
- [ ] **Step 6: Commit** `feat(web): koleksi users dengan peran, status, rekening terenkripsi`

### Task 3: Media, slug unik, Kategori, Jenis Produk

**Files:**
- Create: `apps/web/src/collections/Media.ts`, `apps/web/src/collections/Kategori.ts`, `apps/web/src/collections/JenisProduk.ts`, `apps/web/src/lib/slug.ts`
- Modify: `apps/web/src/payload.config.ts` (daftarkan koleksi; `s3Storage` R2 aktif hanya bila `R2_BUCKET` terisi)
- Test: `apps/web/tests/int/slug.int.spec.ts`, `apps/web/tests/int/media.int.spec.ts`

**Interfaces:**
- Produces: `buatSlug(teks: string): string` (huruf kecil, ASCII, tanda hubung), `fieldSlug(sumber: string): Field` (field `slug` unik + hook `beforeValidate` yang menambah `-2`, `-3`, … bila bentrok dalam koleksi yang sama).
- Produces: koleksi `media` (gambar saja: `image/jpeg|png|webp|avif`, maks 5 MB; create oleh admin atau `isKontributorAktif`), `kategori` (`nama`, `slug`; tulis admin), `jenis-produk` (`nama`, `slug`; tulis admin; seed `game`, `website-aplikasi`, `template`, `lainnya`).

- [ ] **Step 1: Tes gagal:** `buatSlug('Review Game: Seru & Lucu!') === 'review-game-seru-lucu'`; dua kategori bernama `Game` → slug `game` dan `game-2`; upload `.svg` oleh penulis → ditolak; upload png 6 MB → ditolak; penulis `menunggu` upload png → ditolak.
- [ ] **Step 2:** `bun run test:int` → FAIL.
- [ ] **Step 3:** Implementasi + seed jenis produk lewat `onInit` (idempoten).
- [ ] **Step 4:** `bun run test:int` → PASS.
- [ ] **Step 5: Commit** `feat(web): media, slug unik, kategori, jenis produk`

### Task 4: Artikel & aturan terbit

**Files:**
- Create: `apps/web/src/collections/Artikel/index.ts`, `apps/web/src/collections/Artikel/hooks.ts`
- Modify: `apps/web/src/collections/Users/hooks.ts` (tambah `turunkanKontenAkunBeku`)
- Test: `apps/web/tests/int/artikel.int.spec.ts`

**Interfaces:**
- Consumes: `isAdmin`, `isKontributorAktif`, `adminAtauPemilik`, `fieldSlug`.
- Produces (field Artikel): `judul`, `slug`, `sampul` (wajib), `ringkasan`, `konten` (lexical), `kategori` (relasi), `penulis` (relasi users, otomatis `req.user` untuk non-admin), `jenis` (`biasa` | `bersponsor` | `promo-jasa-web` | `kurasi`, default `biasa`), `status` (`draf` | `terbit` | `menunggu-persetujuan` | `diturunkan`), `tanggalTerbit`, `sumberUrl` (untuk `kurasi`), `produkTerkait` (relasi produk, opsional), `paketTerkait` (relasi paket, opsional).
- Produces (hook): `aturStatusTerbit: CollectionBeforeChangeHook` di `Artikel/hooks.ts`.

- [ ] **Step 1: Tes gagal:**
  - `penulis disetujui langsung terbit`: create `status:'terbit'` → tersimpan `terbit`, `tanggalTerbit` terisi.
  - `penulis menunggu ditolak` (Review Focus #1): create `overrideAccess:false` → melempar `Forbidden`. Sama untuk `ditolak` & `dibekukan`.
  - `bersponsor masuk antrean`: `jenis:'bersponsor', status:'terbit'` → tersimpan `menunggu-persetujuan`.
  - `promo-jasa-web & kurasi hanya admin`: penulis → error berpesan `Jenis ini hanya untuk admin`.
  - `penulis tidak bisa menaikkan artikel yang diturunkan`: dokumen `diturunkan` → update ke `terbit` oleh penulis → error.
  - `batas 5 terbitan per hari akun baru`: penulis `disetujuiPada` 3 hari lalu menerbitkan ke-6 hari ini → error `Batas 5 terbitan per hari untuk akun baru`; penulis `disetujuiPada` 40 hari lalu → terbitan ke-6 berhasil.
  - `publik hanya melihat yang terbit`: `find` tanpa user → hanya `status:'terbit'`.
  - `penulis hanya mengubah miliknya`: penulis A update artikel B → `Forbidden`.
  - `akun dibekukan menurunkan kontennya`: admin set penulis → `dibekukan` → semua artikelnya `diturunkan`.
- [ ] **Step 2:** `bun run test:int` → FAIL.
- [ ] **Step 3:** Implementasi. `access.read`: admin semua; selain itu `status = terbit` ATAU `penulis = user.id`. `create`: admin atau `isKontributorAktif` dengan peran penulis. Batas harian dihitung dengan `payload.count` (bukan Redis) atas artikel `penulis = user, tanggalTerbit >= awal hari WIB`.
- [ ] **Step 4:** `bun run test:int` → PASS.
- [ ] **Step 5: Commit** `feat(web): koleksi artikel dan aturan terbit`

### Task 5: Produk (katalog umum + game developer)

**Files:**
- Create: `apps/web/src/collections/Produk/index.ts`, `apps/web/src/collections/Produk/hooks.ts`, `apps/web/src/lib/validasi.ts`
- Modify: `apps/web/src/collections/Users/hooks.ts` (`turunkanKontenAkunBeku` ikut menurunkan produk)
- Test: `apps/web/tests/int/produk.int.spec.ts`, `apps/web/tests/int/validasi.int.spec.ts`

**Interfaces:**
- Produces (lib): `adalahUrlYoutube(url: string): boolean` (`youtube.com/watch?v=`, `youtu.be/`, `youtube.com/shorts/`), `idYoutube(url: string): string | null`.
- Produces (field Produk): `nama`, `slug`, `jenis` (relasi `jenis-produk`), `sampul` (wajib), `deskripsi` (lexical), `spesifikasi` (array `{label, nilai}`), `galeri` (array upload media), `trailerUrl` (validasi YouTube), `tautanToko` (array `{platform: 'play-store'|'app-store'|'steam'|'itch-io'|'lainnya', url}`), `demoUrl` (update admin saja; harus diawali `DEMO_ORIGIN`), `pemilik` (relasi users; otomatis untuk non-admin), `unggulan` (checkbox admin, untuk beranda), `status` (`draf` | `terbit` | `diturunkan`).

- [ ] **Step 1: Tes gagal:** developer disetujui membuat produk jenis `game` → `terbit`; developer membuat jenis `template` → error `Developer hanya bisa menambahkan game`; developer mengisi `demoUrl` → nilai diabaikan (tetap kosong); admin mengisi `demoUrl` di luar `DEMO_ORIGIN` → error validasi; penulis membuat produk → `Forbidden`; `adalahUrlYoutube('https://youtu.be/abc123') === true`, `adalahUrlYoutube('https://vimeo.com/1') === false`; developer dibekukan → produknya `diturunkan`.
- [ ] **Step 2:** `bun run test:int` → FAIL.
- [ ] **Step 3:** Implementasi.
- [ ] **Step 4:** `bun run test:int` → PASS.
- [ ] **Step 5: Commit** `feat(web): koleksi produk untuk katalog umum dan game developer`

### Task 6: Paket, Brief, FAQ, Laporan, ringkasan dashboard admin, notifikasi email

**Files:**
- Create: `apps/web/src/collections/Paket.ts`, `Brief.ts`, `Faq.ts`, `Laporan.ts` (di `apps/web/src/collections/`)
- Create: `apps/web/src/lib/dashboard.ts`, `apps/web/src/components/admin/RingkasanDashboard.tsx`
- Modify: `apps/web/src/payload.config.ts` (`admin.components.beforeDashboard`, `email: resendAdapter` bila `RESEND_API_KEY` ada), `apps/web/src/collections/Users/hooks.ts` (`beritahuAdminPendaftar`)
- Test: `apps/web/tests/int/dashboard.int.spec.ts`, `apps/web/tests/int/koleksi-publik.int.spec.ts`

**Interfaces:**
- Produces (field): **Paket** `nama`, `hargaMulai` (angka rupiah), `fitur` (array teks), `contohHasil` (relasi produk, banyak), `urutan`; tulis admin, baca publik. **Brief** `nama`, `kontakWa`, `namaUsaha`, `paket` (relasi, opsional), `jenisWebsite` (`company-profile` | `toko-online` | `landing-page` | `aplikasi-web` | `lainnya`), `keinginanDesain` (textarea, maks 2000), `anggaranKisaran` (`<2jt` | `2-5jt` | `5-10jt` | `>10jt` | `belum-tahu`), `status` (`baru` | `dihubungi` | `selesai`); create publik, baca/ubah admin. **Faq** `pertanyaan`, `jawaban`, `urutan`. **Laporan** `jenisTarget` (`artikel` | `produk`), `idTarget`, `alasan`, `status` (`baru` | `ditangani`); create publik, baca admin.
- Produces: `ringkasanDashboard(payload: Payload): Promise<{ pendaftarMenunggu: number; laporanBaru: number; briefBaru: number; menungguPersetujuan: number }>`.

- [ ] **Step 1: Tes gagal:** data seed (2 user `menunggu`, 1 laporan `baru`, 1 laporan `ditangani`, 3 brief `baru`, 1 artikel `menunggu-persetujuan`) → `ringkasanDashboard` = `{2,1,3,1}`; anonim tidak bisa `find` brief; anonim bisa `create` brief; pendaftaran baru memanggil `payload.sendEmail` sekali dengan `to: ADMIN_EMAIL` dan subjek `Pendaftar baru: <nama> (<role>)` (spy `vi.spyOn(payload, 'sendEmail')`).
- [ ] **Step 2:** `bun run test:int` → FAIL.
- [ ] **Step 3:** Implementasi. Komponen menampilkan empat angka dengan tautan ke daftar terfilter (mis. `/admin/collections/users?where[status][equals]=menunggu`).
- [ ] **Step 4:** `bun run test:int` → PASS; buka `/admin` dan pastikan empat kartu tampil.
- [ ] **Step 5: Commit** `feat(web): paket, brief, faq, laporan, ringkasan dashboard admin`

### Task 7: Layout situs, Turnstile, alur Jasa Web → Brief → WhatsApp

**Files:**
- Create: `apps/web/src/app/(situs)/layout.tsx` (header: Produk, Berita, Jasa Web, Tentang, Kontak; footer: FAQ, Daftar Kontributor)
- Create: `apps/web/src/lib/whatsapp.ts`, `apps/web/src/lib/turnstile.ts`
- Create: `apps/web/src/app/(situs)/jasa-web/page.tsx`, `apps/web/src/app/(situs)/jasa-web/brief/page.tsx`, `apps/web/src/app/(situs)/jasa-web/brief/actions.ts`
- Test: `apps/web/tests/int/whatsapp.int.spec.ts`, `apps/web/tests/e2e/brief-ke-whatsapp.e2e.spec.ts`

**Interfaces:**
- Produces: `buatTautanWhatsApp(nomorAdmin: string, brief: { id: number | string; nama: string; namaUsaha: string; paketNama?: string; jenisWebsite: string; anggaranKisaran: string; keinginanDesain: string }): string` → `https://wa.me/<nomorAdmin>?text=<encodeURIComponent(pesan)>`; label (bukan kode) untuk jenis & anggaran; `keinginanDesain` dipotong 500 karakter + `…`.
- Produces: `verifikasiTurnstile(token: string, ip?: string): Promise<boolean>` (POST `https://challenges.cloudflare.com/turnstile/v0/siteverify`).
- Produces: server action `kirimBrief(formData: FormData): Promise<{ ok: false; pesan: string } | never>` (sukses → `redirect(tautanWa)`).

Pesan WhatsApp (salin persis):

```text
Halo, saya ingin konsultasi pembuatan website.
No. brief: #<id>
Nama: <nama>
Usaha: <namaUsaha>
Paket: <paketNama atau "Belum memilih">
Jenis website: <label jenis>
Anggaran: <label anggaran>
Keinginan desain: <keinginanDesain>
```

- [ ] **Step 1: Tes gagal** `whatsapp.int.spec.ts`: hasil diawali `https://wa.me/6281234567890?text=`; `decodeURIComponent` dari parameter `text` sama persis dengan pesan di atas untuk data contoh; keinginan desain `"Warna biru & hijau\n#minimalis 😊"` kembali utuh setelah decode (Review Focus #5); teks 600 karakter dipotong jadi 500 + `…`.
- [ ] **Step 2: Tes e2e gagal** `brief-ke-whatsapp.e2e.spec.ts`: dari `/` klik **Lihat paket** → `/jasa-web`; klik **Pilih paket** pada paket pertama → form brief dengan paket terisi; isi & kirim → navigasi ke URL yang diawali `https://wa.me/` dan memuat `No.%20brief`; brief tersimpan berstatus `baru`. Pakai kunci uji Turnstile Cloudflare (sitekey `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`).
- [ ] **Step 3:** Jalankan `bun run test:int` & `bun run test:e2e` → FAIL.
- [ ] **Step 4:** Implementasi. Halaman paket menampilkan `Mulai dari Rp<harga>` (format `id-ID`), fitur, dan contoh hasil.
- [ ] **Step 5:** Kedua tes → PASS.
- [ ] **Step 6: Commit** `feat(web): layout situs dan alur jasa web ke whatsapp`

### Task 8: Beranda, katalog produk, detail produk, halaman developer

**Files:**
- Create: `apps/web/src/lib/data.ts`, `apps/web/src/components/KartuSampul.tsx`, `apps/web/src/components/DemoGame.tsx`
- Create: `apps/web/src/app/(situs)/page.tsx`, `apps/web/src/app/(situs)/produk/page.tsx`, `apps/web/src/app/(situs)/produk/[slug]/page.tsx`, `apps/web/src/app/(situs)/developer/[slug]/page.tsx`
- Test: `apps/web/tests/e2e/beranda-ke-play-store.e2e.spec.ts`, `apps/web/tests/e2e/demo-game.e2e.spec.ts`

**Interfaces:**
- Produces (`data.ts`, semua hanya status `terbit`): `ambilProdukUnggulan(limit: number)`, `ambilProduk(opsi: { jenis?: string })`, `ambilProdukBySlug(slug: string)`, `ambilDeveloperBySlug(slug: string)` (user `developer` + produknya), `ambilArtikelTerbaru(limit: number)`.
- Produces: `<KartuSampul href judul sampul label? />` (dipakai lagi di Task 9), `<DemoGame url judul />` (tombol **Main demo**; `iframe` dengan `sandbox="allow-scripts allow-same-origin allow-pointer-lock"` dan `allow="fullscreen"` dirender hanya setelah klik).

- [ ] **Step 1: Tes e2e gagal:** dari `/`, bagian **Untuk Gamer** menampilkan game unggulan; klik kartu game (klik 1) → detail; tombol utama **Main / Download di Play Store** (klik 2) memiliki `href` ke `play.google.com`. Beranda juga punya bagian **Untuk Bisnis** dengan tombol **Lihat paket** dan 3 berita terbaru. `demo-game`: sebelum klik tidak ada `iframe`; setelah klik **Main demo** ada `iframe` dengan `src` = `demoUrl`. Produk tanpa `demoUrl` tidak menampilkan tombol demo. Produk `diturunkan` → 404.
- [ ] **Step 2:** `bun run test:e2e` → FAIL.
- [ ] **Step 3:** Implementasi. Beranda memakai gambar hero statis sebagai tempat showcase 3D (diganti di F6). Detail produk: sampul, trailer (embed YouTube `youtube-nocookie.com` dari `idYoutube`), galeri, spesifikasi, developer (tautan ke `/developer/[slug]`), tombol toko lain di bawah tombol utama. Katalog: filter jenis via `?jenis=`.
- [ ] **Step 4:** `bun run test:e2e` → PASS.
- [ ] **Step 5: Commit** `feat(web): beranda, katalog, detail produk, halaman developer`

### Task 9: Portal berita, profil penulis, tombol laporkan

**Files:**
- Create: `apps/web/src/app/(situs)/berita/page.tsx`, `apps/web/src/app/(situs)/berita/[slug]/page.tsx`, `apps/web/src/app/(situs)/penulis/[slug]/page.tsx`, `apps/web/src/components/TombolLaporkan.tsx`, `apps/web/src/app/(situs)/laporkan/actions.ts`
- Modify: `apps/web/src/lib/data.ts` (`ambilArtikel(opsi: { kategori?: string; q?: string; halaman?: number })`, `ambilArtikelBySlug(slug)`, `ambilPenulisBySlug(slug)`)
- Test: `apps/web/tests/e2e/berita.e2e.spec.ts`

**Interfaces:**
- Consumes: `KartuSampul`, `verifikasiTurnstile`.
- Produces: server action `kirimLaporan(formData: FormData): Promise<{ ok: boolean; pesan: string }>`.

- [ ] **Step 1: Tes e2e gagal:** `/berita` menampilkan kartu bersampul 12 per halaman, filter kategori via `?kategori=`; pencarian `?q=` mencocokkan judul/ringkasan (teks biasa; semantik di F3); artikel `diturunkan` dan `menunggu-persetujuan` tidak muncul di daftar dan detailnya 404; detail artikel menampilkan nama penulis tertaut ke `/penulis/[slug]`; artikel dengan `paketTerkait` menampilkan CTA ke `/jasa-web/brief?paket=<id>`, dengan `produkTerkait` menampilkan kartu produk; artikel `kurasi` menampilkan label **Kurasi** dan tautan sumber `rel="nofollow noopener"`; **Laporkan** → isi alasan → pesan `Terima kasih, laporan Anda kami terima` dan laporan tersimpan. Tidak ada request ke chunk yang memuat `three` di halaman berita (periksa `page.on('request')`).
- [ ] **Step 2:** `bun run test:e2e` → FAIL.
- [ ] **Step 3:** Implementasi.
- [ ] **Step 4:** `bun run test:e2e` → PASS.
- [ ] **Step 5: Commit** `feat(web): portal berita, profil penulis, laporkan konten`

### Task 10: Daftar kontributor, halaman statis, SEO dasar

**Files:**
- Create: `apps/web/src/app/(situs)/daftar/page.tsx`, `apps/web/src/app/(situs)/daftar/actions.ts`, `apps/web/src/app/(situs)/tentang/page.tsx`, `apps/web/src/app/(situs)/kontak/page.tsx`, `apps/web/src/app/(situs)/faq/page.tsx`, `apps/web/src/app/sitemap.ts`, `apps/web/src/app/robots.ts`
- Modify: halaman detail (produk, berita, developer, penulis) → `generateMetadata` dengan Open Graph sampul; JSON-LD `Article` di detail berita dan `VideoGame` di detail produk ber-jenis game
- Test: `apps/web/tests/e2e/daftar-kontributor.e2e.spec.ts`, `apps/web/tests/int/sitemap.int.spec.ts`

**Interfaces:**
- Produces: server action `daftarKontributor(formData: FormData): Promise<{ ok: true } | { ok: false; pesan: string }>` (field: nama, email, password, peran `penulis|developer`, alasanDaftar; Turnstile wajib).

- [ ] **Step 1: Tes gagal:** daftar sebagai penulis → pesan `Pendaftaran diterima. Akun Anda akan aktif setelah disetujui admin.`; login ke `/admin` sebagai akun itu → ditolak masuk panel sampai admin menyetujui; setelah disetujui → bisa masuk; menu panel hanya menampilkan Artikel & Media (developer: Produk & Media), dan daftar Artikel/Produk hanya berisi miliknya. Email sudah terdaftar → pesan `Email sudah terdaftar`. `sitemap()` memuat URL artikel/produk `terbit` saja, tanpa yang `diturunkan` & `kurasi`. Kontak menampilkan tombol WhatsApp (`WA_ADMIN`) dan form; FAQ dirender dari koleksi `faq` terurut `urutan`.
- [ ] **Step 2:** `bun run test:int && bun run test:e2e` → FAIL.
- [ ] **Step 3:** Implementasi. Atur `admin.hidden` per peran di koleksi agar panel kontributor ringkas.
- [ ] **Step 4:** Semua tes → PASS. Jalankan juga `bun run build` → sukses tanpa error tipe.
- [ ] **Step 5: Commit** `feat(web): daftar kontributor, halaman statis, sitemap & metadata`

---

## Selesai Fase 1 bila

- `bun run test:int`, `bun run test:e2e`, dan `bun run build` hijau.
- Admin bisa: menyetujui pendaftar dari kartu dashboard, membuat paket/FAQ/kategori/produk, menurunkan konten, melihat brief & laporan.
- Kontributor bisa: daftar, (setelah disetujui) menulis artikel atau menambah game, dan konten langsung tampil di situs.
- PR fase dibuat & di-merge sesuai `docs/aturan/03-git-workflow.md`; README & LOG workstream diperbarui.
