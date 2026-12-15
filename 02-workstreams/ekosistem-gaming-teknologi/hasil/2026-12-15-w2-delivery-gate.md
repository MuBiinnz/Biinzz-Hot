# Delivery Gate W2 — Public MVP

- **Tanggal:** 2026-12-15
- **Hasil:** ✅ **PASS**, dengan catatan untuk pemilik sebelum rilis (lihat bagian akhir).
- **Exit W2 (backlog):** pengunjung bisa menemukan layanan, membaca berita, dan mengirim lead. SEO teknis lulus.

## Ringkasan task

| Task | Acceptance criteria | Bukti | PR |
|---|---|---|---|
| PUB-01 | Admin membuat artikel; slug unik otomatis; readingTime terhitung | Unit slug/readingTime; integrasi akses editorial | #27 |
| PUB-02 | Hanya artikel publik; paginasi 12; empty state | Integrasi query visibilitas; E2E daftar & 404 halaman di luar rentang | #28 |
| PUB-03 | Draft/slug salah → 404; label sponsor tampil | E2E draft 404 + label; tautan `javascript:` di isi artikel disaring | #29 |
| PUB-04 | Hanya `published` tampil; halaman legal ada | E2E halaman publik; legal belum terbit → 404 dan tidak di footer | #30 |
| PUB-05 | Tampil baik di mobile; empty state rapi | E2E beranda; cek visual desktop & mobile | #31 |
| PUB-06 | Galat per field; spam ditolak; lead tersimpan; email/log | 8 integrasi lead (honeypot, rate limit 5/jam, layanan tak terbit, akses API); E2E kirim form | #32 |
| PUB-07 | Metadata unik; sitemap hanya URL publik; header terpasang | Unit seo; 4 integrasi sitemap; E2E meta, JSON-LD, robots, header | #33 |
| PUB-08 | Hasil relevan, paginasi, kueri kosong aman | 4 integrasi pencarian; E2E form cari & state kosong | #34 |
| PUB-09 | Perubahan konten tampil ≤ beberapa detik; `next/image` dengan `sizes` | Unit hook revalidasi + registrasi; E2E ubah layanan via CMS → langsung tampil; uji manual cache aktif | #35 |

## Bukti verifikasi (run terakhir, PUB-09)

- `npm test`: **220 test unit + integrasi lulus**.
- `npm run build`: lulus, tanpa koneksi DB saat build.
- `CI=1 npm run test:e2e` di DB uji sekali pakai: **76 E2E lulus** (desktop + mobile).
- CI GitHub Actions di `main` hijau untuk #27–#34. #35 dicek di PR-nya sendiri.
- Cek visual (Playwright, screenshot dibaca manual): beranda, berita, artikel, layanan, portofolio, kontak (termasuk state galat), pasang iklan, cari (hasil & kosong). Ukuran 360 px, 390 px, 900 px, 1280 px; tema terang dan gelap. Tanpa overflow horizontal.
- Konsol browser: tanpa galat dan tanpa pelanggaran CSP (report-only) di beranda, artikel, kontak, login admin.
- Aksesibilitas: label terlihat di semua input, galat terhubung lewat `aria-describedby` + `aria-invalid`, fokus pindah ke pesan hasil form, target sentuh ≥ 44 px (E2E), skip link (E2E), satu H1 per halaman.

## Keputusan teknis W2 yang perlu diketahui

- **Render per request + data cache bertag** (bukan ISR halaman penuh): build tidak butuh DB. Query publik dicache dengan tag `konten` (umur maks. 60 detik), lalu dihapus hook CMS saat konten publik berubah.
- **Pencarian** memakai `like` (ILIKE) judul + ringkasan. Full-text Postgres adalah P1.
- **CSP masih report-only** (TDD §9: bertahap).
- **Notifikasi lead** saat ini hanya log server, karena adapter email belum dipasang.

## Catatan untuk pemilik sebelum rilis (bukan blocker W2)

1. Isi dan terbitkan halaman legal (kebijakan privasi, syarat, kebijakan editorial, kebijakan iklan) di admin.
2. Isi `TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` (Cloudflare) dan `NEXT_PUBLIC_SITE_URL` (domain asli).
3. Pilih penyedia email agar notifikasi lead dan undangan kontributor (W3) bisa dikirim.
4. Periksa 8 layanan awal di admin lalu centang "Tampil di situs".
5. Jalankan `npm run seed:dev` sendiri bila ingin data contoh di DB dev (password hanya muncul di terminal Anda).
