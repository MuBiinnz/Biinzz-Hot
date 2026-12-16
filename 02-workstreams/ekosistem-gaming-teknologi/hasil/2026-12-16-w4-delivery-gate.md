# Delivery Gate W4 — Advertising MVP

- **Tanggal:** 2026-12-16
- **Hasil:** ✅ **PASS**, dengan catatan untuk pemilik (lihat bagian akhir).
- **Exit W4 (backlog):** admin mengelola kampanye manual; iklan tayang sesuai aturan; metrik dasar akurat.

## Ringkasan task

| Task | Acceptance criteria | Bukti | PR |
|---|---|---|---|
| ADS-01 | Editor tanpa flag tidak bisa akses; tanggal tidak valid ditolak; tidak ada field kartu | 11 integrasi koleksi iklan (akses per peran, periode, URL https, hapus aman) | #44 |
| ADS-02 | Transisi sesuai tabel; alasan wajib; pembayaran kurang → tidak bisa ke `scheduled` tanpa override | Unit tabel transisi 10×10; 8 integrasi termasuk dua persetujuan bersamaan (kunci baris); E2E panel kampanye sampai override | #44 |
| ADS-03 | Draft/rejected/paused/completed/luar periode/creative belum disetujui/slot mati → tidak tampil | 23 unit eligibilitas (tepi periode, zona +07:00, bobot); 15 integrasi tayang (12 kondisi tidak tayang); E2E tampil lalu hilang saat dijeda | #45 |
| ADS-04 | Event duplikat tidak dihitung dua kali; token palsu/kedaluwarsa ditolak; redirect hanya ke URL di DB | 10 unit metrik; 11 integrasi (5 permintaan bersamaan → 1 baris, bot, batas laju, token palsu/kedaluwarsa); E2E impresi sekali, klik 302 ke URL DB, token palsu → `/` | #46 |
| ADS-05 | CTR benar, impresi 0 → "—"; hanya admin/`canManageAds` | 15 unit laporan (batas hari WIB, CTR, hari kosong); 7 integrasi (akses per peran, agregasi, rentang); E2E laporan API + panel admin | #47 |
| ADS-06 | Matikan → semua slot hilang | E2E tiga slot di beranda dan artikel hilang setelah kill switch dimatikan; integrasi tautan kebijakan | #48, #49 |

## Bukti verifikasi (run terakhir, ADS-06)

- `vitest run`: **528 test unit + integrasi lulus** (50 file).
- typecheck, lint, prettier: bersih. `npm run build`: lulus.
- `CI=1 playwright test` di DB uji sekali pakai: **98 E2E lulus** (desktop + mobile), tanpa flaky.
- CI GitHub Actions hijau untuk #44–#47 dan #49. #48 merah karena file tipe hasil generate tertinggal; ditutup di #49 (lihat temuan 6).
- Cek visual (screenshot dibaca manual): form dan daftar kampanye, panel status kampanye, slot iklan di beranda dan artikel (dengan dan tanpa iklan samping), panel laporan, label "Tentang iklan", keterangan kill switch; desktop dan mobile, tema terang dan gelap.

## Temuan & bug yang ditutup selama W4

1. **Hapus data iklan gagal di DB** (ADS-01/04): FK `ON DELETE SET NULL` pada kolom wajib (kampanye → pengiklan, creative → kampanye, event → creative). Ditutup dengan hook `beforeDelete` dan pesan 409 yang jelas.
2. **Balapan dua admin menyetujui kampanye** (ADS-02): ditutup dengan `SELECT … FOR UPDATE` dalam satu transaksi (tanpa kunci: tes gagal 2 dari 3 kali; dengan kunci: lulus 4 dari 4).
3. **Tombol yang pasti ditolak server** (ADS-02): "Tayangkan sekarang"/"Selesaikan" muncul sebelum waktunya. Panel kini menyaring transisi menurut waktu.
4. **Tata letak artikel bergeser** saat iklan samping tayang (ADS-03). Diperbaiki; tanpa iklan, tata letak lama tidak berubah.
5. **Privasi event** (ADS-04): IP dan user-agent hanya dipakai untuk hash harian bergaram; tabel `ad_events` tidak menyimpannya. Klik hanya diarahkan ke URL https yang tersimpan di DB (bukan dari token atau query), jadi tidak ada open redirect.
6. **CI merah ter-merge** (#48): `payload-types.ts` tidak ikut di-commit, dan skrip PR lokal salah membaca hasil CI lalu tetap me-merge. Main hijau lagi lewat #49; skrip kini hanya me-merge bila semua check hijau.

## Keputusan teknis W4 yang perlu diketahui

- Pembayaran kampanye dicatat manual (tanpa data kartu). Jadwalkan dengan pembayaran kurang butuh alasan override dan tercatat di audit.
- Kampanye tayang bila `startAt ≤ now < endAt` (dicek saat render, bukan hanya oleh job). Job perapian status berjalan tiap 5 menit dan butuh server Node yang hidup terus.
- Pembatas laju event disimpan di memori proses (60/menit per pengunjung): cukup untuk satu server. Bila nanti lebih dari satu instance, perlu penyimpanan bersama.
- Angka laporan sengaja konservatif: adblock dan beacon gagal tidak tercatat. Catatan ini tampil di panel laporan.
- Kill switch (`adsEnabled`) bawaannya mati. Iklan tidak tampil di situs sampai pemilik menyalakannya.
- Tidak ada dependensi baru di W4.

## Catatan untuk pemilik (bukan blocker W4)

1. **Halaman Kebijakan Iklan:** tulis dan terbitkan di admin (`Halaman` → slug `kebijakan-iklan`). Setelah terbit, label iklan otomatis menautkan ke sana.
2. Nyalakan kill switch iklan di `Pengaturan situs` saat kampanye pertama siap.
3. Hal yang masih terbuka dari W2/W3: penyedia email, kunci Turnstile, `NEXT_PUBLIC_SITE_URL`, halaman legal lain, centang layanan "Tampil di situs", `seed:dev` dijalankan sendiri.
4. Tindak lanjut W5: audit login gagal berulang, bahasa admin Indonesia, penyimpanan bersama untuk pembatas laju bila server lebih dari satu.

## Tambahan: cek menyeluruh setelah gate (2026-12-16)

Atas permintaan user, W4 dicek ulang terhadap backlog dan TDD (§4.1, §5.2, §6.2–6.4, §7.3, §8, §9) serta migrasi DB.

- **Celah:** TDD §8 meminta audit untuk perubahan site settings dan "penghapusan apa pun". Keduanya belum ada, sehingga kill switch iklan dan penghapusan kampanye/pengiklan/creative tidak meninggalkan jejak.
- **Ditutup di #51:** audit `site-settings.diubah` (nilai kill switch sebelum/sesudah) dan `<koleksi>.dihapus` untuk semua koleksi yang bisa dihapus (lead tanpa data pribadi). 5 integrasi baru.
- **Celah kecil:** TDD §11.2 menyebut `AD_TOKEN_SECRET`; kini tersedia sebagai variabel opsional (kosong = `PAYLOAD_SECRET`), juga di #51.
- **Lainnya sesuai:** acceptance criteria ADS-01–06, matriks izin iklan dan laporan, endpoint §7.3, kontrol fraud dan open redirect, migrasi sinkron dengan skema.
- **Status gate:** tetap ✅ PASS setelah #51.
