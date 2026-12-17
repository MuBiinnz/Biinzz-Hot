# Kode aplikasi BiinzzHot

Next.js (App Router) + Payload CMS 3 + PostgreSQL + Tailwind CSS 4. Desainnya ada di [TDD rinci](../hasil/2026-12-14-tdd-rinci.md), dan urutan pekerjaannya di [backlog](../hasil/2026-12-14-backlog-mvp.md).

## Prasyarat

- **Node.js ≥ 24.22.3.** Ini syarat Payload 3.96. Jalankan `nvm use` untuk memakai versi dari `.nvmrc`.
- npm 11+.
- Docker, untuk PostgreSQL dev (`docker-compose.dev.yml`, port 127.0.0.1:5433).

## Menjalankan

```bash
nvm use
npm install
cp .env.example .env   # isi DATABASE_URL & PAYLOAD_SECRET. JANGAN di-commit.
npm run db:up          # PostgreSQL dev
npm run dev      # http://localhost:3000 dan http://localhost:3000/admin
```

## Script

| Script                                                 | Fungsi                                                                                                                                                                                                                                |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                          | Server dev                                                                                                                                                                                                                            |
| `npm run db:up` / `db:down`                            | Nyalakan / matikan PostgreSQL dev                                                                                                                                                                                                     |
| `npm test`                                             | Semua test Vitest (unit + integrasi)                                                                                                                                                                                                  |
| `npm run test:unit`                                    | Unit test murni (`src/**/*.test.ts`)                                                                                                                                                                                                  |
| `npm run test:int`                                     | Test integrasi Payload Local API (`tests/integration/`). DB `<nama>_test` dibuat ulang setiap run (butuh `db:up`)                                                                                                                     |
| `npm run test:e2e`                                     | Playwright (desktop + mobile) di port 3100. Lokal memakai `next dev`; dengan `CI=1` memakai `next start` dari hasil build (butuh `npm run build` dan DB kosong atau yang sudah dimigrasi). Browser: `npx playwright install chromium` |
| `npm run seed:dev`                                     | Buat super-admin dev (password acak dicetak sekali di terminal) + pengaturan situs awal. Menolak di production                                                                                                                        |
| `npm run migrate:create -- <nama>` / `npm run migrate` | Buat / jalankan migrasi. Dev memakai push otomatis; production menjalankan migrasi saat start                                                                                                                                         |
| `npm run build` / `npm start`                          | Build & jalankan production                                                                                                                                                                                                           |
| `npm run lint`                                         | ESLint (flat config, `eslint-config-next`)                                                                                                                                                                                            |
| `npm run typecheck`                                    | `tsc --noEmit` (strict)                                                                                                                                                                                                               |
| `npm run format` / `format:check`                      | Prettier                                                                                                                                                                                                                              |
| `npm run generate:types`                               | Regenerasi `src/payload-types.ts`                                                                                                                                                                                                     |
| `npm run generate:importmap`                           | Regenerasi import map admin                                                                                                                                                                                                           |

## Deploy (QA-01)

- Image produksi: `Dockerfile` (Next.js standalone, Node 24, user non-root, health check `/api/sehat`). Tidak ada rahasia atau domain di image; semuanya dari env saat runtime.
- `deploy/`: compose per lingkungan (app + PostgreSQL), Caddy (HTTPS otomatis, satu-satunya yang membuka 80/443), `deploy.sh <staging|production> <tag>` (satu perintah, menunggu sehat), `dc.sh` (compose per lingkungan), contoh env, dan [`deploy/RUNBOOK.md`](deploy/RUNBOOK.md).
- CI `image-web.yml`: build + smoke (container + PostgreSQL, migrasi saat start, `/api/sehat`) di setiap PR; push ke `ghcr.io/mubiinnz/biinzzhot-web` (tag sha + `main`) saat merge ke main.
- Media: `MEDIA_DIR` (container: volume `/app/media`; lokal: `kode/media`).
- Backup (QA-02): `deploy/backup/backup.sh <lingkungan>` (DB + media ke bucket R2 privat, retensi 14 harian + 8 mingguan, otomatis sebelum deploy production), `restore.sh`, `drill.sh` (restore ke DB kosong), `uji-rotasi.sh`. Lihat RUNBOOK bagian 7.

- **GraphQL Payload dimatikan** (TDD §7.3, A7).
- `.npmrc` memakai `legacy-peer-deps=true` bawaan template Payload. Alasannya, peer range React/Next di paket Payload belum selalu sinkron.
- **Install script npm:** hanya `esbuild` yang diizinkan (`allowScripts` di `package.json`).
- **Env divalidasi** oleh `src/lib/env.ts` (Zod). Aplikasi berhenti dengan daftar variabel yang kurang, tanpa menampilkan nilainya.
- `vite` dipasang eksplisit sebagai peer dependency Vitest, karena `legacy-peer-deps` membuat peer tidak terpasang otomatis.
- **Logging:** `src/lib/logger.ts` menulis JSON satu baris dan menyensor key sensitif (password, token, secret, cookie, authorization, email, apiKey). Log Payload (pino) juga disensor. Level diatur lewat `LOG_LEVEL`.
- **Request ID:** `src/proxy.ts` (Next 16 _proxy_, pengganti middleware) memberi header `x-request-id` di setiap request dan response. ID dari luar hanya dipakai kalau formatnya aman.
- **Health check:** `GET /api/sehat` → `{ok, db}`, atau 503 tanpa detail bila DB bermasalah.
- **Alert error (QA-07):** setiap `logger.error` dan error request yang tidak tertangani (`src/instrumentation.ts`, `onRequestError`) dikirim ke `ALERT_WEBHOOK_URL` (opsional; Slack/Discord/Mattermost/Google Chat) lewat `src/lib/alert.ts`. Isi tersensor, path tanpa query, maksimal sekali per 5 menit per error dan 20 per jam. Uptime dipantau dari luar ke `/api/sehat` (RUNBOOK §8).
- **Catatan `NEXT_PUBLIC_*` di server:** jangan tulis `process.env.NEXT_PUBLIC_X` langsung, karena nilainya diganti saat build (image Docker di-build tanpa nilai situs). Pakai `getEnv()` atau teruskan `process.env` utuh ke fungsi.
- **404 situs** memakai catch-all `(situs)/[...tidakAda]`, karena aplikasi punya dua root layout.
- **Peran & akses:**
  - fungsi akses ada di `src/access/peran.ts`, aturan akun di `src/domain/pengguna/aturan.ts`;
  - tidak ada pendaftaran publik;
  - pengguna pertama otomatis menjadi super-admin;
  - admin tidak bisa membuat atau mengubah super-admin;
  - akun terkunci 10 menit setelah 5 kali login gagal.
- **Media:**
  - hanya jpeg, png, webp, atau avif (dicek dari isi file), maksimal 5 MB;
  - nama file diacak;
  - dikonversi ke webp, sehingga EXIF terbuang;
  - ukuran turunan 400/800/1200/1600, tanpa memperbesar gambar.
- **Design system:** arah visual, token, dan aturan komponen ada di `../DESIGN.md`. Token warna terang/gelap ada di `src/app/(situs)/globals.css`. Kontras semua pasangan token dicek otomatis oleh `src/lib/kontras-token.test.ts`, jadi ubah token hanya bersama test itu. Komponen dasar ada di `src/components/ui/`, layout publik di `src/components/layout/`.
- **Tema:** `data-theme` di `<html>` diatur sebelum render oleh skrip inline `SkripTema` (pilihan tersimpan di `localStorage`, atau preferensi sistem). CSP mengizinkannya lewat `'unsafe-inline'` (lihat Header keamanan).
- **Render situs per request** (`dynamic = 'force-dynamic'` di layout situs), karena pengaturan situs dibaca dari DB dan build tidak boleh bergantung pada DB. Cache data menyusul di W2 (PUB-09).
- **Editorial (PUB-01):**
  - koleksi `categories`, `tags`, `articles`;
  - akses ada di `src/access/editorial.ts`, aturan murni (waktu baca, visibilitas publik) di `src/domain/editorial/artikel.ts`;
  - visitor hanya melihat artikel `published`, atau `scheduled` yang jadwalnya sudah lewat;
  - contributor hanya melihat dan mengubah draft miliknya;
  - status, jadwal, dan waktu terbit **hanya** berubah lewat endpoint transisi (lihat "Workflow editorial" di bawah); lewat form admin atau REST biasa nilainya diabaikan;
  - slug unik otomatis lewat `src/lib/slug-unik.ts`;
  - riwayat revisi memakai versions Payload, maksimal 50 per artikel.
- **Daftar berita (PUB-02):**
  - `/berita`, `/kategori/[slug]`, `/tag/[slug]`, 12 artikel per halaman (`?halaman=N`);
  - nomor halaman yang rusak jatuh ke halaman 1, halaman di luar rentang menghasilkan 404;
  - query ada di `src/lib/berita/query.ts` dan selalu berjalan sebagai visitor, jadi aturan visibilitas tetap di access koleksi;
  - menu "Berita" aktif (`aria-current="true"`) juga di detail, kategori, tag, dan penulis.
- **Workflow editorial (EDT-01–08):**
  - state machine murni di `src/domain/editorial/transisi.ts` (`canTransition`, `applyTransition`, `daftarTransisi`, aktor `SISTEM`);
  - `POST /api/articles/:id/transition` `{to, notes?, publishAt?}` (`src/lib/editorial/endpoint-transisi.ts`) → 200 `{doc}`, atau 400 body rusak, 401 tanpa sesi, 403 tidak berwenang, 404 tidak ada/bukan milik, 409 transisi tidak sah, 422 syarat belum terpenuhi;
  - `jalankanTransisi` (`src/lib/editorial/transisi-server.ts`) bekerja dalam satu transaksi: kunci baris `FOR UPDATE` (dua editor bersamaan → hanya satu berhasil), baca dengan hak akses aktor, patch, entri `editorial-reviews`, entri `audit-logs`;
  - panel status di sidebar artikel (`src/components/admin/PanelTransisi.tsx`, field `ui`): hanya tombol dari `daftarTransisi`; revisi/tolak minta catatan, jadwal minta waktu, arsip minta konfirmasi; tombol dikunci selama ada perubahan belum disimpan; error server tampil di `role="alert"`. Panel memakai `div`, bukan `form`, karena berada di dalam form dokumen Payload;
  - penjadwalan (EDT-05): pengunjung melihat artikel `scheduled` tepat saat jadwal tiba (aturan visibilitas). Job Payload `rapikanJadwalArtikel` (`src/jobs/index.ts`, antrean `jadwal`, cron `0 */5 * * * *`) lalu mengubah statusnya menjadi `published` lewat transisi sistem (`src/lib/editorial/jadwal.ts`). `autoRun` butuh server Node yang hidup terus (`next start`), bukan serverless; dimatikan saat test. Menjalankan/mengantrekan job lewat API hanya admin+;
  - notifikasi in-app (EDT-07): koleksi `notifications` (tersembunyi dari menu); dibuat oleh transisi dalam transaksi yang sama (submit → semua editor+ aktif; keputusan/terbit/arsip → penulis; aktor tidak dikirimi); penerima hanya bisa membaca miliknya dan mengisi `readAt`;
  - dashboard editorial (`src/components/admin/DasborEditorial.tsx`, `admin.components.beforeDashboard`, data dari `src/lib/editorial/dasbor.ts` dengan hak akses pengguna): artikel saya per status, catatan editor terakhir (contributor), notifikasi + tandai dibaca, antrean review (editor+);
  - riwayat revisi (EDT-08): versi Payload artikel dibaca editor+ semua, contributor hanya versi artikel miliknya (`bacaVersiArtikel`, `readVersions`). Pulihkan versi (restore) mengembalikan isi saja; `status`, `publishAt`, `publishedAt` tetap milik transisi (akses field "nilai sama boleh" + guard `beforeChange` yang hanya dilewati `context.transisi`). Panel status menampilkan 5 "Riwayat status" terakhir (dari → ke, pelaku atau "Sistem", waktu, catatan editor) dari `editorial-reviews`;
  - `editorial-reviews` dan `audit-logs` append-only (create/update/delete ditutup untuk semua peran). Contributor hanya membaca riwayat artikel miliknya; audit hanya admin+.
- **Identitas & undangan (EDT-06):**
  - pendaftaran publik mati: akun hanya dibuat admin+ (`first-register` hanya saat DB belum punya pengguna);
  - undangan = token set-password Payload, berlaku 72 jam, tautan baru membatalkan yang lama (`src/lib/pengguna/undangan.ts`). `POST /api/users/:id/undangan` (admin+, admin tidak untuk super-admin) → `{tautan, berlakuSampai, terkirim}`; panel "Undangan & kata sandi" di sidebar pengguna menampilkan tautan + tombol salin;
  - email undangan hanya dikirim bila adapter email sungguhan terpasang (adapter bawaan `console` dianggap belum terpasang); akun baru buatan admin otomatis dikirimi undangan saat itu. Token tidak pernah masuk log atau audit;
  - kunci login: 5 kali gagal → terkunci 10 menit (sandi benar pun ditolak);
  - audit akun (`src/lib/pengguna/hook-pengguna.ts`): dibuat, perubahan peran/status/izin iklan, dihapus, undangan dibuat.
  - audit penghapusan (`src/lib/audit.ts`, `<koleksi>.dihapus`) untuk artikel, kategori, tag, layanan, portofolio, halaman, media, lead, pengiklan, kampanye, creative. Judul ikut dicatat kecuali untuk koleksi berisi data pribadi (lead): di sana hanya id. Penghapusan yang ditolak tidak tercatat;
  - audit pengaturan situs (`site-settings.diubah`): nama field yang berubah, plus nilai sebelum/sesudah untuk kill switch iklan dan analitik. Simpan tanpa perubahan tidak dicatat.
- **Iklan (ADS-01, ADS-02):**
  - koleksi grup "Iklan": `advertisers`, `campaigns` (pembayaran dicatat manual, tanpa data kartu), `ad-creatives` (URL tujuan wajib https, alt wajib, bobot 1–10, label default "Iklan"), `ad-slots`;
  - akses (`src/access/iklan.ts`): admin+, atau editor dengan flag `canManageAds`. Contributor tidak pernah, walau flag tercentang;
  - slot tetap (`beranda-atas`, `artikel-tengah`, `artikel-sidebar`) dibuat otomatis saat Payload mulai (`onInit` → `pastikanSlotIklan`, idempoten). Slot tidak bisa dibuat/dihapus dari admin, hanya dinyalakan/dimatikan dan diubah ukurannya;
  - hapus aman: pengiklan yang masih punya kampanye dan kampanye non-draf atau yang punya creative ditolak (409);
  - state machine kampanye murni (`src/domain/iklan/kampanye.ts`, TDD §6.2) + `POST /api/campaigns/:id/transition` `{to, reason?, override?}` (401/403/404/409/422, kunci baris `FOR UPDATE`, audit `kampanye.transisi`). Status hanya berubah lewat endpoint ini;
  - jadwalkan butuh pembayaran lunas ≥ harga, atau override dengan alasan (tercatat di status dan audit); jeda/tolak/batal wajib alasan; pengajuan butuh minimal satu slot;
  - `statusEfektif`: kampanye terjadwal dihitung tayang/selesai menurut jam; job `rapikanStatusKampanye` (antrean `jadwal`, tiap 5 menit) merapikan status tersimpan;
  - panel status di sidebar kampanye (`PanelKampanye`): hanya tombol yang sah untuk status dan jam sekarang; alasan/override diminta di panel;
  - audit `kampanye.pembayaran` setiap kali daftar pembayaran berubah (jumlah saja, tanpa nomor referensi).
- **Iklan tayang (ADS-03):**
  - `isCreativeEligible` (`src/domain/iklan/eligibilitas.ts`, TDD §6.3): kill switch, slot aktif, slot dipilih kampanye, kampanye `scheduled`/`active`, `startAt ≤ now < endAt`, creative disetujui, format cocok, media ada. Lebih dari satu kandidat: acak berbobot `weight`;
  - kandidat per slot di-cache bertag `konten` (`src/lib/iklan/tayang.ts`), tetapi periode disaring saat render, jadi cache tidak menayangkan iklan yang sudah lewat. Hanya data publik yang keluar (tanpa harga, pembayaran, atau pengiklan). Galat = tanpa iklan;
  - `SlotIklan`/`KotakIklan` (`src/components/iklan/SlotIklan.tsx`): tanpa iklan tidak merender apa pun; dengan iklan, label sponsor tampil dan kotak memakai rasio slot (tanpa layout shift). Tautan `rel="sponsored noopener noreferrer"`;
  - penempatan: `beranda-atas` (di bawah hero), `artikel-tengah` (setelah isi), `artikel-sidebar` (desktop: artikel menjadi kolom kiri hanya bila iklan samping tayang; mobile: setelah isi);
  - perubahan kampanye, creative, dan slot merevalidasi cache publik.
- **Event impresi & klik (ADS-04):**
  - setiap iklan yang tayang membawa token HMAC-SHA256 (`src/domain/iklan/metrik.ts`; rahasia `AD_TOKEN_SECRET`, atau `PAYLOAD_SECRET` bila kosong, lalu diturunkan per keperluan) berisi creative, kampanye, slot, dan waktu terbit; masa berlaku 30 menit;
  - impresi: `PemantauIklan` mengirim `POST /api/iklan/event` sekali, setelah ≥ 50% kotak terlihat selama 1 detik (`sendBeacon`, cadangan `fetch keepalive`). Respons selalu 204;
  - klik: tautan iklan menuju `GET /api/iklan/klik/:token` → 302 ke URL tujuan (https saja). Token palsu → 302 ke `/`; token sah yang kedaluwarsa tetap diarahkan tetapi tidak dihitung;
  - event ditolak bila: token tidak sah/kedaluwarsa, user-agent bot/headless/kosong, lebih dari 60 event per menit per pengunjung (pembatas di memori, cukup untuk satu server), creative bukan milik kampanye, atau kampanye di luar periode tayang;
  - dedupe: kunci `jenis + creative + hash pengunjung + jendela 30 menit` unik di DB (`insert … on conflict do nothing`), aman untuk permintaan bersamaan;
  - privasi: IP dan user-agent hanya dipakai untuk hash harian bergaram (garam berganti tiap hari UTC); tabel `ad_events` tidak menyimpan IP, user-agent, atau hash pengunjung mentah;
  - koleksi `ad-events` hanya bisa dibaca admin/`canManageAds`, tidak bisa dibuat/diubah/dihapus dari admin. Creative yang sudah punya event tidak bisa dihapus (409), cukup ubah persetujuannya.
- **Laporan kampanye (ADS-05):**
  - `GET /api/campaigns/:id/report?dari=YYYY-MM-DD&sampai=YYYY-MM-DD` (admin+ atau editor dengan `canManageAds`; 401/403/404/400). Tanpa tanggal: periode kampanye sampai hari ini; rentang maksimum 366 hari;
  - isi: total, per creative (termasuk yang belum tayang), per slot, dan per hari. Hari dihitung dalam WIB (`occurred_at at time zone 'Asia/Jakarta'`);
  - CTR = klik ÷ impresi, 0 bila impresi 0 dan tampil "—" di UI (`src/domain/iklan/laporan.ts`, `metrik.ts`);
  - tampil di halaman edit kampanye (`LaporanKampanye`) dengan pilihan rentang tanggal dan catatan cara angka dihitung, termasuk keterbatasan adblock dan beacon gagal.
- **Kill switch & kebijakan iklan (ADS-06):**
  - `Pengaturan situs → Iklan aktif (kill switch)`: dimatikan = semua slot di semua halaman hilang saat itu juga (perubahan pengaturan merevalidasi cache publik). Kampanye, jadwal, dan laporan tidak berubah. Bawaan: mati;
  - label sponsor iklan diberi tautan "Tentang iklan" ke `/kebijakan-iklan` hanya bila halaman itu sudah diterbitkan pemilik. Isi kebijakan ditulis pemilik di admin, tidak di-seed.
- **Detail artikel & penulis (PUB-03):**
  - `/berita/[slug]` (draft, jadwal belum tiba, atau slug salah menghasilkan 404) dan `/penulis/[slug]`;
  - halaman penulis hanya ada bila penulis punya artikel publik, dan hanya menampilkan nama, bio, dan avatar (tanpa email atau peran);
  - isi Lexical dirender oleh `IsiArtikel`: href disaring `hrefAman` (tautan `javascript:`/`data:` jadi teks biasa), tautan keluar diberi `rel="noopener noreferrer"` (+`sponsored` di artikel bersponsor), dan H1 di isi diturunkan ke H2.
- **Konten perusahaan (PUB-04):**
  - koleksi `services`, `portfolio-items`, `pages`: dikelola admin+, visitor hanya melihat yang `published`;
  - route `/layanan`, `/portofolio` (plus detail) dan halaman CMS `/tentang`, `/kebijakan-privasi`, `/syarat`, `/kebijakan-editorial`, `/kebijakan-iklan` (`src/lib/perusahaan/halaman.ts`);
  - halaman CMS yang belum terbit menghasilkan 404; "Tentang" di menu dan tautan legal di footer hanya muncul bila halamannya terbit;
  - isi legal **ditulis dan diterbitkan pemilik** di admin, tidak di-seed;
  - seed `pastikanLayananAwal` membuat 8 layanan dokumen induk (dev: tampil; production: tidak tampil sampai diperiksa pemilik).
- **Form lead (PUB-06):**
  - `/kontak` (sumber `kontak`, pilihan layanan; `?layanan=<slug>` memilih layanan awal) dan `/pasang-iklan` (sumber `advertise`);
  - koleksi `contact-leads`: tidak bisa dibuat lewat API publik (create `false`), dibaca/diubah admin+; IP hanya disimpan sebagai hash (garam `PAYLOAD_SECRET`);
  - urutan proses (`src/lib/lead/proses.ts`): honeypot `situs_web` (bot diberi "berhasil" palsu) → validasi Zod → Turnstile → batas 5 kiriman/jam per IP → simpan;
  - Turnstile aktif bila `TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` diisi (wajib berpasangan); verifikasi gagal-tertutup;
  - notifikasi lead baru saat ini hanya log server (`lead baru diterima`). Email menyusul setelah adapter email dipasang.
  - konstanta lead (sumber, status, anggaran, nama honeypot) ada di `src/domain/lead/konstanta.ts` tanpa zod. Komponen klien wajib mengimpor dari sana, bukan dari `skema.ts`: zod di bundle browser memicu pelanggaran CSP eval (uji JIT `Function("")`).
- **SEO (PUB-07):**
  - semua halaman memakai `metadataSeo()` (`src/lib/seo-situs.ts`): title unik, description, canonical, Open Graph, Twitter. Gambar OG bawaan diambil dari pengaturan situs › SEO bawaan;
  - halaman daftar ke-2 dst. memakai canonical `?halaman=n` dan judul "(halaman n)";
  - artikel: canonical bisa diisi manual (`seo.canonical`), JSON-LD `NewsArticle`; beranda: JSON-LD `Organization` + `WebSite`. JSON-LD di-escape (`jsonLdAman`);
  - `/sitemap.xml` (`src/lib/sitemap.ts`) hanya berisi URL publik; kategori/tag/penulis hanya bila punya artikel publik. `/robots.txt` menutup `/admin`, `/api/`, `/cari`;
  - URL absolut memakai `NEXT_PUBLIC_SITE_URL`, jadi **wajib diisi domain asli di production**.
- **Pencarian (PUB-08):** `/cari?q=` mencari judul atau ringkasan artikel publik (`whereCari`, `like` Payload = tanpa beda huruf besar/kecil), paginasi 12, minimal 2 huruf, maksimal 100. Halaman hasil `noindex` dan diblokir di robots. Full-text Postgres (P1) bisa menggantikan `whereCari` nanti.
- **Cache & revalidasi (PUB-09):**
  - halaman dirender per request; query publik dibungkus `denganCache` (`src/lib/cache.ts`, `unstable_cache`, tag `konten`, umur maks. 60 detik);
  - hook `afterChange`/`afterDelete` di koleksi publik dan pengaturan situs memanggil `revalidasiKonten` (`src/lib/revalidasi.ts`), jadi perubahan dari admin langsung tampil. Perubahan user hanya menghapus cache bila field profil publik berubah;
  - pencarian tidak dicache (kombinasi kueri tak terbatas). Perubahan langsung di DB (di luar Payload) baru tampil setelah ≤ 60 detik;
  - gambar: `next/image` dengan `sizes`, `preload` untuk gambar utama.
- **Header keamanan** (`src/lib/header-keamanan.ts`, dipasang di `next.config.ts`): HSTS, nosniff, Referrer-Policy, `X-Frame-Options: DENY`, Permissions-Policy, dan CSP **enforce** (QA-03). `X-Powered-By` dimatikan.
  - CSP umum tanpa CDN dan tanpa `unsafe-eval`; `/admin` menambah `cdn.jsdelivr.net` + `worker-src blob:` untuk editor JSON Monaco milik Payload; `next dev` menambah `unsafe-eval`.
  - `script-src` memakai `'unsafe-inline'`, bukan nonce/hash: data RSC Next.js ditulis inline, dan nonce memaksa semua halaman dirender dinamis (ISR/cache hilang). XSS ditutup di sumbernya (tanpa HTML mentah, URL http(s), JSON-LD di-escape).
- **CSRF:** `csrf` Payload = origin `NEXT_PUBLIC_SITE_URL`; cookie sesi dari origin lain diabaikan. Nilai env itu harus sama persis dengan alamat di browser.
- **Login** (`src/lib/pengguna/keamanan-login.ts`): selain kunci akun 5×/10 menit, 10 login gagal per IP per 15 menit → 429, lupa sandi 5 per IP per 15 menit (hanya request HTTP). Login gagal dicatat `users.login_gagal` di Log audit (alasan, id akun, hash IP; tanpa email/IP mentah).
- **Data E2E:** `tests/e2e/data.ts` mengisi DB uji lewat REST memakai akun first-register khusus E2E. Di DB yang sudah berisi pengguna lain, test berbasis data dilewati (skip).
- **Setelah mengubah koleksi atau field:** jalankan `npm run generate:types`, `npm run generate:importmap`, dan `npm run migrate:create -- <nama>`. CI gagal bila types atau import map tidak sinkron. Import map yang basi membuat editor admin (mis. Lexical) tidak tampil, tanpa error build.
- **E2E smoke** (`tests/e2e/`): beranda (lang, judul, request ID), tanpa overflow horizontal di mobile, 404 situs + tautan kembali, health check, panel admin.
