# Dokumen Desain — Website Produk, Game & Portal Berita

- **Tanggal:** 2026-12-07
- **Status:** Siap disetujui user (revisi 14:56: anggaran naik ke Rp700 rb)
- **Workstream:** `02-workstreams/website-produk-berita`
- **Sumber keputusan:** `../README.md` (bagian Keputusan 1–7) dan `../LOG.md`

Penanda di dokumen ini:
- **[User]**: diputuskan user.
- **[AI]**: diputuskan AI/builder; user boleh mengoreksi.

---

## 1. Maksud & alasan

Website ini adalah etalase dua bisnis milik user, ditambah wadah komunitas:

1. **Game**: memamerkan game buatan user **dan game dari developer lain** yang bekerja sama.
   Pengunjung remaja mencoba game, lalu memasangnya dari Play Store atau platform lain. [User]
2. **Jasa pembuatan website**: pebisnis startup/UMKM melihat paket, mengisi brief proyek,
   lalu melanjutkan diskusi via WhatsApp. [User]
3. **Portal berita teknologi & game**: alasan pengunjung kembali, saluran promo diskon jasa web,
   dan tempat penulis luar mempromosikan game yang mereka sukai. [User]

Kontributor luar (penulis & developer game) adalah inti ide, bukan tambahan. Mereka mendapat
panggung (profil, halaman developer) dan **bagian pendapatan dari tayangan** tulisan/halaman mereka. [User]

## 2. Audiens

| Pengunjung | Perangkat utama | Tujuan di website | Tindakan akhir yang diharapkan |
|---|---|---|---|
| Remaja pemain game | HP, sering spek rendah [AI] | Mencoba game, baca berita game | Klik "Main / Download di Play Store" |
| Pebisnis startup/UMKM | HP & desktop | Mencari jasa bikin website | Isi brief proyek → WhatsApp |
| Penulis luar | Desktop/HP | Menulis & mempromosikan game | Daftar, menulis, mendapat bagi hasil |
| Developer game luar | Desktop | Memajang game | Daftar, mengisi halaman game |
| Admin (user) | Desktop | Mengelola semua | Setujui akun, kelola konten, hitung bagi hasil |

## 3. Tujuan, bukan tujuan, anti-tujuan

**Tujuan**
- Pengunjung remaja bisa sampai ke tombol Play Store / demo dalam ≤ 2 klik dari beranda. [AI]
- Pebisnis bisa sampai ke form brief dalam ≤ 2 klik dari beranda. [AI]
- Kontributor bisa mendaftar, menulis, dan tayang tanpa menunggu admin per tulisan. [User]
- Bagi hasil bulanan bisa dihitung otomatis per kontributor. [User]

**Bukan tujuan (v1)**
- Pembayaran/order online jasa web (ditolak, keputusan #6). [User]
- Toko game / penjualan game di website. [AI]
- Pencairan dana otomatis ke rekening kontributor (v1: transfer manual oleh admin, sistem hanya menghitung). [AI]
- Otomasi pembuatan model 3D via Blender (workstream terpisah nanti). [User]
- Aplikasi mobile.

**Anti-tujuan** (gagal walau secara teknis "jalan")
- Halaman lambat di HP spek rendah karena 3D berat (keputusan #2). [User]
- Jalur remaja dan pebisnis tercampur sehingga keduanya bingung (keputusan #1). [User]
- Portal penuh spam karena akun tidak disaring. [User]
- Menyalin artikel utuh dari situs lain (hak cipta). [AI]
- Angka bagi hasil yang tidak bisa dijelaskan ke kontributor. [AI]

## 4. Batasan

- Stack dasar dari user: Next.js (App Router) + TypeScript + Tailwind; Three.js (WebGPU + fallback WebGL) + R3F/Drei; aset Blender glTF/GLB + Draco + KTX2; GSAP ScrollTrigger + Lenis; Hono di Bun; PostgreSQL + pgvector + Drizzle; Cloudflare R2; Redis/Upstash. [User]
- Hono di Bun **tidak bisa** jalan di Cloudflare Pages/Workers, jadi harus di host terpisah. [AI]
- Repo publik `MuBiinnz/Biinzz-Hot`: tidak boleh ada rahasia di kode; semua kunci di environment variable. [User, aturan workspace]
- Bahasa antarmuka: Bahasa Indonesia. [AI]
- **Anggaran operasional maksimal Rp700.000/bulan** untuk hosting & layanan (naik dari Rp600 rb, 14:56). [User] Rancangan biaya di §15.
- Jumlah pengunjung & kontributor awal belum diketahui; rancangan harus murah di skala kecil dan bisa ditingkatkan tanpa bongkar ulang. [AI]

## 5. Pendekatan yang dipertimbangkan

| Pendekatan | Isi | Untung | Rugi |
|---|---|---|---|
| A | Stack persis usulan; panel admin dibangun dari nol | Kendali penuh | Pekerjaan terbesar, dua deploy |
| B | Next.js + Payload CMS satu aplikasi | Paling cepat; akun/peran/admin sudah jadi | Hono & tRPC keluar |
| C | Hono di Cloudflare Workers + Supabase | Satu ekosistem murah | Panel admin tetap dibuat sendiri |
| **A + B (dipilih)** | Payload untuk konten & akun, Hono-Bun untuk layanan berat | Admin cepat jadi, Hono tetap dipakai | Dua layanan yang harus dijaga batasnya |

**Dipilih: gabungan A + B.** Alasan user: "gabungkan A dan B, maksimalkan agar berjalan tanpa hambatan." [User]

## 6. Arsitektur

```text
┌─ VPS (Docker Compose, di belakang Cloudflare) ──────────────────────────────┐
│┌─ web ────────────────────────────────┐     ┌─ svc (Bun) ──────────────────┐│
││ Next.js (App Router) + Payload CMS   │     │ Hono                         ││
││ • semua halaman publik + 3D          │────▶│ • /search (cari semantik)    ││
││ • panel admin & dashboard kontributor│ REST│ • /views  (catat tayangan)   ││
││ • akun, peran, konten, upload        │     │ • job: kurasi berita (cron)  ││
││ • hook: konten berubah → antre embed │     │ • job: embedding konten      ││
│└──────────────┬───────────────────────┘     │ • job: tutup buku bulanan    ││
│               │      Redis (cache, rate     └──────────────┬───────────────┘│
│               │      limit, antrean)                       │                │
└───────────────┼────────────────────────────────────────────┼────────────────┘
                └──────── Neon PostgreSQL + pgvector ────────┘
           Cloudflare: DNS, CDN, Turnstile · R2 (media, GLB, build demo game)
```

- **Next.js + Payload** (kontainer `web` di VPS): semua halaman, panel admin (`/admin`), dashboard kontributor, akun & peran, CRUD konten, upload ke R2 lewat adapter S3. [AI]
- **Hono di Bun** (kontainer `svc` di VPS yang sama): pencarian semantik, pencatat tayangan, dan job terjadwal (kurasi, embedding, tutup buku bulanan). [AI: satu VPS dipilih karena anggaran, lihat §15]
- **Redis** berjalan sebagai kontainer di VPS (bukan Upstash), karena pencatat tayangan memakai banyak perintah Redis dan kuota gratis Upstash bisa cepat habis. [AI]
- **Komunikasi:** Next.js memanggil Hono lewat REST dengan klien bertipe dari Hono RPC. tRPC tidak dipakai, karena Payload sudah punya REST/GraphQL dan Hono RPC sudah memberi keamanan tipe. [AI]
- **Database:** Neon PostgreSQL + pgvector. Supabase tidak dipakai karena login sudah ditangani Payload. [AI]
- **Aturan kepemilikan tabel (wajib):**
  - Payload memiliki tabel konten & akun (skema & migrasi lewat Payload, Drizzle di dalamnya).
  - Hono memiliki tabelnya sendiri dengan prefix `svc_` (embedding, tayangan, laporan bulanan, sumber berita), migrasi lewat Drizzle Kit di proyek Hono.
  - Hono **hanya membaca** tabel Payload. Kalau perlu mengubah konten (mis. menerbitkan berita kurasi), Hono memanggil Local/REST API Payload dengan API key khusus. [AI]
- **Monorepo:** `apps/web` (Next.js + Payload), `apps/svc` (Hono-Bun), `packages/shared` (tipe & skema bersama). Bun sebagai package manager. [AI]

## 7. Peran & akun

| Peran | Cara dapat | Bisa apa |
|---|---|---|
| Admin | Dibuat manual (user) | Semua: setujui/tolak akun, turunkan konten, kelola paket, lihat brief, isi pendapatan bulanan, tandai pembayaran |
| Penulis | Daftar → disetujui admin | Menulis & menerbitkan artikel sendiri, edit profil, lihat statistik & bagi hasil sendiri |
| Developer | Daftar → disetujui admin | Mengelola halaman developer & halaman game miliknya, lihat statistik & bagi hasil sendiri |
| Pengunjung | Tanpa akun | Membaca, mencari, mencoba demo, mengisi brief |

Alur pendaftaran [User]:
1. Calon kontributor mengisi form daftar: pilih peran penulis/developer, nama, email, alasan/portofolio.
2. Akun berstatus `menunggu`; **notifikasi muncul di dashboard admin** (plus email ke admin [AI]).
3. Admin cek, lalu `setujui` atau `tolak`. Akun `menunggu`/`ditolak` tidak bisa menulis.
4. Admin bisa `bekukan` akun kapan saja; konten akun beku otomatis turun. [AI]

## 8. Aturan penerbitan konten

- **Artikel penulis & halaman game developer langsung tayang** saat diterbitkan, tanpa pemeriksaan per tulisan. [User]
- **Pengecualian, wajib disetujui admin sebelum tayang** [AI, menjawab "kecuali yang betul-betul penting"]:
  - Promo/diskon jasa web: **hanya admin** yang bisa membuat; kontributor tidak punya akses ke kategori ini.
  - Konten bersponsor/kerja sama: kontributor wajib mencentang "Konten bersponsor" di form; konten bercentang masuk antrean persetujuan admin. Menyembunyikan sponsor (dilaporkan & terbukti) = akun dibekukan.
- Admin bisa menurunkan (unpublish) konten apa pun kapan saja.
- Tombol **"Laporkan"** di setiap artikel/halaman game; laporan masuk dashboard admin. [AI, pengganti pemeriksaan per tulisan]
- Batas wajar untuk akun baru: maksimal 5 terbitan per hari (rate limit Redis). [AI]

## 9. Halaman

| Halaman | Isi utama | Tombol utama |
|---|---|---|
| Beranda | Showcase 3D produk (game & jasa web), highlight berita, dua jalur jelas: "Untuk Gamer" & "Untuk Bisnis" | Ke katalog game / Lihat paket |
| Tentang Kami | Profil studio & jasa | — |
| Katalog Produk | Kartu bersampul semua produk: game (milik sendiri + developer) dan produk lain (website/aplikasi, template, dll.), filter per jenis | — |
| Detail Game | Model/visual 3D, trailer, screenshot, spesifikasi, developer, demo browser (jika ada) | **Main / Download di Play Store** |
| Halaman Developer | Profil studio developer + daftar gamenya | — |
| Jasa Web: Paket | Paket harga "mulai dari", portofolio/contoh hasil | **Lihat paket → Isi brief** |
| Form Brief Proyek | Jenis website, keinginan desain, anggaran kisaran, kontak | Kirim → lanjut WhatsApp |
| Portal Berita | Katalog artikel berupa kartu bersampul, kategori, pencarian semantik | — |
| Detail Berita | Artikel, penulis, artikel terkait (pgvector), tombol laporkan | CTA kontekstual (game terkait / paket promo) |
| Profil Penulis | Nama, foto, bio, daftar tulisan | — |
| Kontak Kami | Form + WhatsApp + info | — |
| FAQ & Dukungan | FAQ dikelola admin | — |
| Daftar Kontributor | Form daftar penulis/developer | Daftar |
| Dashboard Kontributor | Tulisan/game saya, statistik tayangan, laporan bagi hasil bulanan, data rekening | — |
| Panel Admin (`/admin`) | Payload admin + widget: pendaftar baru, laporan konten, brief masuk, tutup buku bulanan | — |

Detail alur brief → WhatsApp [User + AI]: brief disimpan di database (admin melihatnya di panel), lalu pengunjung diarahkan ke `wa.me/<nomor>?text=` berisi ringkasan brief + nomor brief, supaya percakapan WhatsApp langsung punya konteks.

Demo game [User]: semua game punya trailer + screenshot + tombol toko. Game yang punya build web (WebGL/HTML5) bisa dimainkan di halaman detail lewat `iframe` ber-sandbox dari domain/subdomain terpisah untuk R2, dimuat **hanya setelah pengunjung menekan "Main demo"**. [AI]

Katalog produk umum [User: "bisa yang lain juga"]: satu koleksi **Produk** dengan field `jenis` (game, website/aplikasi, template, lainnya; daftar jenis dikelola admin). Game punya field tambahan (tautan toko, demo web, developer). Setiap produk dan setiap artikel **wajib punya gambar sampul**, karena katalog produk dan katalog berita sama-sama tampil sebagai kartu bersampul. [AI, tafsiran jawaban user]

Siapa mengunggah apa (v1) [AI]:
- Developer mengunggah: logo, deskripsi, trailer (tautan YouTube), screenshot (gambar, batas ukuran), tautan toko.
- **Hanya admin** yang mengunggah build demo web dan model 3D GLB. Developer mengirim file-nya ke admin. Alasannya, build web berisi kode sembarang dan GLB perlu kompresi Draco/KTX2 + versi LOD; unggah mandiri oleh developer menunggu v2.
- Model 3D per game **opsional**; tanpa GLB, halaman detail memakai gambar sampul.

## 10. Konten berita

- **Ditulis manusia:** artikel penulis, rilis game, promo diskon jasa web, artikel unggulan. [User]
- **Kurasi otomatis** [User]: job Hono mengambil RSS dari **daftar sumber tepercaya** yang dikelola admin, LLM membuat judul + ringkasan pendek (≤ 80 kata) berbahasa Indonesia + tautan sumber asli, lalu **langsung tayang** dengan label "Kurasi". Admin bisa menurunkan kapan saja. [AI: langsung tayang mengikuti prinsip user "tidak memeriksa per tulisan"]
- Tidak pernah menyalin isi artikel sumber secara utuh. [AI]
- Tayangan berita kurasi **tidak** masuk bagi hasil kontributor (100% website). [AI]
- **Pencarian semantik:** setiap konten diterbitkan/diubah → hook Payload memasukkan tugas ke antrean → Hono membuat embedding → disimpan di `svc_embeddings` (pgvector). Kueri pencarian di-embed lalu dicocokkan (cosine), digabung dengan pencarian teks biasa untuk nama/judul persis. [AI]

## 11. Bagi hasil tayangan

Keputusan user: kontributor mendapat keuntungan dari tayangan kontennya. **Semua uang masuk ke pihak website dulu**. Setiap akhir bulan dihitung per kontributor, **setelah dipotong bagi hasil untuk website** (pemeliharaan, dll.). [User]

Mekanisme [AI]:
- **Sumber pendapatan:** iklan display (mis. Google AdSense) di halaman artikel, detail game, dan halaman developer. Tidak ada iklan di form, dashboard, dan halaman paket jasa web. Total pendapatan bulanan **diinput admin** dari laporan jaringan iklan, karena pendapatan per halaman tidak bisa diambil akurat secara otomatis.
- **Satu kolam** untuk penulis dan developer. Tayangan konten milik user/admin dan berita kurasi = milik website.
- **Tayangan sah:** 1 tayangan = 1 pengunjung unik per konten per 24 jam; bot (user-agent + pola) dibuang; tayangan pemilik konten sendiri tidak dihitung. Dicatat oleh Hono `/views` (Redis untuk deduplikasi, agregat harian ke Postgres).
- **Rumus tutup buku bulanan:**

  ```text
  kolam_kontributor = pendapatan_bulan
                      × (tayangan_sah_konten_kontributor ÷ tayangan_sah_semua_halaman_beriklan)
                      × (1 − persen_website)
  bagian_X          = kolam_kontributor × (tayangan_sah_X ÷ tayangan_sah_konten_kontributor)
  ```

  `persen_website` adalah pengaturan di panel admin. Kolam diskalakan dengan porsi tayangan kontributor dari seluruh halaman beriklan, supaya kontributor tidak ikut dibayar dari tayangan konten milik website (berita kurasi, game & artikel milik user). Karena itu tayangan dicatat untuk **semua** halaman beriklan, bukan hanya konten kontributor. [AI]
- **Alur bulanan:** tanggal 1, job menyiapkan draf laporan bulan lalu → admin input pendapatan → sistem menghitung → admin kunci laporan → kontributor melihat rinciannya di dashboard → admin transfer manual dan menandai "dibayar".
- **Batas minimum pencairan:** pengaturan admin; saldo di bawah batas dibawa ke bulan berikutnya.
- **Data rekening/e-wallet** kontributor hanya bisa dilihat pemiliknya dan admin, dan dienkripsi di database.
- Laporan yang sudah dikunci tidak bisa diubah; koreksi dibuat sebagai penyesuaian di bulan berikutnya.

## 12. 3D & performa

- Deteksi kemampuan perangkat saat pertama dimuat → tiga tingkat [AI]:
  1. **Penuh:** WebGPURenderer, model detail, efek.
  2. **Standar:** WebGLRenderer, model LOD rendah.
  3. **Ringan:** gambar/video poster tanpa WebGL (HP spek rendah, `prefers-reduced-motion`, atau Save-Data). [User: keputusan #2]
- **Model 3D v1 = seadanya** [User]: showcase beranda memakai model sederhana/placeholder (bentuk prosedural atau model bebas lisensi CC0) yang mudah diganti dari panel admin. Otomasi pembuatan model 3D lewat Blender direncanakan sebagai workstream terpisah setelah user menyiapkan Blender. [User]
- Model GLB dikompres Draco, tekstur KTX2, disajikan dari R2 + CDN; scene 3D dimuat lazy setelah konten utama tampil.
- Target: LCP < 2,5 dtk di HP kelas menengah 4G; JS awal halaman berita tanpa Three.js. [AI]
- GSAP/Lenis hanya di halaman showcase; halaman berita & form memakai scroll bawaan. [AI]

## 13. SEO & berbagi

- Halaman berita, game, developer, dan profil dirender server (SSR/ISR) dengan metadata, Open Graph, sitemap otomatis, dan data terstruktur (`Article`, `VideoGame`). [AI]
- Berita kurasi memakai `rel="nofollow"` ke sumber dan tidak diindeks sebagai artikel utama, untuk menghindari konten tipis. [AI]

## 14. Keamanan

- Autentikasi & sesi lewat Payload; akses per koleksi berdasarkan peran + kepemilikan (penulis hanya bisa mengubah miliknya). [AI]
- Rate limit (Redis): login, daftar, form brief, laporkan, endpoint `/views` & `/search`. CAPTCHA ringan (Cloudflare Turnstile) di daftar & brief. [AI]
- Isi rich text dibersihkan (sanitize) sebelum render; upload dibatasi tipe & ukuran; demo game di-iframe sandbox dari origin terpisah. [AI]
- Hono menerima panggilan dari Next.js dengan kunci layanan; endpoint publik (`/views`, `/search`) dibatasi rate & CORS. [AI]

## 15. Hosting & biaya

Anggaran maksimal Rp700.000/bulan [User]. Vercel Pro + Railway + Upstash + API AI (~Rp550–660 ribu) masih menyisakan cadangan sangat tipis untuk kurs dan pertumbuhan, jadi tetap dipilih **satu VPS + layanan gratis**. [AI]

Tambahan anggaran Rp100 rb dipakai untuk [AI]: VPS naik ke 4 vCPU / 8 GB (lingkungan staging bisa berjalan di VPS yang sama tanpa berebut memori) dan kuota kurasi berita naik ke ±30/hari.

| Komponen | Layanan | Perkiraan/bulan |
|---|---|---|
| `web` (Next.js + Payload), `svc` (Hono-Bun), Redis, Caddy | 1 VPS 4 vCPU / 8 GB RAM, Docker Compose, lokasi Jakarta atau Singapura | Rp250–400 rb |
| PostgreSQL + pgvector | Neon Free (naik ke paket berbayar bila melewati kuota) | Rp0 |
| Media, GLB, build demo | Cloudflare R2 (gratis 10 GB, tanpa biaya egress) | Rp0 |
| DNS, CDN, SSL, Turnstile | Cloudflare Free | Rp0 |
| Email notifikasi | Resend Free (3.000 email/bulan) | Rp0 |
| Embedding + LLM ringkasan | API berbayar, dibatasi ±30 berita kurasi/hari | Rp75–125 rb |
| Domain `.com` | registrar mana pun | ±Rp15 rb |
| **Total** | | **±Rp340–540 rb** (sisa minimal ±Rp160 rb cadangan) |

Angka adalah perkiraan; harga dolar mengikuti kurs.

- Deploy: GitHub Actions membangun image Docker → VPS menarik & menjalankan ulang. Tidak ada preview per PR di v1; uji di lokal + satu lingkungan staging di VPS yang sama (port/subdomain terpisah). [AI]
- Backup: dump Postgres harian ke R2 (selain backup bawaan Neon). [AI]
- Jalur naik kelas tanpa bongkar ulang: VPS lebih besar → pisah `svc` ke VPS kedua → Neon berbayar. [AI]

## 16. Diserahkan ke builder

- Pilihan penyedia embedding & LLM peringkas (syarat: Bahasa Indonesia, biaya rendah, masuk anggaran §15).
- Pilihan penyedia VPS (syarat: lokasi Jakarta/Singapura, 4 vCPU / 8 GB, ≤ Rp400 rb).
- Desain visual detail, palet, tipografi (mengikuti arah "showcase 3D" yang menarik bagi remaja tapi tetap tepercaya bagi pebisnis).
- Struktur koleksi Payload yang tepat, nama tabel, indeks.
- Strategi deteksi bot yang wajar untuk v1.
- Urutan fase implementasi (akan diusulkan di rencana implementasi W4).

## 17. Masih terbuka (perlu user)

Tidak ada. Builder check (2026-12-07) menghasilkan 6 pertanyaan: 4 diputuskan AI (§8, §9, §11), 3 dijawab user 14:52 (anggaran Rp600 rb, dinaikkan ke Rp700 rb pukul 14:56 → §4/§15; "produk lain" → katalog produk umum bersampul §9; model 3D seadanya → §12).
