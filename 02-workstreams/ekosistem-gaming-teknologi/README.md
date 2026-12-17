# Workstream: ekosistem-gaming-teknologi

- **Dibuat:** 2026-12-14
- **Status:** 🔄 Berjalan (W5)
- **Tujuan:** Membangun website *Gaming & Technology Digital Ecosystem*. Website ini menggabungkan profil perusahaan dan jasa teknologi, portal berita gaming/teknologi, platform kontributor, dan sistem iklan manual, semuanya di satu fondasi akun dan admin.
- **Dokumen acuan:** [hasil/2026-12-14-dokumen-induk-v1.md](hasil/2026-12-14-dokumen-induk-v1.md) (PRD, TDD, master prompt, roadmap, workflow, testing plan; disalin dari PDF user).
- **Hasil W0:**
  - [audit](hasil/2026-12-14-w0-audit.md)
  - [keputusan produk MVP](../../03-pengetahuan/keputusan/2026-12-14-keputusan-produk-mvp.md)
  - [TDD rinci](hasil/2026-12-14-tdd-rinci.md)
  - [backlog MVP](hasil/2026-12-14-backlog-mvp.md)

## Tahapan (mengikuti roadmap dokumen induk)

| Tahap | Nama | Exit criteria (ringkas) | Status |
|-------|------|-------------------------|--------|
| W0 | Discovery & audit + keputusan produk | Audit repo, keputusan Lampiran A, TDD rinci disetujui, backlog prioritas | ✅ Disetujui user 2026-12-14 |
| W1 | Foundation | Build stabil, schema awal, environment, layout responsif | ✅ Selesai |
| W2 | Public MVP | Pengunjung bisa menemukan layanan & membaca berita (SEO dasar) | ✅ Selesai ([Delivery Gate](hasil/2026-12-15-w2-delivery-gate.md)) |
| W3 | Identity & Editorial MVP | Artikel bisa ditulis, direview, diterbitkan dengan RBAC server-side | ✅ Selesai (Delivery Gate PASS) |
| W4 | Advertising MVP | Admin kelola kampanye, iklan tayang sesuai aturan, metrik dasar | ✅ Selesai ([Delivery Gate](hasil/2026-12-16-w4-delivery-gate.md)) |
| W5 | Quality & launch | Release checklist lulus, backup/restore teruji, rilis | 🔄 Berjalan (disetujui user 2026-12-16) |
| W6 | Growth | Menurut data & kebutuhan nyata (di luar PASS awal) | ⏳ Belum |

## Status task W1
| Task | Status | PR |
|---|---|---|
| FND-01 Scaffold | ✅ Done | #20 |
| FND-02 DB dev + env | ✅ Done | #21 |
| FND-03 Logger + sehat | ✅ Done | #22 |
| FND-04 Users/media/settings | ✅ Done | #23 |
| FND-05 Design system | ✅ Done | #26 |
| FND-06 CI | ✅ Done | #25 |
| FND-07 Test harness | ✅ Done | #23 (unit+integrasi), #24 (Playwright) |

## Status task W2
| Task | Status | PR |
|---|---|---|
| PUB-01 Kategori, tag, artikel | ✅ Done | #27 |
| PUB-02 Daftar berita/kategori/tag | ✅ Done | #28 |
| PUB-03 Detail artikel + penulis | ✅ Done | #29 |
| PUB-04 Layanan, portofolio, halaman | ✅ Done | #30 |
| PUB-05 Beranda | ✅ Done | #31 |
| PUB-06 Form kontak & pasang iklan | ✅ Done | #32 |
| PUB-07 SEO teknis | ✅ Done | #33 |
| PUB-08 Pencarian | ✅ Done | #34 |
| PUB-09 Gambar & ISR | ✅ Done | #35 |

## Status task W3
| Task | Status | PR |
|---|---|---|
| EDT-01 State machine artikel | ✅ Done | #36 |
| EDT-02 Akses artikel per peran & kepemilikan | ✅ Done | #37 |
| EDT-03 Endpoint transisi + review + audit | ✅ Done | #37 |
| EDT-04 Tombol transisi di admin | ✅ Done | #38 |
| EDT-05 Penjadwalan | ✅ Done | #39 |
| EDT-06 Undangan kontributor + kunci login | ✅ Done | #40 |
| EDT-07 Dashboard kontributor + notifikasi | ✅ Done | #41 |
| EDT-08 Riwayat revisi | ✅ Done | #42 |

## Status task W4
| Task | Status | PR |
|---|---|---|
| ADS-01 Koleksi iklan + akses | ✅ Done | #44 |
| ADS-02 Domain kampanye + transisi + audit | ✅ Done | #44 |
| ADS-03 Eligibilitas + komponen slot | ✅ Done | #45 |
| ADS-04 Token HMAC, event, klik | ✅ Done | #46 |
| ADS-05 Laporan kampanye | ✅ Done | #47 |
| ADS-06 Kill switch + kebijakan iklan | ✅ Done | #48 |

## Status task W5
| Task | Status | PR |
|---|---|---|
| QA-01 Docker + compose staging/production + Caddy + RUNBOOK | ✅ Done (smoke lokal; staging nyata butuh VPS pemilik) | #52 |
| QA-02 Backup harian ke R2 + restore drill | ✅ Done (drill lokal lulus; R2 butuh kunci pemilik) | #53 |
| QA-03 Security pass | ✅ Done (0 critical/high; CSP enforce, CSRF origin, batas login per IP, audit login gagal) | #54 |
| QA-04 A11y & performa | ✅ Done (a11y 100; LCP/CLS lulus; Lighthouse perf 93–99 kecuali beranda 59 di run lokal, dicatat dengan alasan, ukur ulang di staging) | #55, #56 |
| QA-05 Konten & legal | 🔄 Draf teks 5 halaman legal siap (`hasil/2026-12-17-qa-05-draf-halaman-legal.md`); pemilik isi data, tinjau, terbitkan; merek/domain dan logo menunggu pemilik | |
| QA-06 Staging acceptance → rilis | Butuh pemilik | |
| QA-07 Error monitoring + alert uptime (P1) | ✅ Done di kode (alert webhook dari logger + `onRequestError`); aktif setelah pemilik isi `ALERT_WEBHOOK_URL` dan pasang pemantau uptime | #57 |

Delivery Gate W5 (2026-12-17): ✅ PASS bagian engineering; QA-05 dan QA-06 menunggu pemilik. Lihat `hasil/2026-12-17-w5-delivery-gate.md`.

## Kriteria selesai
- Kriteria penerimaan produk (dokumen induk §1.12) terpenuhi.
- Release checklist (§6) lulus, tanpa bug critical/high, backup dan restore sudah diuji.

## Konteks penting
- Aturan kerja dari dokumen induk: **audit dulu, jangan ada kode sebelum audit dan TDD disetujui**, satu milestone per waktu, tunggu persetujuan user sebelum fase besar berikutnya, setiap dependency baru dijelaskan alasannya.
- Repo saat ini kosong dari kode aplikasi (direset pada 2026-12-14), jadi audit W0 sebagian besar berupa validasi PRD dan keputusan produk.
- Stack preferensi (Next.js, TS, Tailwind, PostgreSQL, Prisma, Auth.js) **bukan kewajiban**.
- Pemilik bekerja sendiri sekitar 2–3 jam/hari, jadi task harus kecil.
