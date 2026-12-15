# Delivery Gate W3 — Identity & Editorial MVP

- **Tanggal:** 2026-12-15
- **Hasil:** ✅ **PASS**, dengan catatan untuk pemilik (lihat bagian akhir).
- **Exit W3 (backlog):** artikel bisa ditulis, direview, dan diterbitkan dengan RBAC di server.

## Ringkasan task

| Task | Acceptance criteria | Bukti | PR |
|---|---|---|---|
| EDT-01 | Semua transisi sah/tidak sah sesuai tabel; catatan wajib untuk revisi/tolak | Test unit tabel transisi lengkap (sah, tidak sah, catatan wajib, peran) | #36 |
| EDT-02 | Contributor A tidak bisa read/update/delete artikel privat B | Integrasi IDOR (404/403); `status` terkunci dari API biasa | #37 |
| EDT-03 | Setiap transisi menyimpan aktor, waktu, catatan; tanpa izin ditolak server | 11 integrasi termasuk dua editor bersamaan (kunci baris; terbukti gagal tanpa kunci) | #37 |
| EDT-04 | Hanya tombol sah muncul; error server tampil jelas | E2E panel status; cek visual desktop + mobile | #38 |
| EDT-05 | Artikel terjadwal tampil tepat waktu; job mengubah status | Unit tepi waktu; integrasi job; uji cron nyata (terjadwal 08:32:30Z → terbit pada tick 08:35:00Z) | #39 |
| EDT-06 | Kontributor bisa login setelah set password; brute force terkunci | Integrasi undangan 72 jam + kunci 5× gagal; E2E undangan → set sandi → login | #40 |
| EDT-07 | Hanya data milik sendiri; empty state; contributor submit → editor approve → publik | Integrasi dasbor/notifikasi; E2E acceptance penuh desktop + mobile | #41 |
| EDT-08 | Editor bisa membandingkan versi | E2E tab Versions + halaman perbandingan; integrasi akses versi + restore | #42 |

EDT-09 (notifikasi email transisi, P1) tidak masuk lingkup W3. Notifikasi in-app sudah berjalan (EDT-07); email menunggu pemilik memilih penyedia email.

## Bukti verifikasi (run terakhir, EDT-08)

- `vitest run`: **310 test unit + integrasi lulus** (39 file).
- typecheck, lint, prettier: bersih. `npm run build`: lulus.
- `CI=1 playwright test` di DB uji sekali pakai: **90 E2E lulus** (desktop + mobile), tanpa flaky.
- CI GitHub Actions hijau untuk #36–#42 (di #38 dan #41 hijau setelah perbaikan, lihat temuan).
- Cek visual (screenshot dibaca manual): panel status, panel undangan, dashboard kontributor dan editor, panel riwayat status; desktop dan mobile, tema terang dan gelap.

## Temuan keamanan & bug yang ditutup selama W3

1. **Versi draf bocor antar contributor** (EDT-08): `readVersions` bawaan Payload mengizinkan semua pengguna login. Sekarang dibatasi per pemilik.
2. **Pulihkan versi gagal total** (EDT-08): field status terkunci membuat restore ditolak. Sekarang restore mengembalikan isi; status hanya lewat transisi.
3. **Akun penerima notifikasi tidak bisa dihapus** (EDT-07): FK `ON DELETE SET NULL` pada kolom wajib. Ditutup dengan hook `beforeDelete`.
4. **Form bersarang di panel admin** (EDT-04): tombol panel ikut menyimpan dokumen. Diganti `div` + `button type="button"`.
5. **Balapan dua editor** (EDT-03): ditutup dengan `SELECT … FOR UPDATE` dalam satu transaksi.

## Keputusan teknis W3 yang perlu diketahui

- Status artikel hanya berubah lewat `POST /api/articles/:id/transition`; update biasa tidak bisa mengubah `status`, `publishAt`, `publishedAt`.
- `editorial-reviews` dan `audit-logs` append-only untuk semua peran.
- Job jadwal (`autoRun`) butuh server Node yang hidup terus (`next start`), bukan serverless.
- Undangan dikirim lewat email hanya bila adapter email sungguhan terpasang. Tanpa itu, admin menyalin tautan dari panel.
- Tidak ada dependensi baru di W3.

## Catatan untuk pemilik (bukan blocker W3)

1. Pilih penyedia email: undangan kontributor, notifikasi lead, dan EDT-09 bergantung padanya.
2. Hal dari W2 yang masih terbuka: halaman legal, kunci Turnstile, `NEXT_PUBLIC_SITE_URL`, centang layanan "Tampil di situs", `seed:dev` dijalankan sendiri.
3. Tindak lanjut W5: audit login gagal berulang (Payload belum punya hook-nya; penguncian akun tetap aktif), pertimbangkan bahasa admin Indonesia.
