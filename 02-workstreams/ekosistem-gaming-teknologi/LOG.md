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

### FND-04 Users, media, site settings, migrasi awal, seed dev
- **Dikerjakan:**
  - koleksi `users`:
    - peran, status, `canManageAds`, slug penulis unik, bio, avatar;
    - field access admin+ untuk peran, status, dan izin iklan;
    - aturan super-admin di `src/domain/pengguna/aturan.ts`;
    - login: tolak akun nonaktif, kunci setelah 5x gagal;
    - pengguna pertama menjadi super-admin;
  - koleksi `media`: MIME whitelist, ≤5 MB, nama acak, webp + ukuran turunan, `uploadedBy`;
  - global `site-settings`, termasuk kill switch iklan;
  - migrasi awal `20261214_085803_awal` + `prodMigrations`;
  - `npm run seed:dev`.
- **Keputusan kecil:** harness test integrasi (Vitest projects, DB `_test` dibuat ulang setiap run, `pg` sebagai devDependency) ditarik dari FND-07 ke sini, karena backlog FND-04 meminta test integrasi akses dan upload. FND-07 tinggal Playwright.
- **Temuan & perbaikan:**
  - nama pengguna kembar membuat slug bentrok, jadi slug kini diberi sufiks `-2`, `-3`, ...;
  - `payload run` tidak menunggu promise, jadi seed memakai top-level await;
  - `hasRole` sebagai type guard membuat tipe menjadi `never` saat hasilnya false, jadi diubah menjadi boolean biasa.
- **Belum:** audit log untuk perubahan peran/status menunggu koleksi `audit-logs` di EDT-03.
- **Verifikasi:**
  - 54 test lulus (30 unit + 24 integrasi: IDOR antar-contributor, eskalasi peran, aturan super-admin, akun nonaktif, lockout, SVG ditolak, file palsu ditolak, >5 MB ditolak, nama acak + webp);
  - migrasi diuji di DB kosong (11 tabel);
  - seed idempoten dan menolak berjalan di production;
  - REST publik: list users 403, register publik 403;
  - lint, typecheck, build ✓.
- **PR:** #23

### FND-07 Playwright E2E smoke
- **Urutan diubah:** FND-07 dan FND-06 dikerjakan sebelum FND-05. Alasannya, FND-05 (design system) butuh arahan visual dari user (aturan antislop R-37), sementara repo belum punya `DESIGN.md` dan PDF tidak memuat arahan visual.
- **Dikerjakan:**
  - `@playwright/test` 1.66.0 + Chromium;
  - `playwright.config.ts`: port 3100, proyek desktop + mobile (Pixel 7); lokal `next dev`, CI `next start`;
  - `tests/e2e/smoke.e2e.ts` (5 skenario × 2 perangkat).
- **Temuan:** `/admin` langsung me-redirect dan dikompilasi lambat di dev, sehingga test menunggu URL login/create-first-user, bukan event load.
- **Verifikasi:**
  - lokal dev: 10/10 lulus;
  - simulasi CI (DB baru, `npm run build`, `CI=1`): 10/10 lulus, dan migrasi `20261214_085803_awal` dijalankan otomatis oleh `next start`;
  - lint dan typecheck ✓.
- **PR:** #24

### FND-06 CI GitHub Actions
- **Dikerjakan:**
  - `.github/workflows/ci-web.yml`, hanya berjalan bila kode web atau workflow berubah;
  - urutan job: Postgres 17 service → `npm ci` → audit dependensi produksi (gagal pada high/critical) → format → lint → typecheck → unit + integrasi → build → E2E Playwright memakai `next start` (migrasi otomatis di DB kosong);
  - laporan Playwright diunggah bila gagal;
  - permission `contents: read`.
- **Temuan audit:**
  - 4 high: sharp 0.35.4 (librsvg) dinaikkan ke 0.35.6; happy-dom ≤20.14.6 (lewat `@lexical/headless`) di-`overrides` ke 21.0.4, versi yang dipakai Lexical upstream terbaru;
  - 5 moderate tersisa: esbuild lewat drizzle-kit, alat dev migrasi, tidak ada di runtime production; dicatat dan dipantau.
- **Verifikasi lokal setelah perubahan dependensi:** 54 test, build, dan 10 E2E lulus. Run CI pertama: lihat PR.
- **PR:** #25

## 2026-12-15

### FND-05: design system dan layout publik
- **Perintah user:** "yang 3 kasih desain warna yang cocok dengan dunia gaming". Pilihan 3: dasar terang, font judul berkarakter, satu aksen gaming yang kuat, toggle terang/gelap.
- **Dikerjakan:**
  - `DESIGN.md`: aksen **Magma** (`#F2501A` terang, `#FF6A33` gelap) di atas netral kertas/tinta; motif "potongan HUD"; font Chakra Petch (judul) dan Plus Jakarta Sans (isi); dial ENERGY 2 / RHYTHM 2 / MOTION 1;
  - token terang/gelap di `globals.css`, dengan test kontras otomatis untuk semua pasangan token (teks ≥4.5, non-teks ≥3);
  - komponen `Tombol`, `Kartu`, `Lencana`, `Masukan`;
  - layout publik: header, nav desktop, menu mobile (Escape menutup, fokus kembali ke tombol), toggle tema (tersimpan, ikut preferensi sistem), footer yang hanya menampilkan data asli dari pengaturan situs, skip link;
  - beranda placeholder jujur ("Segera hadir"), tanpa konten palsu.
- **Temuan:**
  - test token menangkap cincin fokus terang di atas aksen yang gagal 3:1 di mode gelap. Aturannya sekarang: di atas isi aksen, cincin fokus memakai `di-aksen`;
  - build macet karena beranda membaca DB saat prerender. Layout situs kini dirender per request;
  - cek visual menemukan sudut HUD kartu yang tampak seperti garis nyasar. Diganti segitiga aksen solid.
- **Verifikasi:**
  - format, lint, typecheck ✓;
  - 105 test unit + integrasi ✓;
  - build ✓;
  - 22 E2E ✓, lokal dan simulasi CI dengan DB baru;
  - cek visual terang/gelap di 1280 px dan 375 px ✓.
- **Hasil / status:** W1 selesai 7/7. W2 menunggu persetujuan user.
- **PR:** #26

### W2 disetujui, PUB-01 kategori, tag, artikel
- **Perintah user:** "setuju lanjut W2".
- **Dikerjakan:**
  - koleksi `categories` dan `tags` (slug unik otomatis; kategori yang masih dipakai artikel tidak bisa dihapus) dan `articles` (field TDD §4.1, indeks gabungan status/publishedAt, versions maks. 50);
  - akses sesuai matriks TDD §5.2: visitor hanya artikel publik; contributor hanya draft miliknya, dengan penulis dipaksa ke dirinya dan status/sponsored tidak bisa diubahnya; hapus hanya draft (admin+ atau pemilik), editor tidak bisa menghapus;
  - hook waktu baca (200 kata/menit) dan publishedAt otomatis; URL sumber/canonical wajib http(s);
  - helper slug unik bersama (`src/lib/slug-unik.ts`), dipakai juga oleh Users;
  - migrasi `20261215_022919_artikel_kategori_tag`;
  - seed 10 kategori dokumen induk (idempoten) dan 3 artikel contoh dev yang jelas ditandai "Contoh dev".
- **Keputusan:** sampai W3, status artikel diatur langsung oleh editor+ dari admin (backlog: "tanpa workflow"). W3 menguncinya ke endpoint transisi.
- **Temuan:** import map admin belum memuat komponen Lexical, sehingga editor isi artikel tidak tampil, tanpa error build atau test. Ini ketahuan lewat klik-uji panel admin. Import map diregenerasi, dan CI kini gagal bila types atau import map tidak sinkron.
- **Verifikasi:**
  - 129 test unit + integrasi (termasuk 15 test akses artikel) ✓;
  - typecheck, lint, format ✓;
  - migrasi dan seed di DB baru ✓;
  - build dan 22 E2E mode CI ✓;
  - klik-uji admin (buat kategori dan artikel; visitor tidak melihat draft) ✓.
- **PR:** #27

### PUB-02 daftar berita, kategori, tag
- **Dikerjakan:**
  - halaman `/berita`, `/kategori/[slug]`, `/tag/[slug]`: 12 per halaman, paginasi sebelum/berikutnya, state kosong yang jujur, metadata judul;
  - `KartuArtikel`: gambar `next/image` ukuran w800, kategori, label "Konten Bersponsor", tanggal WIB, waktu baca, seluruh kartu bisa diklik. Kartu tanpa gambar memakai blok dekoratif agar tinggi baris seragam;
  - query visitor di `src/lib/berita/query.ts`, dengan field kartu saja (tanpa isi artikel);
  - artikel `scheduled` kini mengisi `publishedAt` = jadwal, agar urutan daftar benar.
- **Keputusan:** menu "Berita" belum ditambahkan. Kartu menaut ke `/berita/[slug]` yang dibangun di PUB-03, sehingga menu baru muncul bersama halaman detail.
- **Temuan:**
  - seed atau script `payload run` di mode dev menandai DB sebagai "dev push", sehingga `next start` berhenti menunggu konfirmasi. Untuk cek lokal mode production, jalankan `next start` dulu (migrasi), baru isi data;
  - test skip link sesekali timeout di mode dev karena kompilasi halaman pertama. Di mode CI (`next start`) stabil.
- **Verifikasi:**
  - 145 test unit + integrasi ✓;
  - build ✓;
  - 30 E2E mode CI di DB baru ✓;
  - cek visual 14 artikel contoh (desktop terang, mobile gelap, kategori, tag) tanpa error konsol ✓.
- **PR:** #28

### PUB-03 detail artikel dan halaman penulis
- **Perintah user:** "lanjutkan hingga tuntas" (selesaikan W2).
- **Dikerjakan:**
  - `/berita/[slug]`: kategori, label "Konten Bersponsor", penulis, tanggal, waktu baca, gambar utama (w1200, priority), isi, daftar sumber, tag, dan maks. 3 artikel terkait (kategori sama, hanya publik);
  - `/penulis/[slug]`: hanya untuk penulis yang punya artikel publik, dengan field publik saja;
  - menu "Berita" ditambahkan; status aktif juga berlaku di halaman turunannya;
  - gaya isi artikel (`.isi-artikel`) di `globals.css`;
  - E2E berbasis data (detail, draft 404, penulis, klik kartu) dengan data yang disiapkan lewat REST.
- **Temuan keamanan:** konverter tautan bawaan Lexical merender `href` apa adanya, sehingga tautan `javascript:` dari contributor bisa lolos ke halaman publik. Kini disaring oleh `hrefAman`, dengan test unit dan E2E.
- **Verifikasi:**
  - 160 test unit + integrasi ✓;
  - build dan 38 E2E mode CI di DB baru ✓;
  - cek visual detail (desktop terang, mobile gelap) tanpa error konsol ✓.
- **PR:** #29

### PUB-04 layanan, portofolio, halaman CMS
- **Dikerjakan:**
  - koleksi `services`, `portfolio-items`, `pages`, dengan akses TDD §5.2 (admin+ mengelola, visitor hanya `published`, editor tidak bisa);
  - halaman `/layanan` (+detail dengan tombol email bila email kontak diisi), `/portofolio` (+detail dengan galeri dan tautan proyek aman), `/tentang`, dan empat halaman legal;
  - menu kini Beranda, Berita, Layanan, Portofolio, plus Tentang bila terbit. Footer menampilkan tautan legal yang terbit saja;
  - seed 8 layanan dokumen induk; migrasi `20261215_043220_layanan_portofolio_halaman`.
- **Keputusan:**
  - isi halaman legal tidak dibuat oleh AI; route siap, isi ditulis pemilik (sebelum rilis W5);
  - field `icon` layanan (TDD §4.1) diganti penanda nomor bergaya HUD (01–08), agar tidak membuat ikon generik. Ikon bisa ditambahkan nanti bila ada aset.
- **Temuan:** lint menangkap seed layanan yang di-import tetapi belum dipanggil di `seed/dev.ts`; sudah diperbaiki.
- **Verifikasi:**
  - 166 test unit + integrasi ✓;
  - build dan 46 E2E mode CI ✓;
  - cek visual (desktop, 768 px gelap, mobile) tanpa overflow dan tanpa error konsol ✓.
- **PR:** #30

### PUB-05 beranda
- **Dikerjakan:**
  - beranda baru: hero dari pengaturan situs (grup `hero`: judul + subjudul, dengan judul bawaan bila kosong), CTA "Baca berita" dan "Lihat layanan";
  - "Berita terbaru": 1 kartu utama besar + maks. 5 kartu;
  - "Layanan kami": maks. 4 layanan bernomor;
  - CTA penutup (email tim bila diisi, selain itu ke layanan);
  - tiap bagian punya state kosong yang jujur; label "Segera hadir" dihapus karena situs sudah berisi;
  - komponen `KartuLayanan` dipakai bersama `/layanan`;
  - migrasi `20261215_044026_hero_beranda`.
- **Keputusan:** "berita unggulan" = artikel terbaru. TDD §4.1 tidak punya field unggulan; pin manual bisa ditambahkan bila dibutuhkan.
- **Temuan:** kartu artikel dengan isi pendek tidak memenuhi kolom (item `flex` tanpa `w-full`). Ini juga berlaku di halaman daftar, dan sudah diperbaiki.
- **Verifikasi:**
  - 166 test unit + integrasi ✓;
  - build dan 50 E2E mode CI ✓;
  - cek visual desktop terang dan mobile gelap ✓.
- **PR:** #31

### PUB-06 form kontak & pasang iklan
- **Dikerjakan:**
  - koleksi `contact-leads` (TDD §4.1) + migrasi `20261215_045430_contact_leads`; create publik ditutup, kelola admin+, IP disimpan sebagai hash;
  - skema Zod `validasiLead` dengan pesan galat per bidang dalam Bahasa Indonesia;
  - server action `kirimKontak` / `kirimPasangIklan` → `prosesLead`: honeypot, validasi, Turnstile (opsional via env, gagal-tertutup), batas 5/jam per IP, simpan, log notifikasi;
  - halaman `/kontak` (form + kontak langsung dari pengaturan situs) dan `/pasang-iklan` (4 format slot sesuai TDD, tanpa harga karena paket dibahas langsung);
  - komponen form `AreaTeks`, `Pilihan`, `Centang`; form memakai `useActionState`, nilai isian dipertahankan saat galat, fokus pindah ke pesan hasil;
  - menu: "Kontak" ditambahkan; menu desktop kini mulai di `lg` (1024 px) agar 6 tautan muat; footer: tautan "Pasang iklan";
  - CTA beranda dan detail layanan kini menuju `/kontak` (detail layanan memilih layanannya otomatis).
- **Keputusan:**
  - notifikasi email belum dibuat karena adapter email belum ada; lead tetap tersimpan dan tercatat di log;
  - Turnstile tidak wajib di dev/CI; perlu diisi sebelum rilis.
- **Temuan:** bidang kosong sempat menampilkan "Nama minimal 2 karakter"; kini "Nama wajib diisi" (ada test).
- **Verifikasi:**
  - 189 test unit + integrasi ✓ (termasuk 8 test integrasi lead: honeypot, rate limit, layanan tak terbit, akses API);
  - build dan 56 E2E mode CI ✓;
  - cek visual `/kontak` desktop, state galat mobile, `/pasang-iklan`, header 900 px ✓.
- **PR:** #32

### PUB-07 SEO teknis
- **Dikerjakan:**
  - helper `susunMetadata`/`metadataSeo`: title, description, canonical, Open Graph (siteName, locale `id_ID`), Twitter card, di semua halaman publik;
  - `metadataBase` dari `NEXT_PUBLIC_SITE_URL`; SEO bawaan (judul, deskripsi, gambar OG) dari pengaturan situs;
  - paginasi: canonical `?halaman=n` dan judul "(halaman n)" agar tidak dobel;
  - JSON-LD `NewsArticle` (detail artikel) dan `Organization` + `WebSite` (beranda), di-escape agar isi CMS tidak bisa menutup tag `<script>`;
  - `/sitemap.xml` dan `/robots.txt` dinamis;
  - header keamanan untuk semua route + CSP report-only; `X-Powered-By` dimatikan.
- **Keputusan:**
  - CSP masih report-only sesuai TDD §9 ("bertahap"). Cek konsol di beranda, artikel, kontak, dan login admin: tidak ada pelanggaran;
  - sitemap belum di-cache (dibuat per request); cache menyusul di PUB-09.
- **Temuan:** judul beranda akan menjadi "BiinzzHot | BiinzzHot" karena template layout; diperbaiki dengan `judulAbsolut` (ada test).
- **Verifikasi:**
  - 199 test unit + integrasi ✓ (termasuk 4 test integrasi sitemap: draft/terjadwal/kosong tidak masuk);
  - build dan 68 E2E mode CI ✓ (header, robots, canonical, OG, JSON-LD, judul unik, isi sitemap).
- **PR:** #33

### PUB-08 pencarian
- **Dikerjakan:**
  - `/cari?q=`: form GET (jalan tanpa JavaScript, URL hasil bisa dibagikan), hasil judul + ringkasan, paginasi yang membawa kueri (`hrefHalaman` mendukung `?` di URL dasar);
  - `normalisasiKueri`: pangkas, rapatkan spasi, min. 2 / maks. 100 karakter. Kueri kosong menampilkan form, bukan semua artikel;
  - state kosong dengan saran dan tautan ke semua berita; halaman hasil `noindex`;
  - tombol ikon "Cari berita" di header (semua ukuran layar, target 44 px).
- **Keputusan:** pencarian memakai `like` Payload (ILIKE) sesuai TDD A5. Full-text Postgres tetap P1.
- **Verifikasi:**
  - unit `cari` + `hrefHalaman`, 4 test integrasi pencarian (judul/ringkasan, huruf besar, draft tidak muncul, karakter khusus SQL aman) ✓;
  - build dan 74 E2E mode CI ✓;
  - cek visual desktop terang dan 360 px gelap ✓. Judul daftar diberi `break-words` agar kata kunci panjang tidak meluap.
- **PR:** #34

### PUB-09 gambar, cache, revalidasi
- **Dikerjakan:**
  - data cache untuk semua query publik (`denganCache`, tag `konten`, revalidate 60 dtk), termasuk pengaturan situs, halaman terbit, dan sitemap;
  - hook revalidasi di articles, categories, tags, media, services, portfolio-items, pages, pengaturan situs; users hanya bila profil publik berubah; contact-leads tidak menyentuh cache;
  - `priority` → `preload` pada `next/image` (Next 16); semua gambar sudah memakai `sizes`.
- **Keputusan:**
  - tidak memakai ISR halaman penuh karena build akan butuh DB. Hasilnya setara untuk pengunjung: render HTML murah, query DB dicache;
  - satu tag kasar `konten` dipilih agar tidak ada ketergantungan cache yang terlewat; konten jarang berubah, jadi biayanya kecil.
- **Temuan:** test unit sempat gagal karena `beforeEach(() => mock.mockReset())` mengembalikan fungsi mock, yang lalu dijalankan Vitest sebagai cleanup. Kode produksi benar; test diperbaiki dan diberi komentar.
- **Verifikasi:**
  - 220 test unit + integrasi ✓;
  - build dan 76 E2E mode CI ✓ (termasuk ubah layanan via REST → judul baru langsung tampil);
  - uji manual: ubah DB langsung (tanpa hook) → halaman tetap lama (cache aktif) → setelah > 60 dtk berganti ✓.
- **PR:** #35

## W2 selesai — 2026-12-15
- Semua task PUB-01 s.d. PUB-09 selesai (PR #27–#35). Laporan: [hasil/2026-12-15-w2-delivery-gate.md](hasil/2026-12-15-w2-delivery-gate.md).
- **Berhenti di sini:** W3 menunggu persetujuan user (aturan dokumen induk: satu milestone, lalu minta persetujuan).

## W3 Identity & Editorial MVP — 2026-12-15
- **Perintah user:** "setuju lanjut W3".

### EDT-01 state machine artikel
- **Dikerjakan:** `kode/src/domain/editorial/transisi.ts`, modul murni (tanpa Payload):
  - `canTransition(artikel, aktor, ke, now, opsi)` → `{ok}` atau `{ok:false, reason}` berbahasa Indonesia;
  - `applyTransition(...)` → patch artikel + entri `editorial-reviews` + entri `audit-logs` (belum disimpan; itu tugas EDT-03);
  - `daftarTransisi(artikel, aktor)` → status tujuan yang boleh ditawarkan ke tombol admin (EDT-04);
  - aktor `SISTEM` untuk job penjadwalan, hanya boleh `scheduled → published` saat waktunya tiba.
- **Aturan yang ditegakkan (TDD §6.1):** 12 transisi sah; pemilik hanya submit/kirim ulang; editor+ review, setujui, jadwalkan, terbitkan, arsipkan; hanya admin+ menerbitkan ulang arsip; catatan wajib (maks. 2000 karakter) untuk revisi/tolak; submit butuh judul, slug, ringkasan, isi berteks, kategori, gambar utama; jadwal harus di masa depan; akun nonaktif ditolak.
- **Keputusan:** `scheduled → published` hanya bila jadwal sudah tiba, sesuai tabel. Editor yang ingin terbit lebih cepat membatalkan jadwal dulu (`scheduled → approved`) lalu menerbitkan.
- **Verifikasi:** 46 test unit (tabel transisi baris per baris, transisi tidak sah, syarat, patch) ✓; typecheck dan lint ✓.

### EDT-02 + EDT-03 akses artikel, endpoint transisi, riwayat & audit
- **Keputusan:** EDT-02 dan EDT-03 digabung dalam satu PR. Mengunci field status (EDT-02) tanpa endpoint (EDT-03) akan mematikan semua jalur penerbitan, termasuk seed E2E.
- **Dikerjakan:**
  - field `status`, `publishAt`, `publishedAt` di `articles` dikunci (`create/update = false`, read-only di admin); hanya endpoint transisi yang mengubahnya (overrideAccess setelah domain memvalidasi);
  - `POST /api/articles/:id/transition` dengan validasi Zod, pemetaan kode penolakan → HTTP (400/401/403/404/409/422), error 500 generik + `requestId`;
  - `jalankanTransisi`: satu transaksi DB, kunci baris `SELECT … FOR UPDATE`, baca artikel dengan hak akses aktor (artikel privat orang lain = 404), patch, entri review, entri audit, revalidasi cache setelah commit;
  - koleksi baru `editorial-reviews` (grup Editorial) dan `audit-logs` (grup Sistem), keduanya append-only; migrasi `20261215_074625_editorial_review_audit`;
  - kode penolakan (`sesi`, `wewenang`, `tidak_sah`, `syarat`) ditambahkan ke domain transisi;
  - seed E2E kini mengunggah gambar utama dan menerbitkan artikel lewat endpoint (draft → submitted → in_review → approved → published).
- **Ditunda:** notifikasi in-app ke penulis/editor dibuat di EDT-07 (koleksi `notifications` belum ada).
- **Verifikasi:**
  - 11 test integrasi transisi: alur lengkap dengan revisi, IDOR, wewenang, arsip hanya admin+, syarat gagal tanpa jejak, penjadwalan oleh sistem, transisi bersamaan, append-only, hak baca riwayat/audit;
  - uji mutasi: tanpa kunci baris, test transisi bersamaan gagal (dua-duanya "berhasil"); dengan kunci lulus;
  - test akses artikel diperbarui (status diabaikan untuk admin pun; IDOR baca/ubah/hapus);
  - 279 test unit + integrasi ✓, typecheck dan lint ✓, build ✓, 80 E2E mode CI ✓ (termasuk 401/400/409/422/404 dan PATCH status diabaikan).

### EDT-04 tombol transisi di admin
- **Dikerjakan:**
  - panel "Status" di sidebar edit artikel (field `ui` → `src/components/admin/PanelTransisi.tsx`), memanggil endpoint transisi lalu memuat ulang halaman;
  - tombol hanya dari `daftarTransisi` (peran + status), berlabel kata kerja (`aksi-transisi.ts`: "Kirim ke editor", "Mulai review", "Minta revisi", "Setujui", "Jadwalkan", "Terbitkan sekarang", "Batalkan jadwal", "Arsipkan", "Terbitkan ulang", dll.);
  - minta revisi/tolak membuka isian catatan wajib, jadwalkan membuka `datetime-local` (zona waktu perangkat), arsipkan meminta konfirmasi;
  - tombol dikunci dengan pesan "Simpan perubahan dulu" bila form punya perubahan belum disimpan, agar yang dikirim ke review sama dengan yang tersimpan;
  - label status berbahasa Indonesia (`LABEL_STATUS`) di select status dan riwayat editorial.
- **Temuan:** versi pertama memakai `<form>` di dalam panel. Karena panel berada di dalam form dokumen Payload, tombolnya malah menyimpan dokumen (form bersarang tidak sah di HTML). Diganti `div` + tombol `type="button"`; Enter di input jadwal dicegat agar tidak menyimpan dokumen. E2E menangkap masalah ini.
- **Verifikasi:**
  - unit label/isian ✓, 200 test unit ✓, typecheck dan lint ✓, build ✓;
  - 82 E2E mode CI ✓, termasuk E2E panel admin (kirim → review → minta revisi tanpa catatan = error tampil → dengan catatan = Perlu revisi → tombol "Kirim ulang ke editor");
  - cek visual: desktop 1280 terang dan mobile 390 gelap, termasuk keadaan error. Warna memakai token tema admin Payload.

### EDT-05 penjadwalan
- **Dikerjakan:**
  - `terbitkanJadwalJatuhTempo` (`kode/src/lib/editorial/jadwal.ts`): artikel `scheduled` yang jadwalnya ≤ sekarang diterbitkan lewat transisi sistem satu per satu (maks. 100 per putaran); satu gagal tidak menghentikan yang lain;
  - job Payload `rapikanJadwalArtikel` (`kode/src/jobs/index.ts`): antrean `jadwal`, cron `0 */5 * * * *`, `autoRun` di server Node, mati saat test; akses run/queue/cancel lewat API hanya admin+ (bawaan Payload: semua pengguna panel admin);
  - migrasi `20261215_082338_jobs_jadwal` (tabel `payload_jobs`, `payload_jobs_log`, `payload_jobs_stats`).
- **Keputusan:** pengunjung sudah melihat artikel tepat saat jadwal tiba lewat aturan visibilitas (sejak PUB-02), jadi jeda job ≤ 5 menit hanya memengaruhi status di admin, riwayat, dan audit, bukan tampilan publik.
- **Temuan:** di DB test yang kosong, pengguna pertama otomatis menjadi super-admin (hook first-user), sehingga "editor" di satu test ternyata super-admin. Test diberi akun super-admin lebih dulu.
- **Verifikasi:**
  - test unit tepi waktu visibilitas (tepat pada jadwal = tampil, 1 ms sebelum = belum) ✓;
  - 4 test integrasi (hanya yang jatuh tempo, riwayat oleh sistem, tidak diproses ulang, tepi waktu, job lewat antrean, akses run admin+) ✓; 285 test unit + integrasi ✓;
  - build ✓, 82 E2E mode CI ✓;
  - uji nyata di `next start`: artikel dijadwalkan 08:32:30Z → tick cron 08:35:00Z mengubahnya menjadi `published` (publishedAt = jadwal), riwayat `scheduled → published` tanpa aktor, log `jadwal artikel dirapikan {diterbitkan: 1}` ✓.

### EDT-06 undangan kontributor, kunci login, audit akun
- **Dikerjakan:**
  - undangan memakai token reset password Payload (`forgotPassword` + `disableEmail`, berlaku 72 jam); tautan `/admin/reset/<token>` dari `NEXT_PUBLIC_SITE_URL`;
  - endpoint `POST /api/users/:id/undangan` (401/403/404/409 untuk akun nonaktif) + audit `pengguna.undangan` (tanpa token);
  - panel "Undangan & kata sandi" di sidebar edit pengguna (admin+, bukan diri sendiri, admin tidak untuk super-admin): buat tautan, salin, info masa berlaku;
  - akun baru buatan admin otomatis dikirimi email undangan bila adapter email terpasang;
  - audit akun: `pengguna.dibuat`, `pengguna.peran`, `pengguna.status`, `pengguna.izin-iklan`, `pengguna.dihapus` (domain murni `perubahanSensitif`, `bolehMengundang`);
  - gaya panel sidebar dirapikan (kolom flex dengan jarak seragam) untuk panel transisi dan undangan.
- **Keputusan:**
  - adapter email bawaan Payload (`console`) mencatat alamat tujuan ke log; karena itu undangan hanya dikirim lewat email bila adapter sungguhan terpasang. Tanpa email, admin menyalin tautan dari panel dan mengirimnya sendiri, sehingga alur tetap jalan sebelum pemilik memilih penyedia email;
  - masa berlaku 72 jam hanya untuk tautan undangan; reset password biasa tetap memakai bawaan Payload (1 jam);
  - "login gagal berulang" belum diaudit: Payload 3.96 tidak punya hook setelah login gagal. Penguncian akun tetap berjalan. Dicatat sebagai tindak lanjut W5.
- **Temuan:**
  - import melingkar: `undangan.ts` sempat memakai `urlSitus` (seo-situs → config Payload → Users → undangan), membuat satu file test unit gagal dimuat. Diganti `getEnv()` langsung;
  - E2E reset sandi sempat flaky: form admin diisi sebelum hidrasi selesai. Test menunggu `networkidle`; lulus 3× berturut-turut tanpa retry.
- **Verifikasi:**
  - 8 test unit domain, 6 test integrasi (pendaftaran publik mati, undangan 72 jam + sekali pakai + login, tautan baru membatalkan lama, kunci 5×, audit peran/status, audit hapus) ✓;
  - 204 test unit + seluruh integrasi ✓, typecheck dan lint ✓, build ✓;
  - E2E: buat akun → 401 tanpa sesi → tautan → atur sandi di halaman reset → login → kontributor ditolak 403 ✓; suite E2E penuh: 84 lulus, 2 di antaranya baru lulus pada retry (flaky di atas); setelah perbaikan, test undangan lulus 3× tanpa retry, dan CI menjalankan ulang suite penuh;
  - cek visual panel undangan desktop terang dan mobile gelap ✓.

### EDT-07 dashboard kontributor + notifikasi in-app
- **Dikerjakan:**
  - koleksi `notifications` (recipient, type, message, link, readAt) + migrasi `20261215_090312_notifikasi`; create/delete ditutup, penerima hanya membaca miliknya dan hanya bisa mengubah `readAt`;
  - `rencanaNotifikasi` (domain murni): submit → editor+; direview/revisi/tolak/disetujui/dijadwalkan/terbit/diarsipkan → penulis; catatan editor ikut (maks. 200 karakter);
  - `jalankanTransisi` membuat notifikasi di transaksi yang sama (aktor tidak pernah dikirimi);
  - dashboard admin (`beforeDashboard`): kartu "Antrean review" (editor+), "Artikel saya" (jumlah per status, 8 terakhir, empty state + tautan tulis artikel), "Catatan editor terakhir" (contributor), "Notifikasi" (lencana jumlah baru, tandai dibaca per item atau semua).
- **Verifikasi:**
  - 4 test unit notifikasi, 5 test integrasi (penerima benar, aktor tidak dikirimi, akses baca/ubah readAt saja/create ditolak, data dasbor hanya milik sendiri, antrean editor, dasbor kosong) ✓;
  - 303 test unit + integrasi ✓, typecheck dan lint ✓, build ✓;
  - E2E acceptance: admin membuat kontributor → kontributor tidak bisa membuka draft orang lain (404) → upload gambar + tulis artikel → submit → tidak bisa mereview sendiri (403) → editor review/setujui/terbitkan → halaman publik 200 → dashboard kontributor menampilkan artikel, "1 Terbit", notifikasi terbit, lalu "Tandai semua dibaca" ✓ (desktop + mobile). Run pertama gagal karena locator: tautan notifikasi juga memuat judul artikel, jadi test diubah memakai `exact: true`. Setelah itu suite E2E penuh 86 lulus tanpa flaky;
  - cek visual: kontributor desktop terang dan mobile gelap, editor desktop gelap/terang. Kartu dibuat `align-items: start` agar tidak meregang setinggi kartu notifikasi.
- **Temuan (CI):** test lama "pengguna pertama otomatis menjadi super-admin" gagal di CI karena urutan file berbeda. Penyebab aslinya bug: `notifications.recipient` wajib, tetapi FK Payload `ON DELETE SET NULL`, sehingga akun yang pernah menerima notifikasi **tidak bisa dihapus** (Postgres 23502). Hapus massal di test diam-diam melewati akun itu. Perbaikan: hook `beforeDelete` di Users menghapus notifikasi milik akun tersebut. Test baru membuktikannya (gagal tanpa hook, lulus dengan hook); 304 test unit + integrasi ✓.

### EDT-08 riwayat revisi
- **Dikerjakan:**
  - akses `readVersions` artikel: editor+ semua versi, contributor aktif hanya versi yang `version.author`-nya dirinya, pengunjung tidak ada (`bacaVersiArtikel` di `src/access/editorial.ts`);
  - field `status`, `publishAt`, `publishedAt`: akses ubah "nilai sama boleh, nilai beda ditolak" + guard `beforeChange` yang mengembalikan nilai lama untuk update oleh pengguna tanpa `context.transisi`. `jalankanTransisi` mengirim `context: { transisi: true }`;
  - komponen `RiwayatStatus` di panel status: 5 transisi terakhir (dari → ke, pelaku atau "Sistem", waktu, catatan editor), dengan state memuat, gagal, dan kosong.
- **Temuan:**
  - (a) **kebocoran versi**: tanpa `readVersions`, Payload memakai bawaan "pengguna login", sehingga contributor bisa membaca versi draf artikel contributor lain (test membuktikan 3 versi terlihat). Diperbaiki dengan `bacaVersiArtikel`;
  - (b) **pulihkan versi rusak total**: restore gagal dengan "field is invalid: Status" karena akses ubah field status selalu `false`, padahal restore menulis ulang semua field. Diperbaiki dengan akses nilai-sama + guard di atas; restore kini mengembalikan isi dan status tetap;
  - (c) bentrok slug antar file test integrasi ("judul-awal-2") → judul test dibuat unik.
- **Verifikasi:**
  - 6 test integrasi revisi (editor melihat semua versi, penulis melihat miliknya, contributor lain 0 versi + `findVersionByID` ditolak, pengunjung ditolak, contributor tidak bisa restore milik orang lain, restore mempertahankan status) ✓;
  - 310 test unit + integrasi ✓, typecheck dan lint ✓, build ✓;
  - E2E baru: editor membuka tab Versions (2 versi) dan halaman perbandingan (judul lama dan baru tampil), contributor lain mendapat 0 versi lewat API, panel menampilkan "Disetujui → Terbit", catatan revisi editor tampil di riwayat ✓. Suite E2E penuh 90 lulus tanpa flaky;
  - cek visual panel riwayat desktop dan mobile ✓.

### W3 selesai
- Delivery Gate W3: **PASS** (`hasil/2026-12-15-w3-delivery-gate.md`). EDT-01 s.d. EDT-08 selesai lewat PR #36–#42; 310 test unit + integrasi, 90 E2E, CI hijau.
- W4 (Advertising MVP) menunggu persetujuan user.

## 2026-12-16

### W4 dimulai: ADS-01 koleksi iklan + ADS-02 alur kampanye
- **Perintah user:** "lanjutkan hingga tuntas" (jawaban atas pertanyaan persetujuan W4).
- **Dikerjakan:**
  - koleksi `advertisers`, `campaigns` (+ pembayaran manual), `ad-creatives`, `ad-slots` + migrasi `20261216_032913_iklan`; akses admin+ atau editor ber-flag `canManageAds`;
  - slot iklan dibuat oleh `onInit` (bukan INSERT di migrasi), karena DB dev dan test memakai push, bukan migrasi;
  - hook hapus aman (pengiklan berkampanye, kampanye non-draf/ber-creative → 409) dan audit pembayaran;
  - domain murni kampanye (§6.2), endpoint transisi dalam satu transaksi + kunci baris, job perapian status, panel status admin.
- **Keputusan:**
  - `active → completed` saat `now ≥ endAt` (TDD menulis `now > endAt`), agar konsisten dengan periode tayang setengah-terbuka `startAt ≤ now < endAt` di §6.3;
  - transisi tambahan yang tidak disebut TDD tetapi dibutuhkan: `scheduled/paused → completed` (periode lewat) dan `paused → active` hanya dalam periode;
  - pengajuan butuh minimal satu slot; penjadwalan butuh periode yang belum lewat;
  - ADS-01 dan ADS-02 digabung dalam satu PR karena koleksi kampanye memuat keduanya.
- **Temuan:**
  - FK Payload `ON DELETE SET NULL` pada relasi wajib (kampanye → pengiklan, creative → kampanye) akan membuat penghapusan gagal dengan galat DB (pola yang sama dengan bug notifikasi EDT-07). Ditutup dengan hook `beforeDelete` dan pesan yang jelas;
  - tes konkurensi pertama salah desain: `under_review → awaiting_payment` lalu `→ rejected` memang sah berurutan. Diganti dua persetujuan bersamaan. Mutasi tanpa kunci baris: tes gagal 2 dari 3 kali; dengan kunci: lulus 4 dari 4;
  - cek visual menemukan tombol "Tayangkan sekarang"/"Selesaikan" muncul sebelum waktunya (pasti ditolak server). `daftarTransisiKampanye` kini menyaring transisi yang syarat waktunya belum terpenuhi;
  - E2E `admin-transisi` (EDT-04) sempat flaky di profil mobile: muat ulang halaman admin > 5 detik. Batas tunggu setelah reload dinaikkan ke 15 detik;
  - lingkungan: cache browser Playwright kosong pagi ini (semua E2E gagal saat launch). Chromium untuk Playwright 1.66.0 dipasang ulang; bukan dependensi baru.
- **Verifikasi:**
  - 115 test unit domain iklan (termasuk tabel 10×10 transisi), 11 integrasi koleksi iklan, 8 integrasi transisi kampanye ✓;
  - 443 test unit + integrasi ✓, typecheck dan lint ✓, build ✓;
  - E2E penuh 92 lulus tanpa flaky; E2E kampanye (buat via API → status di body diabaikan → 401/400 → panel: ajukan, tinjau, setujui, jadwalkan ditolak tanpa alasan lalu berhasil dengan override) ✓ desktop + mobile;
  - cek visual form dan daftar kampanye desktop terang, mobile gelap ✓.

### ADS-03 eligibilitas tayang + komponen slot
- **Dikerjakan:** domain `isCreativeEligible` + `pilihBerbobot`, query kandidat per slot (cache bertag, filter waktu saat render), komponen `SlotIklan`/`KotakIklan`, slot di beranda dan artikel, revalidasi cache untuk koleksi iklan.
- **Keputusan:**
  - kandidat di-cache (60 dtk, dihapus saat data iklan berubah), tetapi periode kampanye selalu dicek ulang saat render;
  - di ADS-03 tautan iklan langsung ke URL tujuan; ADS-04 menggantinya dengan tautan klik bertoken.
- **Temuan (cek visual):** iklan samping pertama dipasang sebagai kolom di sebelah isi saja, sehingga isi bergeser ke kiri sementara judul tetap di tengah. Diperbaiki: halaman artikel menanyakan iklan samping lebih dulu; bila tayang, seluruh artikel menjadi kolom kiri. Tanpa iklan, tata letak tidak berubah.
- **Verifikasi:**
  - 23 test unit eligibilitas (setiap syarat, tepi periode, zona waktu +07:00, distribusi bobot), 15 integrasi tayang (data publik saja, slot tak dipilih, 12 kondisi tidak tayang, kampanye terjadwal yang sedang berjalan tetap tayang) ✓;
  - 484 test unit + integrasi ✓, typecheck dan lint ✓, build ✓;
  - E2E: iklan tampil di beranda dengan label "Iklan", `rel=sponsored`, rasio 970:250, lalu hilang setelah kampanye dijeda ✓ desktop + mobile; suite E2E penuh 94 lulus tanpa flaky;
  - cek visual beranda (desktop terang), artikel dengan iklan samping (desktop gelap, 1024 px terang), artikel mobile gelap, dan artikel tanpa iklan (tata letak lama) ✓.

### ADS-04 token HMAC, event impresi dan klik
- **Dikerjakan:** token bertanda tangan per iklan tayang, endpoint impresi (`POST /api/iklan/event`) dan klik (`GET /api/iklan/klik/:token`), koleksi `ad-events` baca-saja, dedupe di DB, filter bot, pembatas laju, pemantau visibilitas di klien.
- **Keputusan:**
  - pembatas laju disimpan di memori proses (60 event/menit per pengunjung). Cukup untuk satu server; bila nanti lebih dari satu instance, perlu penyimpanan bersama;
  - klik dengan token sah tetapi kedaluwarsa tetap diarahkan ke pengiklan (pembaca tidak dirugikan), hanya tidak dihitung. Token palsu diarahkan ke beranda;
  - hash pengunjung = HMAC(IP + user-agent, garam harian); hash tidak disimpan, hanya dipakai di kunci dedupe;
  - filter bot juga menolak "HeadlessChrome", sehingga E2E memakai user-agent Chrome biasa untuk menguji pencatatan;
  - creative yang sudah punya event tidak bisa dihapus (FK `SET NULL` pada kolom wajib akan gagal di DB; laporan juga butuh datanya).
- **Temuan:**
  - DB test dipakai bersama: kampanye uji event yang tayang di `beranda-atas` membuat tes "tidak tayang" ADS-03 gagal. Tes event dipindah ke slot `artikel-tengah` dan kampanye uji dibatalkan di `afterAll`;
  - E2E meninggalkan kampanye aktif sehingga pemilihan acak sesekali menampilkan iklan lain. Ditambah pembersihan (batalkan kampanye) di setiap tes;
  - Playwright tidak bisa mencegat navigasi setelah 302 ke domain luar; redirect klik diuji lewat `request.get(..., { maxRedirects: 0 })`.
- **Verifikasi:**
  - 10 test unit metrik (token, kedaluwarsa, tanda palsu, dedupe, bot, pembatas, CTR), 11 integrasi event (dedupe, 5 permintaan bersamaan → 1 baris, klik + URL tujuan, token palsu/kedaluwarsa, bot, batas laju, creative salah kampanye, kampanye dijeda, tanpa kolom IP/UA, akses, hapus creative ditolak) ✓;
  - 505 test unit + integrasi ✓, typecheck dan lint ✓, build ✓;
  - E2E: impresi tercatat sekali (tidak bertambah setelah muat ulang), klik → 302 ke URL tujuan dan tercatat, POST bot tidak dihitung, token palsu → `/`, body rusak → 204 ✓ desktop + mobile.
  - suite E2E penuh 96 lulus tanpa flaky.

### ADS-05 laporan kampanye
- **Dikerjakan:** endpoint `GET /api/campaigns/:id/report`, fungsi domain rentang WIB dan agregasi, panel laporan di halaman edit kampanye.
- **Keputusan:**
  - rentang bawaan = periode kampanye sampai hari ini; hari terakhir dihitung dari `endAt − 1 ms`, sehingga kampanye yang berakhir 00.00 WIB tidak menambah satu hari kosong;
  - rentang maksimum 366 hari agar tabel per hari dan query tetap kecil;
  - agregasi di DB (`group by` creative, slot, tanggal WIB, jenis), penyusunan laporan di fungsi murni;
  - creative kampanye yang belum punya event tetap tampil dengan angka nol; slot di luar pilihan kampanye hanya tampil bila punya event;
  - tidak ada ekspor CSV (tidak diminta backlog).
- **Temuan:**
  - lint `react-hooks/set-state-in-effect` menolak fungsi muat yang mengubah state dari effect. Pengambilan data dipisah ke fungsi murni yang mengembalikan hasil, dan state hanya diisi setelah respons tiba (pola yang sama dengan riwayat status EDT-08);
  - cek visual: judul panel dan catatan tampil tipis karena gaya bawaan admin, dan tombol "Tampilkan" lebih pendek dari kolom tanggal. Keduanya dirapikan.
- **Verifikasi:**
  - 15 test unit laporan (pergantian hari 17.00 UTC, tanggal tidak sah, rentang bawaan/maksimum, agregasi, hari kosong, klik tanpa impresi), 7 integrasi (akses per peran, 404/400, batas hari WIB, per creative/slot/hari, rentang khusus, kampanye kosong) ✓;
  - 527 test unit + integrasi ✓, typecheck dan lint ✓, build ✓;
  - E2E: setelah impresi dan klik tercatat, laporan API berisi 1 impresi, 1 klik, CTR 1, dan panel admin menampilkan "100,00%" serta creative-nya ✓ desktop + mobile;
  - cek visual panel laporan desktop terang dan mobile gelap ✓.
  - suite E2E penuh 96 lulus tanpa flaky.

### ADS-06 kill switch dan kebijakan iklan
- **Dikerjakan:** E2E kill switch untuk ketiga slot, keterangan field kill switch di admin, tautan "Tentang iklan" di label sponsor menuju halaman kebijakan iklan.
- **Keputusan:**
  - halaman `/kebijakan-iklan` sudah ada sejak PUB-04 (halaman CMS). Isinya tetap ditulis pemilik; tidak ada teks kebijakan yang dikarang. Tautan di label hanya muncul bila halamannya terbit, sehingga tidak pernah ada tautan ke 404;
  - kill switch hanya mengatur tayang. Token yang terbit sebelum dimatikan (paling lama 30 menit) masih bisa mencatat impresi/klik dari halaman yang sudah terbuka, karena iklannya memang terlihat oleh pembaca.
- **Verifikasi:**
  - integrasi: tautan kebijakan muncul saat halaman terbit, hilang saat ditarik ✓;
  - E2E: kampanye di tiga slot tampil di beranda dan artikel; setelah kill switch dimatikan, tidak ada satu pun slot di kedua halaman ✓ desktop + mobile;
  - cek visual label + tautan (desktop terang, mobile gelap; target tautan 24 px) dan keterangan kill switch di admin ✓;
  - 528 test unit + integrasi ✓, typecheck dan lint ✓, build ✓, suite E2E penuh 98 lulus tanpa flaky.

### Perbaikan: CI merah setelah #48
- **Masalah:** keterangan field kill switch ikut tertulis sebagai komentar di `payload-types.ts`, tetapi file itu tidak ikut di-commit (hanya path tertentu yang di-stage). Langkah CI "File generate Payload sinkron" gagal.
- **Kenapa tetap ter-merge:** skrip PR lokal salah membaca kode keluar `gh pr checks` (1 = gagal) sebagai "tidak ada check", lalu tetap me-merge. Skrip diperbaiki: merge hanya bila setiap check `SUCCESS`/`SKIPPED`/`NEUTRAL`; selain itu berhenti tanpa merge.
- **Perbaikan:** `payload-types.ts` dibuat ulang dan di-commit (hanya komentar, tanpa perubahan tipe). Main kembali hijau setelah PR ini.
- **Pelajaran:** setelah mengubah field Payload (termasuk `admin.description`), selalu jalankan `generate:types` + `generate:importmap` dan cek `git status` sebelum commit.

### Delivery Gate W4
- **Hasil:** ✅ PASS. Laporan: `hasil/2026-12-16-w4-delivery-gate.md`.
- **Bukti:** 528 test unit + integrasi, 98 E2E tanpa flaky, CI hijau (#48 merah ditutup #49), cek visual desktop/mobile terang/gelap.
- **Berikutnya:** W5 menunggu persetujuan user.

### Cek menyeluruh W4 (permintaan user) + perbaikan audit
- **Perintah user:** "apakah W4 sudah selesai hingga tuntas cek menyeluruh jikalau sudah lanjut ke W5".
- **Yang dicek:** setiap acceptance criteria ADS-01–06 di backlog; TDD §4.1 (field dan aturan koleksi iklan), §5.2 (matriks izin iklan dan laporan), §6.2–6.4, §7.3 (endpoint), §8 (audit), §9 (fraud klik, open redirect); migrasi dibandingkan skema (generate migrasi pada DB kosong: tidak ada selisih); `robots.txt` menutup `/api/`.
- **Celah ditemukan (TDD §8 audit log):**
  - perubahan site settings tidak diaudit, jadi kill switch iklan bisa dinyalakan/dimatikan tanpa jejak;
  - "penghapusan apa pun" belum diaudit: hanya akun pengguna. Pengiklan, kampanye, creative (W4) dan koleksi konten lain (celah sejak W2) tidak tercatat.
- **Perbaikan:** hook `hookAuditHapus` di semua koleksi yang bisa dihapus dan `hookAuditPengaturan` di site settings (`src/lib/audit.ts`). Lead hanya dicatat id-nya (tanpa nama/email).
- **Celah kecil lain:** TDD §11.2 mencantumkan `AD_TOKEN_SECRET`, sedangkan token iklan memakai kunci turunan `PAYLOAD_SECRET`. Ditambahkan `AD_TOKEN_SECRET` opsional (≥ 32 karakter); kosong = tetap memakai `PAYLOAD_SECRET`, jadi environment yang ada tidak rusak dan token iklan bisa dirotasi terpisah.
- **Verifikasi:** 2 unit env baru; 5 integrasi audit (hapus kampanye/tag tercatat dengan aktor dan judul, hapus lead tanpa data pribadi, hapus yang ditolak tidak tercatat, kill switch nyala/mati dengan nilai dari/ke, simpan tanpa perubahan tidak dicatat).

### W5 dimulai: QA-01 Docker, compose staging/production, Caddy, RUNBOOK
- **Perintah user:** "apakah W4 sudah selesai hingga tuntas cek menyeluruh jikalau sudah lanjut ke W5" (W4 dicek dan dilengkapi di #51, lalu W5 dimulai).
- **Dikerjakan:** `Dockerfile` standalone, `.dockerignore`, `deploy/` (compose app+DB per lingkungan, compose Caddy, `Caddyfile`, `deploy.sh`, `dc.sh`, contoh env, `RUNBOOK.md`), workflow `image-web.yml` (build + smoke di PR, push GHCR di main), `output: 'standalone'`, `MEDIA_DIR`.
- **Keputusan:**
  - mengikuti TDD §11.1 (rekomendasi yang dipakai sejak W0 atas arahan "pakai saran dokumen"): satu VPS, staging dan production sebagai dua compose project terpisah, satu Caddy di depan lewat jaringan `biinzzhot-edge`. DB tidak dibuka ke host;
  - Caddy menimpa `X-Forwarded-For` dengan IP klien, karena aplikasi memakai entri pertama header itu untuk rate limit dan hash pengunjung iklan;
  - staging diberi `X-Robots-Tag: noindex`;
  - image GHCR baru bernama `biinzzhot-web` (paket lama `biinzz-web` tetap untuk dihapus pemilik);
  - workflow image memakai perintah `docker` biasa, tanpa action pihak ketiga baru;
  - media tetap di volume disk sampai kunci R2 tersedia (storage S3/R2 ditunda, butuh dependensi `@payloadcms/storage-s3` dan kunci pemilik).
- **Temuan dari smoke test lokal:**
  - `npm ci` di image gagal karena `.npmrc` (`legacy-peer-deps=true`) tidak ikut disalin. Diperbaiki;
  - folder `public/` tidak ada, sehingga `COPY` gagal. Baris dihapus;
  - **bug nyata:** baris env kosong (`TURNSTILE_SECRET_KEY=`), persis seperti contoh env, membuat app gagal start. `env.ts` kini memperlakukan nilai kosong sebagai tidak diisi (+ test). Jalur gagal `deploy.sh` terbukti: app tidak sehat, log ditampilkan, skrip berhenti;
  - perintah RUNBOOK `docker compose ... down/ps/logs` gagal karena `TAG`/`ENV_FILE` wajib. Ditambah `dc.sh` yang mengisinya dari riwayat deploy;
  - mesin lokal: konfigurasi Docker menunjuk `docker-credential-desktop` yang tidak terpasang. Build lokal memakai `DOCKER_CONFIG` sementara; konfigurasi user tidak diubah.
- **Verifikasi (smoke lokal, Caddy di port 18080/18443):** `deploy.sh staging` sehat ±10 detik; lewat HTTPS Caddy: `/api/sehat` ok, beranda 200, HSTS, `noindex` staging, HTTP → HTTPS 308; 10 migrasi tercatat; app berjalan sebagai user `app`; akun pertama + unggah media 200; setelah `down` (Caddy 502) lalu deploy ulang, media tetap ada.

### Catatan setelah #52: push image ke GHCR ditolak
- Workflow `Image web` di main: build dan smoke lulus, tetapi `docker push` ke `ghcr.io/mubiinnz/biinzzhot-web` ditolak registry (`denied`), padahal token workflow berizin `packages: write`.
- Dugaan: pengaturan paket GHCR di akun pemilik (mis. paket bernama sama sudah ada tanpa akses Actions untuk repo ini). Token sesi AI tidak punya `read:packages`, jadi tidak bisa diperiksa dari sini.
- Dampak: run `Image web` di main merah sampai pengaturan diperbaiki. Tidak memblokir deploy: RUNBOOK menyediakan jalur build image langsung di VPS.
- **Tindakan pemilik:** buka GitHub → Packages → `biinzzhot-web` (bila ada) → Package settings → Manage Actions access → tambah repo `Biinzz-Hot` dengan peran Write; atau hapus paket itu agar dibuat ulang oleh workflow.

### QA-02 backup harian + restore drill
- **Dikerjakan:** `deploy/backup/backup.sh` (pg_dump di container DB + arsip volume media → R2 privat lewat image `rclone`, atau folder lokal), `restore.sh` (satu transaksi, pengaman `--yakin` untuk production), `drill.sh`, `uji-rotasi.sh`, `env.backup.example`; `deploy.sh production` mengambil backup otomatis sebelum migrasi (TDD §11.4); RUNBOOK bagian 7 (persiapan R2, cron, restore, drill).
- **Keputusan:**
  - pola diadaptasi dari skrip lama (commit `3ff463d`): dump → verifikasi `pg_restore --list` → unggah → cek ukuran di tujuan → rotasi hanya setelah backup baru terbukti ada. Bedanya: DB kini di compose (bukan Neon), jadi `pg_dump` dijalankan di container DB (versi klien selalu cocok);
  - media ikut di-backup karena masih di volume (belum R2);
  - dependensi baru: image Docker `rclone/rclone:1.76.0` (versi dipatok), hanya dipakai skrip backup di VPS untuk akses R2. Tanpa paket npm baru;
  - rahasia R2 diteruskan ke container lewat env tanpa nilai di argv, jadi tidak terlihat di `ps`.
- **Verifikasi (lokal, stack compose penuh + Caddy):**
  - drill: data penanda → backup → `down -v` (DB dan media hilang, DB baru 0 tabel) → restore ke DB kosong (17 detik) → jumlah baris sama, login akun uji berhasil, gambar sama persis (sha256), health hijau; restore production tanpa `--yakin` dan nama tidak valid ditolak. Dijalankan dua kali, lulus keduanya;
  - rotasi: 60 hari backup palsu → tersisa 19 (13 hari terakhir lengkap + mingguan), tidak ada yang > 9 minggu, pasangan dump/media lengkap, berkas asing dan backup production tidak tersentuh;
  - kegagalan: R2 tak terjangkau → exit ≠ 0, tidak ada penghapusan, folder tidak berubah;
  - deploy production kedua mengambil backup otomatis sebelum menjalankan image; production tidak diberi `noindex`.
- **Belum bisa diverifikasi:** unggah ke R2 sungguhan (butuh bucket dan token dari pemilik). Setelah tersedia: `./backup/backup.sh staging` lalu `./backup/restore.sh staging <nama>` di VPS.

### QA-03 security pass
- **Dikerjakan:** checklist TDD §9 + dokumen induk §6 (baris Keamanan) diperiksa dengan bukti test per ancaman; `npm audit`; pindai rahasia di repo. Laporan: `hasil/2026-12-16-qa-03-keamanan.md`.
- **Celah yang ditutup:**
  - CSP masih report-only → di-enforce (`buatCsp`, `aturanHeaderKeamanan`). Ternyata editor JSON Payload (Monaco, dipakai field `meta` Log audit) dimuat dari `cdn.jsdelivr.net`: izin CDN dan `worker-src blob:` hanya untuk `/admin`; `unsafe-eval` hanya di `next dev`;
  - `csrf` Payload kosong (cookie diterima dari Origin mana pun) → origin `NEXT_PUBLIC_SITE_URL`. Playwright kini mengisi `NEXT_PUBLIC_SITE_URL` = URL E2E bila kosong;
  - tidak ada batas per IP untuk login → hook `beforeOperation` Users: 10 login gagal per IP per 15 menit → 429 (dihitung di hook `afterError`), lupa sandi 5 per IP per 15 menit; hanya request REST;
  - login gagal belum diaudit (catatan EDT-06) → `afterError` Users mencatat `users.login_gagal` (alasan, id akun bila ada, hash IP 16 karakter).
  - `PembatasEvent` diberi `penuh()` (cek tanpa mencatat) agar bisa dipakai ulang.
- **Keputusan:** `script-src` tetap `'unsafe-inline'` (bukan nonce): nonce memaksa semua halaman dinamis; XSS ditutup di sumber. Temuan `npm audit` moderat (esbuild dev server lewat `drizzle-kit`) tidak diperbaiki: tidak ada di image production, `audit fix --force` menurunkan versi adapter DB.
- **Verifikasi:**
  - tsc, eslint ✓; vitest 541 ✓ (test baru: `header-keamanan.test` 4, `PembatasEvent.penuh` 1);
  - E2E build production: 108 lulus tanpa retry (baru: `keamanan.e2e.ts` 5 test × 2 project: header CSP, nol pelanggaran CSP di 5 halaman, audit login gagal, blokir per IP 10× → 429 dan IP lain 200, CSRF Origin asing → tanpa user);
  - visual (server production, DB sementara): detail Log audit menampilkan editor JSON Monaco tanpa pelanggaran CSP, meta tanpa email/IP mentah; form login admin menampilkan "Terlalu banyak percobaan dari jaringan Anda. Coba lagi dalam 15 menit." saat IP diblokir; cookie sesi `HttpOnly`, `Secure`, `SameSite=Lax`.
  - RUNBOOK §3 ditambah gejala keamanan (origin CSRF, IP terblokir, CDN editor).

### QA-04 a11y & performa (sebagian)
- **Dikerjakan:** skrip Playwright (Chromium yang sudah ada, tanpa dependensi baru) pada build production + DB sementara hasil `seed:dev` (bukan DB dev asli): emulasi Pixel 7, 4G lambat, CPU 4×; 9 halaman × tema terang/gelap; cek lang/title/h1/main, urutan heading, alt, label, nama link/tombol, skip link, LCP, CLS; Tab melewati semua kontrol di 4 halaman × 2 tema × desktop/mobile. Laporan: `hasil/2026-12-16-qa-04-a11y-performa.md`.
- **Temuan & perbaikan:** situs tanpa ikon → `/favicon.ico` 404 di setiap halaman (error konsol). Ditambah `src/app/(situs)/icon.svg` sementara (huruf B warna aksen, mengikuti wordmark sementara; diganti logo resmi di QA-05). Test baru di `smoke.e2e`: beranda tanpa error konsol, ikon 200.
- **Hasil:** a11y 0 masalah; fokus terlihat di semua kontrol; LCP halaman konten 0,8–1,1 dtk (cache hangat), CLS 0. Kunjungan pertama setelah build 3,5–5,7 dtk (render ISR); 404 dirender per request (2–3,7 dtk), dicatat.
- **Belum:** skor Lighthouse. `npx -y lighthouse` ditahan oleh pengaman sesi karena mengunduh paket baru; menunggu izin pemilik.
- **Catatan lingkungan:** server lokal sempat macet di prompt migrasi Payload karena `seed:dev` mem-push skema ke DB sementara; penanda push (batch -1) dihapus dari DB sementara itu saja.
- **Verifikasi:** eslint, prettier ✓; E2E smoke + tata-letak 24 lulus; cek visual ikon dan cincin fokus (kontak, gelap).

### QA-04 Lighthouse (run lokal)
- **Dikerjakan:** Lighthouse 13.8.0 mobile (izin pemilik untuk satu kali `npx -y lighthouse`) di 7 halaman, server production lokal + DB sementara.
- **Hasil:** a11y 100 di semua halaman; best practices 100 kecuali `/kontak` 96 (diperbaiki) dan `/tentang` 96 (404, belum terbit); SEO 100 kecuali `/cari` (sengaja noindex) dan `/tentang` (404); performa 93–99, kecuali beranda 59 (TBT 2.040 ms). Lighthouse memperingatkan CPU mesin uji di bawah patokan; DOM beranda kecil (168 elemen), dan ukur ulang Playwright memberi TBT beranda 121–726 ms, berayun sama seperti halaman artikel, jadi tidak ada perbaikan kode yang dibenarkan. Target beranda ≥ 90 diukur ulang di staging.
- **Temuan & perbaikan:** `/kontak` mencatat pelanggaran CSP `script-src` eval: `FormLead` mengimpor konstanta dari `domain/lead/skema.ts` sehingga zod masuk bundle klien, dan zod 4 menguji JIT dengan `Function("")`. Konstanta dipindah ke `domain/lead/konstanta.ts` (tanpa zod), `skema.ts` mengekspor ulang. Test `keamanan.e2e` kini juga merekam event `securitypolicyviolation` (eval yang ditangkap try/catch tidak muncul di konsol, makanya lolos di QA-03).
- **Verifikasi:** tsc, eslint, prettier, vitest lead ✓; build production ulang: `/kontak` 0 pelanggaran CSP, tidak ada `Function("")` di chunk klien; E2E penuh di DB uji kosong (lihat PR).

## 2026-12-17

### QA-07 error monitoring & alert uptime
- **Dikerjakan:** alert error ke webhook chat tanpa dependensi baru: `src/lib/alert.ts` (POST `{text, content}`, pembatas 1×/5 menit per error dan 20/jam, tidak pernah melempar), opsi `saatError` di logger (konteks sudah tersensor), `src/instrumentation.ts` `onRequestError`, env `ALERT_WEBHOOK_URL` (https; http hanya localhost), RUNBOOK §8 (alert + pemantau uptime luar ke `/api/sehat`). Sentry tidak dipakai (butuh akun dan dependensi besar). Laporan: `hasil/2026-12-17-qa-07-monitoring.md`.
- **Temuan & perbaikan saat uji:** judul alert memakai host dari waktu build, karena Next mengganti `process.env.NEXT_PUBLIC_*` langsung, juga lewat konstanta; kini `process.env` diteruskan utuh. Validasi URL env melempar `Invalid URL` mentah; ditutup dengan `abort: true`.
- **Temuan lingkungan:** adapter postgres Payload membuat DB otomatis bila namanya belum ada (DB `biinzzhot_tidakada` sempat terbuat saat uji, lalu dihapus).
- **Verifikasi:** unit 13 test baru; vitest 554; E2E production 110 (1 flaky `kampanye.e2e` lulus saat retry, 8/8 saat diulang tanpa retry); uji nyata: 3× health 503 → 1 alert; 500 di `/cari?q=<email>` → alert tanpa query.
- **QA-04 ditutup:** kriteria backlog "target tercapai atau dicatat dengan alasan"; beranda 59 (run lokal) dicatat dengan alasan dan diukur ulang di staging.

### Delivery Gate W5
- **Dikerjakan:** gate W5 dipetakan ke acceptance criteria backlog QA-01–QA-07 dan release checklist dokumen induk §6. Laporan: `hasil/2026-12-17-w5-delivery-gate.md`.
- **Hasil:** ✅ PASS bagian engineering (QA-01–04, QA-07). QA-05 dan QA-06 menunggu pemilik, jadi T7 belum ✅.
- **Bukti tambahan:** CI "Image web" di main kini hijau termasuk push ke GHCR (run commit 6fa0f6a), sebelumnya gagal di langkah push karena akses paket.

### QA-05 draf halaman legal
- **Perintah user:** "bantu siapkan teks halaman legal untuk QA-05".
- **Dikerjakan:** draf teks 5 halaman (`tentang`, `kebijakan-privasi`, `syarat`, `kebijakan-editorial`, `kebijakan-iklan`) beserta judul dan SEO-nya, dalam `hasil/2026-12-17-qa-05-draf-halaman-legal.md`. Isinya disusun dari perilaku sistem yang sebenarnya: data form lead, hash IP, hash pengunjung harian untuk iklan, tanpa analitik dan tanpa cookie iklan, Turnstile, akun lewat undangan, log audit, backup 14+8, retensi A6. Klaim teknis dicek ulang ke kode (definisi impresi ≥ 50% terlihat selama 1 dtk, dedupe 30 menit, label "Iklan").
- **Celah yang ditemukan:** retensi lead 24 bulan dan event iklan 13 bulan (keputusan A6) tertulis di kebijakan, tetapi belum ada job penghapus otomatis. Retensi akun/log audit juga belum ada. Dicatat di draf untuk diputuskan pemilik.
- **Status:** menunggu pemilik: isi penanda `[...]` (pengelola, alamat, email, lokasi server, penyedia email, tanggal), pilih opsi (lisensi kontributor, penggunaan AI, iklan politik), tinjau hukum, lalu terbitkan di admin.

