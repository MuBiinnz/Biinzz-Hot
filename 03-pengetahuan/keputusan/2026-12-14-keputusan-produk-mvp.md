# Keputusan: keputusan-produk-mvp

- **Tanggal:** 2026-12-14
- **Status:** Diterima. User meminta memakai saran dokumen induk: "lanjut ke W0, pakai saran dokumen untuk keputusannya".

## Konteks
Lampiran A dokumen induk v1.0 memuat enam keputusan produk yang masih terbuka. Keenamnya harus ditetapkan sebelum desain teknis dibuat. Acuan: `02-workstreams/ekosistem-gaming-teknologi/hasil/2026-12-14-dokumen-induk-v1.md`.

## Keputusan
| # | Topik | Keputusan untuk MVP | Ditinjau ulang |
|---|---|---|---|
| K1 | Nama merek | Pakai **nama kerja "BiinzzHot"** (nama repo). Nama tidak di-hardcode: nama situs, logo, dan tagline disimpan di `SiteSetting` agar mudah diganti. Domain dan merek dicek sebelum identitas publik dirilis. | Sebelum rilis publik (W5) |
| K2 | Akun pembaca | **Ditunda.** MVP tanpa akun pembaca, bookmark, dan like. Peran *Registered Reader* tetap ada di desain, tetapi tidak diaktifkan. | Saat fase Reader Engagement (Growth) |
| K3 | Kontributor dibayar | **Tidak ada pembayaran di MVP.** Sebelum menerima kontributor eksternal, harus ada kebijakan kontributor tertulis dan perjanjian kontribusi (hak cipta, orisinalitas, atribusi). Kontributor awal diundang admin; tidak ada pendaftaran publik terbuka. | Sebelum menerima kontributor eksternal pertama |
| K4 | Portal pengiklan | **Tidak ada portal di MVP.** Iklan dikelola penuh oleh admin lewat Advertising Manager internal. Peran *Advertiser* tidak punya login di MVP. | Setelah proses kampanye manual berulang |
| K5 | Pembayaran | **Dicatat manual** di kampanye: nominal, tanggal, metode, referensi transfer, status. **Tidak ada data kartu** dan tidak ada payment gateway. | Sebelum integrasi gateway |
| K6 | Komentar | **Ditunda.** Tidak ada komentar di MVP. Fitur ini baru diaktifkan setelah moderasi dan anti-spam siap. | Saat fase Reader Engagement |

## Alasan & alternatif
- **Kenapa ini dipilih:**
  - mengikuti saran dokumen induk (Lampiran A);
  - mengecilkan scope MVP: tanpa akun publik, data pribadi yang dikumpulkan lebih sedikit, dan permukaan serangan (spam, XSS lewat komentar) lebih kecil;
  - sesuai kapasitas pemilik yang bekerja sendiri 2–3 jam/hari.
- **Alternatif yang ditolak untuk MVP:** akun pembaca dan komentar sejak awal, portal pengiklan self-service, payment gateway, honor kontributor otomatis.

## Dampak
- **Peran aktif di MVP:** Super Admin, Administrator, Editor, Contributor (diundang), Visitor. Reader dan Advertiser hanya ada di desain.
- **Dikeluarkan dari backlog MVP:** entitas Comment, Bookmark, dan ArticleLike, serta login Advertiser. Semuanya masuk backlog Growth.
- **Halaman legal MVP:** privasi, syarat, kebijakan editorial, kebijakan iklan. **Kebijakan kontributor** ditambahkan sebagai tugas non-kode sebelum kontributor eksternal diterima.
