# Log Workstream: website-produk-berita

Format entri: lihat `docs/aturan/02-dokumentasi.md`.

## 2026-12-07

### Workstream dibuat
- **Dikerjakan:** folder dibuat dari template.

### 14:02 — Brainstorming dimulai
- **Perintah user:** brainstorming website produk (web, game, lainnya) + portal berita, dengan tech stack & daftar halaman.
- **Dikerjakan:** permintaan & temuan awal dicatat di README. Pertanyaan ke user: tujuan website & target pengunjung.
- **Hasil / status:** menunggu jawaban user.

### 14:19 — Jawaban user: audiens & tujuan
- **Perintah user:** pengunjung = remaja pemain game (coba game → cari di Play Store) dan pebisnis startup/UMKM (cari jasa pembuatan web); portal berita untuk info teknologi/game + diskon pembuatan website.
- **Dikerjakan:** jawaban dicatat di README (tabel audiens). Pertanyaan berikutnya: cara "mencoba game" di website.
- **Hasil / status:** W1 brainstorming berjalan.

### 14:23 — Keputusan: tombol utama, 3D ringan, cara mencoba game
- **Perintah user:** setuju dua usulan (tombol utama per produk, 3D versi ringan untuk HP) dan memilih opsi C untuk mencoba game.
- **Dikerjakan:** keputusan + alternatif yang ditolak dicatat di README. Pertanyaan berikutnya: sumber & pengisi berita.
- **Hasil / status:** W1 brainstorming berjalan.

### 14:26 — Keputusan: konten berita opsi C + kontributor luar
- **Perintah user:** pilih opsi C (kurasi otomatis + tulisan sendiri); alasannya akan bekerja sama dengan banyak pembuat game dan penulis untuk saling promosi game.
- **Dikerjakan:** keputusan #4 dicatat; info kontributor luar dicatat. Pertanyaan berikutnya: cara kontributor mengirim konten.
- **Hasil / status:** W1 brainstorming berjalan.

### 14:29 — Keputusan: sistem daftar penulis untuk kontributor luar
- **Perintah user:** akan ada sistem daftar menjadi penulis; kontributor luar menulis di sana.
- **Dikerjakan:** keputusan #5 dicatat beserta usulan AI yang belum dikonfirmasi (persetujuan admin, antrean, profil, peran developer, masuk peluncuran pertama). Pertanyaan berikutnya: alur pebisnis.
- **Hasil / status:** W1 brainstorming berjalan, tinggal bagian terakhir.

### 14:33 — Keputusan: alur pebisnis opsi B; W1 selesai, W2 dimulai
- **Perintah user:** pilih B: lihat paket → form brief proyek (jenis & desain) → hubungi WhatsApp.
- **Dikerjakan:** keputusan #6 dicatat; 5 usulan sistem kontributor dicatat sebagai disetujui (tidak dikoreksi); W1 ditandai selesai; 3 pilihan arsitektur disodorkan.
- **Hasil / status:** W2 berjalan, menunggu pilihan arsitektur.

### 14:39 — Koreksi sistem kontributor + arsitektur hybrid A+B
- **Perintah user:** (1) pendaftaran masuk dashboard, admin cek & setujui; (2) tulisan tidak diperiksa sebelum tayang kecuali yang betul-betul penting; (3) profil kontributor ya, keuntungan dibagi juga ke pihak web; (4) developer punya halaman sendiri; (5) akun sejak peluncuran pertama; arsitektur: gabungkan A dan B.
- **Dikerjakan:** catatan 14:33 yang menganggap "periksa sebelum tayang" disetujui dikoreksi; keputusan #7 arsitektur hybrid dicatat; W2 selesai, W3 dimulai; 3 pertanyaan terbuka dicatat.
- **Hasil / status:** menunggu jawaban soal bagi hasil sebelum menulis dokumen desain.

### 14:43 — Keputusan bagi hasil + draf dokumen desain
- **Perintah user:** kontributor dapat keuntungan dari tayangan; uang masuk ke website dulu; akhir bulan dihitung per penulis setelah dipotong bagian website.
- **Dikerjakan:** keputusan #8 dicatat; draf dokumen desain `hasil/2026-12-07-desain-website.md` ditulis; reviewer (builder check) memeriksa dan mengajukan 6 pertanyaan; 4 diputuskan AI di dokumen (kolam bagi hasil diskalakan porsi tayangan, satu kolam penulis+developer, iklan di artikel/game/developer; GLB & demo web hanya diunggah admin; promo jasa web hanya admin; centang "bersponsor" → antrean persetujuan); 3 pertanyaan untuk user dicatat di §17.
- **Hasil / status:** W3 berjalan, menunggu jawaban user (anggaran & skala, "produk lain", model 3D beranda) lalu persetujuan dokumen.

### 14:52 — Jawaban anggaran, katalog, 3D → dokumen desain lengkap
- **Perintah user:** anggaran Rp600 rb/bulan; katalog juga untuk produk lain, katalog berita memakai sampul; model 3D seadanya dulu, nanti otomasi via Blender.
- **Dikerjakan:** keputusan #9–#11 dicatat; dokumen desain direvisi (§4 batasan anggaran, §6 arsitektur 1 VPS, §9 katalog umum bersampul, §12 3D placeholder, §15 tabel biaya, §17 tidak ada pertanyaan terbuka).
- **Hasil / status:** dokumen desain siap disetujui user.

### 14:56 — Anggaran naik ke Rp700 rb
- **Perintah user:** anggaran tambahan, total Rp700 rb/bulan.
- **Dikerjakan:** desain §4 & §15 diperbarui: tetap 1 VPS (rute Vercel+Railway masih menyisakan cadangan tipis), VPS naik ke 4 vCPU/8 GB, kuota kurasi ±30/hari, total ±Rp340–540 rb; README keputusan #9 diperbarui.
- **Hasil / status:** dokumen desain menunggu persetujuan user.

### 14:59 — Dokumen desain disetujui; rencana Fase 1 ditulis
- **Perintah user:** "setuju, lanjutkan".
- **Dikerjakan:** W3 ditandai selesai; peta fase F1–F6 dan rencana rinci F1 (10 task, TDD, Vitest + Playwright) ditulis di `hasil/2026-12-07-rencana-fase-1-fondasi.md`; self-review terhadap desain (rate limit Redis dipindah ke F3, akses media kontributor diperjelas).
- **Hasil / status:** W4 berjalan, menunggu user mereview rencana & memilih cara eksekusi.

## 2026-12-07 s.d. 2026-12-08

### 15:00 (07) – 09:30 (08) — Eksekusi Fase 1 (fondasi) dengan subagen
- **Perintah user:** "setuju gunakan subagen", "lanjutkan sampai selesai", "lanjutkan sampai selesai dan tuntas".
- **Dikerjakan:**
  - 10 task rencana F1 dikerjakan berurutan. Tiap task: implementer subagen (TDD) → review spek + kualitas → putaran perbaikan bila perlu → review ulang terbatas.
  - Task 1–10: kerangka monorepo & harness tes; Users (peran, status, rekening terenkripsi); Media, slug, Kategori, Jenis Produk; Artikel & aturan terbit; Produk; Paket, Brief, FAQ, Laporan, dashboard admin; layout + Turnstile + alur jasa web → WhatsApp; beranda, katalog, detail produk, developer; portal berita, profil penulis, laporkan; daftar kontributor, halaman statis, sitemap & metadata.
  - Sesi sempat terputus di Task 10. Kode yang belum dikomit dilanjutkan oleh subagen yang sama.
  - Review akhir seluruh branch (model terkuat) menemukan 5 celah penting dan 0 kritis. Semuanya diperbaiki dalam satu gelombang (commit `270fffd`), lalu diperiksa ulang.
  - 26 keputusan teknis AI dicatat di `03-pengetahuan/keputusan/2026-12-08-keputusan-eksekusi-fase-1.md`. Backlog F2 dicatat di README.
- **File berubah:** `kode/**` (20 commit di branch `feat/20261207-website-fase-1`), `README.md`, `LOG.md`.
- **Hasil / status:** F1 selesai. Tes integrasi 146/146, e2e 23/23 (serial), tsc & build bersih. Menunggu review user sebelum F2 (deploy).
- **PR:** #13

## 2026-12-08

### 10:00–13:30 — Fase 2a: persiapan deploy (tanpa VPS & domain)
- **Perintah user:** "lanjutkan tapi untuk vps dan domain aku belum ada" → memilih "Persiapan deploy"; menyetujui rencana F2a; "lanjutkan sampai tuntas".
- **Dikerjakan:**
  - Rencana F2a (4 task) ditulis dan disetujui user, lalu dieksekusi dengan subagen dengan review per task dan review akhir.
  - Task 1: migrasi Payload, image Docker, compose produksi, Caddy, `/api/sehat`.
  - Task 2: validasi env, satu image untuk produksi & staging, tautan aman, batas input berita.
  - Task 3: GitHub Actions (CI, image GHCR, deploy manual). CI sungguhan hijau di PR #14.
  - Task 4: backup & restore, firewall Cloudflare, runbook.
  - Review akhir: 1 temuan kritis (backup bisa diunduh publik) dan 1 penting (staging bisa mematikan produksi). Keduanya diperbaiki dan diperiksa ulang.
  - 15 keputusan teknis AI dicatat di `03-pengetahuan/keputusan/2026-12-08-keputusan-eksekusi-fase-2a.md`.
- **File berubah:** `kode/apps/web/**`, `kode/deploy/**`, `kode/README.md`, `.github/workflows/*`, `README.md`, `LOG.md`, `hasil/2026-12-08-rencana-fase-2a-persiapan-deploy.md`.
- **Hasil / status:** F2a selesai; deploy sungguhan (F2b) menunggu VPS & domain.
- **PR:** #14
