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
| T5 | Pemakaian hari kerja pertama (data nyata) | ✅ Selesai | 2026-12-08 |
| T6 | Review user & finalisasi → PASS | ⏳ Belum | |

**Progress menuju PASS: 83% (5/6)**

## Tahap berikutnya: T6

- User mereview struktur workspace, aturan paten, dan hasil hari kerja pertama:
  catatan harian `01-harian/2026/12/2026-12-08.md` dan `2026-12-11.md`, workstream `website-produk-berita`
  (Fase 1, 2a, dan 6 selesai), dan daftar keputusan AI di `03-pengetahuan/keputusan/`
  (`2026-12-08-keputusan-eksekusi-fase-1.md`, `-fase-2a.md`, `2026-12-11-keputusan-eksekusi-fase-6.md`).
- Revisi dari user diterapkan, lalu workspace dinyatakan PASS.

## Riwayat perubahan master plan

- 2026-12-07: master plan dibuat (T1–T6), T1–T4 selesai dalam satu sesi.
- 2026-12-07: T5 dimulai, workstream nyata pertama `website-produk-berita`.
- 2026-12-08: T5 selesai: catatan harian pertama dibuat, workstream `website-produk-berita` menuntaskan Fase 1 (kode di-merge lewat alur git paten). T6 menunggu review user.
- 2026-12-08: workstream website menyelesaikan Fase 2a (persiapan deploy, PR #14). T6 tetap menunggu review user.
- 2026-12-11: workstream website menyelesaikan Fase 6 (showcase 3D & desain visual, PR #15). T6 tetap menunggu review user.
