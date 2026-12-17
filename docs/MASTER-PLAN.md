# Master Plan — Workspace BiinzzHot

> **Direset ke nol pada 2026-12-14** atas permintaan user ("mari kita mulai ulang dari awal, hapus semua yang sebelumnya").
> Semua isi kerja lama dihapus. Yang dipertahankan hanya aturan paten (`AGENTS.md`, `docs/aturan/`) beserta
> kerangka yang dirujuknya (folder kosong, `templates/`, `scripts/ws.sh`, `INDEX.md`). Riwayat lama tetap ada di
> history git (commit sebelum PR reset).

## Tujuan

Membangun website *Gaming & Technology Digital Ecosystem* sesuai dokumen induk v1.0 dari user. Website ini mencakup company profile dan jasa teknologi, portal berita gaming/teknologi, platform kontributor, dan iklan manual.
Acuan: `02-workstreams/ekosistem-gaming-teknologi/hasil/2026-12-14-dokumen-induk-v1.md`.

## Kriteria PASS (usulan, menunggu konfirmasi user)

- MVP (fase 0–5 roadmap) live dan memenuhi kriteria penerimaan produk §1.12.
- Release checklist §6 lulus: tanpa bug critical/high, backup dan restore sudah diuji.

## Tahapan

| Tahap | Nama | Status | Selesai |
|-------|------|--------|---------|
| T0 | Reset workspace ke nol (aturan paten dipertahankan) | ✅ Selesai | 2026-12-14 |
| T1 | Dokumen induk (desain website) dicatat di repo | ✅ Selesai | 2026-12-14 |
| T2 | W0: audit + keputusan produk + TDD rinci disetujui | ✅ Selesai | 2026-12-14 |
| T3 | W1: Foundation | ✅ Selesai | 2026-12-15 |
| T4 | W2: Public MVP | ✅ Selesai | 2026-12-15 |
| T5 | W3: Identity & Editorial MVP | ✅ Selesai | 2026-12-15 |
| T6 | W4: Advertising MVP | ✅ Selesai | 2026-12-16 |
| T7 | W5: Quality & launch (PASS) | 🔄 Berjalan | |

Fase Growth (W6) berada di luar PASS awal.

**Progress menuju PASS: 88%** (7/8: T0–T6 selesai)

## Tahap berikutnya

- T7/W5 Quality & launch: bagian engineering selesai (Delivery Gate W5 PASS engineering, 2026-12-17: `02-workstreams/ekosistem-gaming-teknologi/hasil/2026-12-17-w5-delivery-gate.md`). T7 menunggu pemilik: QA-05 (isi legal, merek/domain) dan QA-06 (acceptance, rilis production). Daftar langkah pemilik ada di dokumen gate.

## Riwayat perubahan master plan

- 2026-12-17: QA-05 draf teks 5 halaman legal disiapkan; menunggu data dan tinjauan pemilik.
- 2026-12-17: Delivery Gate W5 ditulis: PASS bagian engineering (QA-01–04, QA-07); T7 tetap berjalan sampai QA-05/QA-06 dikerjakan pemilik.
- 2026-12-17: QA-04 ditutup (dicatat dengan alasan, #55/#56); QA-07 alert error ke webhook + panduan uptime selesai di kode.
- 2026-12-16: QA-04 sebagian: a11y dan LCP/CLS lulus; skor Lighthouse menunggu izin (alat diunduh lewat npx).
- 2026-12-16: QA-04 Lighthouse lokal: a11y 100, SEO/BP lulus di halaman terindeks, performa 93–99 kecuali beranda 59 (ukur ulang di staging); pelanggaran CSP eval di /kontak diperbaiki.
- 2026-12-16: QA-03 security pass PASS (0 critical/high): CSP enforce, CSRF origin, batas login per IP, audit login gagal.
- 2026-12-16: W4 dicek ulang menyeluruh (celah audit TDD §8 ditutup di #51); W5 disetujui user ("jikalau sudah lanjut ke W5"); T7 dimulai.
- 2026-12-16: T6/W4 selesai (ADS-01 s.d. ADS-06, PR #44–#49, Delivery Gate PASS); W5 menunggu persetujuan.
- 2026-12-16: W4 disetujui user ("lanjutkan hingga tuntas"); T6 dimulai.
- 2026-12-15: T5/W3 selesai (EDT-01 s.d. EDT-08, PR #36–#42, Delivery Gate PASS); W4 menunggu persetujuan. Angka progress dikoreksi ke rumus aturan (✅/total tahap): sebelumnya tertulis 38%, seharusnya 63% untuk T0–T4.
- 2026-12-15: W3 disetujui user ("setuju lanjut W3"); T5 dimulai.
- 2026-12-15: T4/W2 selesai (PUB-01 s.d. PUB-09, PR #27–#35, Delivery Gate PASS); W3 menunggu persetujuan.
- 2026-12-15: W2 disetujui user ("setuju lanjut W2"); T4 dimulai.
- 2026-12-15: T3/W1 selesai (FND-05 design system, PR #26); W2 menunggu persetujuan.
- 2026-12-14: T2 disetujui user ("setuju lanjut ke W1"); W1 dimulai.
- 2026-12-14: T2 dokumen W0 (audit, keputusan produk, TDD rinci, backlog) disusun; menunggu persetujuan.
- 2026-12-14: tujuan dan tahapan T1–T7 diisi dari dokumen induk v1.0 (PDF user).
- 2026-12-14: master plan direset. Semua tahap dan isi lama dihapus (PR reset); aturan paten dipertahankan.
