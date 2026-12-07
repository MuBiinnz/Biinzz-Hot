# Master Plan — Workspace BiinzzHot

Tujuan: workspace ini siap dipakai sebagai **workspace utama kerja harian**, terdokumentasi
penuh di GitHub, dan bisa dilanjutkan oleh AI mana pun.

## Kriteria PASS

Workspace dinyatakan **PASS** jika semua terpenuhi:

1. Aturan paten (format respon, dokumentasi, git workflow) tertulis dan dibaca AI di awal sesi.
2. Repo lokal terhubung dan sinkron dengan `MuBiinnz/Biinzz-Hot`; alur PR → merge → hapus branch sudah terbukti jalan.
3. Struktur folder kerja harian tersedia dan terdokumentasi.
4. Entri baru (harian, workstream) bisa dibuat dan diindeks otomatis via `scripts/ws.sh`.
5. Sudah dipakai minimal 1 hari kerja nyata (1 catatan harian + 1 workstream asli).
6. Review user: struktur & aturan disetujui, revisi (jika ada) sudah diterapkan.

## Tahapan

| Tahap | Nama | Status | Selesai |
|-------|------|--------|---------|
| T1 | Aturan paten: format respon, dokumentasi `.md`, baca aturan dulu | ✅ Selesai | 2026-12-07 |
| T2 | Hubungkan repo GitHub + aturan mekanisme git (pull → PR → merge → bersih) | ✅ Selesai | 2026-12-07 |
| T3 | Rancang struktur folder workspace kerja harian | ✅ Selesai | 2026-12-07 |
| T4 | Otomasi dinamis: template + `scripts/ws.sh` + `INDEX.md` | ✅ Selesai | 2026-12-07 |
| T5 | Pemakaian hari kerja pertama (data nyata) | 🔄 Berjalan | |
| T6 | Review user & finalisasi → PASS | ⏳ Belum | |

**Progress menuju PASS: 67% (4/6)**

## Tahap berikutnya: T5

- User menjalankan `scripts/ws.sh hari` untuk catatan hari kerja pertama.
- User menyebutkan workstream nyata pertama → `scripts/ws.sh workstream <nama>`.
- Isi catatan dan workstream dengan pekerjaan sebenarnya, lalu commit lewat alur git paten.

## Riwayat perubahan master plan

- 2026-12-07: master plan dibuat (T1–T6), T1–T4 selesai dalam satu sesi.
- 2026-12-07: T5 dimulai, workstream nyata pertama `website-produk-berita`.
