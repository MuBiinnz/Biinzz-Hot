# Workstream: website-produk-berita

- **Dibuat:** 2026-12-07
- **Status:** 🔄 Berjalan (F1, F2a & F6 selesai; deploy menunggu VPS & domain)
- **Tujuan:** Website untuk menampilkan produk web, game, dan produk lain, ditambah portal berita.

## Tahapan

| Tahap | Nama | Status |
|-------|------|--------|
| W1 | Brainstorming kebutuhan & tujuan | ✅ Selesai |
| W2 | Pilih pendekatan arsitektur | ✅ Selesai |
| W3 | Dokumen desain disetujui | ✅ Selesai |
| W4 | Rencana implementasi | ✅ Selesai |
| W5 | Implementasi (F1–F6) | 🔄 Berjalan: F1 ✅, F2a ✅, F6 ✅, F2b (deploy sungguhan) ⏳ menunggu VPS & domain, F3–F5 ⏳ |

## Permintaan awal user (2026-12-07)

**Tech stack yang diusulkan user:**
- Frontend: Next.js (App Router) + TypeScript + Tailwind CSS
- 3D: Three.js (WebGPURenderer + fallback WebGLRenderer) + React Three Fiber / Drei + Blender (glTF/GLB + Draco + KTX2)
- Animasi: GSAP (ScrollTrigger) + Lenis
- Backend & CMS: Hono (Bun) + REST / tRPC
- Database: PostgreSQL (pgvector) + Drizzle ORM
- Storage & cache: Cloudflare R2 + Redis / Upstash
- Hosting: Cloudflare Pages / Vercel + Neon / Supabase

**Halaman:**
- Beranda: showcase produk 3D interaktif + highlight berita
- Tentang Kami
- Produk: katalog 3D interaktif + spesifikasi + demo/preview
- Portal Berita: daftar artikel, kategori, pencarian semantik, detail berita
- Kontak Kami
- FAQ & Dukungan

## Audiens & tujuan (jawaban user, 2026-12-07)

| Pengunjung | Yang mereka lakukan di website |
|------------|--------------------------------|
| Remaja pemain game | Mencoba game yang diposting, lalu mencarinya di Play Store dan platform lain |
| Pebisnis startup / UMKM | Melihat bahwa di sini ada jasa pembuatan website yang mereka butuhkan |
| Keduanya (portal berita) | Mengikuti info dunia teknologi & game, serta info diskon pembuatan website |

Kesimpulan sementara: website = etalase studio game + jasa pembuatan web, dengan portal berita
sebagai alasan pengunjung kembali dan saluran promo.

## Keputusan (2026-12-07)

1. **Satu tombol utama per jenis produk.** Game: "Main / Download di Play Store". Jasa web: "Konsultasi gratis" (WhatsApp/form). Jalur remaja dan pebisnis tidak dicampur.
2. **3D wajib punya versi ringan untuk HP spek rendah**, supaya halaman tetap cepat untuk pengunjung remaja yang mayoritas dari HP.
3. **Cara "mencoba game" = campuran (opsi C):** semua game tampil dengan trailer + screenshot + tombol Play Store; game yang punya versi web/demo bisa dimainkan langsung di browser.
   Alternatif yang ditolak: A (semua game wajib versi web: berat & butuh ekspor tiap game), B (tanpa demo sama sekali: pengunjung tidak benar-benar mencoba).

4. **Konten berita = campuran (opsi C):** berita umum teknologi/game dikurasi otomatis (judul + ringkasan pendek + tautan sumber asli, disetujui sebelum tayang); promo diskon jasa web, rilis game, dan artikel unggulan ditulis manusia. Tidak menyalin artikel utuh dari situs lain (hak cipta).
   Alternatif yang ditolak: A (semua ditulis sendiri: portal berisiko sepi), B (semua kurasi: tidak ada konten promosi sendiri).
   Alasan user: nanti bekerja sama dengan banyak pembuat game dan penulis penyuka game, sekaligus mempromosikan game yang bagus.

5. **Kontributor luar mendaftar dan menulis sendiri di website (sistem akun).** Keputusan user: ada sistem "daftar menjadi penulis"; kontributor luar menulis langsung di sana.
   Rincian (dikonfirmasi user 14:39, mengoreksi catatan 14:33):
   - Pendaftaran penulis/developer masuk sebagai notifikasi di dashboard admin; admin cek, lalu setujui atau tolak. Akun belum disetujui tidak bisa menulis.
   - **Tulisan TIDAK diperiksa sebelum tayang** (pemeriksaan memakan waktu), kecuali konten yang "betul-betul penting". Kriteria "penting" belum ditentukan.
   - Tiap kontributor punya halaman profil (nama, foto, daftar tulisan). User menambahkan: **keuntungan dibagi juga ke pihak website**; mekanismenya belum jelas.
   - Pembuat game punya **halaman developer sendiri** (dibuatkan), berisi profil + daftar game mereka.
   - Sistem akun ada sejak peluncuran pertama.
   Alternatif yang ditolak: lewat admin saja (admin jadi penyumbat). Catatan: "langsung tayang tanpa diperiksa" sempat ditolak AI karena rawan spam; user memilih tulisan tetap langsung tayang, tapi spam dicegah lewat persetujuan akun di depan.

6. **Alur pebisnis = opsi B:** tombol "Lihat paket" → halaman paket harga "mulai dari" + contoh hasil kerja → form brief proyek (jenis website & keinginan desain) → hubungi via WhatsApp. Promo diskon di portal berita mengarah ke paket terkait.
   Alternatif yang ditolak: A (hanya WA + form singkat: harga dijelaskan manual satu per satu), C (order & bayar online: jasa web perlu diskusi dulu, menambah urusan pembayaran/refund/pajak).

7. **Arsitektur = gabungan A + B (hybrid).** Keputusan user: gabungkan A dan B, maksimalkan agar berjalan tanpa hambatan.
   Rancangan AI: Next.js + Payload CMS dalam satu aplikasi (tampilan, panel admin, akun, peran, konten) + layanan Hono di Bun terpisah (pencarian semantik, kurasi berita terjadwal, embedding, data statistik/bagi hasil). Keduanya memakai PostgreSQL yang sama; Payload pemilik tabel konten, Hono pemilik tabel layanannya sendiri dan hanya membaca tabel konten. Hosting: Vercel (Next.js + Payload), Railway/Fly/VPS (Hono-Bun), Neon (Postgres + pgvector), R2 (media & aset 3D), Upstash Redis (cache, rate limit, antrean tugas).
   Alternatif: A murni (panel admin dibangun dari nol), B murni (Hono/tRPC keluar), C (Hono di Workers + Supabase, panel admin tetap bikin sendiri).

8. **Bagi hasil tayangan.** Keputusan user: kontributor mendapat keuntungan dari tayangan kontennya; semua uang masuk ke pihak website dulu; tiap akhir bulan dihitung per kontributor setelah dipotong bagi hasil untuk website (pemeliharaan, dll.).
   Mekanisme rinci (AI): lihat dokumen desain bagian 11.

9. **Anggaran operasional maksimal Rp700.000/bulan** [User; awalnya Rp600 rb, dinaikkan 14:56] → hosting 1 VPS 4 vCPU / 8 GB (Docker Compose: Next.js+Payload, Hono-Bun, Redis) + layanan gratis (Neon Free, R2, Cloudflare, Resend), perkiraan Rp340–540 rb/bulan [AI]. Lihat desain §15.
10. **Katalog produk umum** [User: "bisa yang lain juga"]: produk berjenis game, website/aplikasi, template, dll.; produk dan artikel tampil sebagai kartu bersampul (sampul wajib). Lihat desain §9.
11. **Model 3D v1 seadanya** [User]: placeholder yang mudah diganti; otomasi pembuatan model 3D lewat Blender menjadi workstream terpisah nanti, setelah user menyiapkan Blender.

## Dokumen desain

- [hasil/2026-12-07-desain-website.md](hasil/2026-12-07-desain-website.md) (✅ disetujui user 2026-12-07 14:59)

## Rencana implementasi

- Peta fase F1–F6 + rencana rinci F1: [hasil/2026-12-07-rencana-fase-1-fondasi.md](hasil/2026-12-07-rencana-fase-1-fondasi.md) (✅ dieksekusi dengan subagen, selesai 2026-12-08)
- Lokasi kode (keputusan AI): `02-workstreams/website-produk-berita/kode/`, karena user meminta semua kegiatan masuk ke repo ini.

## Hasil Fase 1 — Fondasi (selesai 2026-12-08)

Kode: [`kode/`](kode/) (Bun monorepo, `apps/web` = Next.js 16 + Payload 3.94 + PostgreSQL).

- **Akun & peran:** admin/penulis/developer. Pendaftaran di `/daftar` (dengan Turnstile) masuk sebagai `menunggu` dan baru bisa login setelah disetujui admin. Rekening dienkripsi AES-256-GCM.
- **Konten:** Artikel (biasa/bersponsor/promo-jasa-web/kurasi), Produk (katalog umum + game developer), Media, Kategori, Jenis Produk, Paket, Brief, FAQ, Laporan.
- **Aturan:** bersponsor perlu persetujuan admin; akun baru (< 30 hari) maksimal 5 terbitan/hari (WIB); akun dibekukan → kontennya diturunkan; sampul wajib.
- **Halaman situs:** beranda (jalur remaja & pebisnis + Berita terbaru), produk, detail produk (demo game di iframe origin terpisah), developer, jasa web → brief → WhatsApp, berita (filter, cari, 12/halaman), detail berita, penulis, Tentang, Kontak, FAQ, daftar, sitemap, robots, metadata Open Graph & JSON-LD.
- **Tes:** Vitest (integrasi) + Playwright (e2e); semua hijau, angka terakhir ada di log 2026-12-08.
- **Keputusan teknis AI:** [`03-pengetahuan/keputusan/2026-12-08-keputusan-eksekusi-fase-1.md`](../../03-pengetahuan/keputusan/2026-12-08-keputusan-eksekusi-fase-1.md).

### Backlog F2 (status setelah F2a)
- ✅ Dikerjakan di F2a: `serverURL`, cookie `secure`, CORS/CSRF; validasi env saat boot; `DEMO_ORIGIN` wajib beda origin & https; sanitasi tautan rich text; batas `?halaman=`/`?q=`.
- ⏳ F3: rate limit (Redis) untuk login, daftar, brief, laporkan.
- ⏳ Saat deploy pertama (F2b): uji bucket R2 sungguhan, firewall Cloudflare, perpanjangan TLS lewat Cloudflare, login admin di balik Cloudflare + Caddy.
- ⏳ Nanti: cek migrasi yang lupa dibuat di CI; tautan internal rich text; persempit blok demo di Caddy saat demo game pertama.

## Hasil Fase 2a — Persiapan deploy (selesai 2026-12-08)

Rencana: [hasil/2026-12-08-rencana-fase-2a-persiapan-deploy.md](hasil/2026-12-08-rencana-fase-2a-persiapan-deploy.md).

- **Image Docker** (`kode/apps/web/Dockerfile`): satu image untuk produksi & staging; migrasi database jalan otomatis saat start, gagal → kontainer berhenti; `/api/sehat`.
- **Server** (`kode/deploy/`): Docker Compose produksi (web, web-staging, Caddy), Caddyfile, contoh env produksi & staging.
- **Pengerasan:** env wajib dicek saat start; tautan aman di artikel & deskripsi produk; batas input portal berita.
- **CI** (`.github/workflows/`): tes otomatis di setiap PR; image ke GHCR saat `main` berubah; tombol deploy manual (aktif setelah secret VPS diisi).
- **Backup:** harian ke bucket R2 **privat terpisah**, rotasi 14 harian + 8 mingguan, skrip restore dengan pengaman produksi; firewall khusus IP Cloudflare.
- **Runbook deploy:** [kode/deploy/RUNBOOK.md](kode/deploy/RUNBOOK.md): langkah demi langkah dari sewa VPS sampai admin pertama, backup, dan rollback.
- **Keputusan teknis AI:** [`03-pengetahuan/keputusan/2026-12-08-keputusan-eksekusi-fase-2a.md`](../../03-pengetahuan/keputusan/2026-12-08-keputusan-eksekusi-fase-2a.md).

## Hasil Fase 6 — Showcase 3D & desain visual (selesai 2026-12-11)

Rencana: [hasil/2026-12-08-rencana-fase-6-showcase-visual.md](hasil/2026-12-08-rencana-fase-6-showcase-visual.md).

- **Desain visual:** tema gelap, aksen hijau (Gamer) & biru (Bisnis), font Space Grotesk + Inter (di-host sendiri), menu mobile tanpa JS, target sentuh ≥ 44 px, kontras WCAG AA.
- **Model 3D dari admin:** koleksi **Model 3D** (GLB, ≤ 15 MB, tanpa rujukan berkas eksternal, hanya admin), global **Beranda** (model showcase, judul hero), field `model3d` di produk. Panduan menyiapkan GLB ada di [kode/README.md](kode/README.md).
- **Showcase 3D tiga tingkat:** penuh (WebGPU) / standar (WebGL) / ringan (poster tanpa 3D untuk HP lemah, Save-Data, reduced-motion). 3D dimuat setelah halaman tampil; gagal → kembali ke poster. Tombol "Jeda animasi 3D".
- **Animasi scroll** (GSAP + Lenis) hanya di beranda; halaman berita tanpa Three.js/GSAP.
- **Performa** (Lighthouse mobile, build lokal): LCP ±0,8 dtk & CLS 0 di `/` dan `/berita`. Catatan lengkap: `kode/apps/web/scripts/ukur-performa.md`.
- **Keputusan teknis AI:** [`03-pengetahuan/keputusan/2026-12-11-keputusan-eksekusi-fase-6.md`](../../03-pengetahuan/keputusan/2026-12-11-keputusan-eksekusi-fase-6.md).

### Backlog setelah F6
- ⏳ Ukur TBT/kelancaran di HP Android kelas menengah sungguhan (setelah staging ada); bila berat, tambah sinyal tingkat ringan (`effectiveType`) dan batas ukuran GLB untuk tingkat standar.
- ⏳ Aturan cache Cloudflare untuk `/api/model-3d/file/*` (saat F2b).
- ⏳ Tes e2e produk ber-GLB; ukur gambar sampul `/berita` di staging.

## Catatan brainstorming (belum diputuskan)

- Hono di runtime Bun tidak berjalan di Cloudflare Pages/Workers (runtime-nya berbeda). Pilihannya Hono di Workers, atau Bun di host terpisah.
- "CMS" belum ditentukan: Hono adalah framework API, bukan CMS. Perlu panel admin untuk menulis berita & mengelola produk (bangun sendiri atau pakai CMS jadi).
- Pencarian semantik (pgvector) butuh layanan embedding (biaya per artikel/kueri).
- Beberapa pilihan di stack masih "atau" (REST/tRPC, Pages/Vercel, Neon/Supabase) dan perlu satu keputusan.
- Info baru dari user: kontributor luar (banyak pembuat game + penulis). Artinya katalog bisa memuat game milik developer lain, bukan hanya game sendiri.
- Dijawab AI di dokumen desain (user boleh koreksi): konten "penting" yang tetap diperiksa = promo/diskon jasa web + konten bersponsor; berita kurasi langsung tayang dari sumber tepercaya.
