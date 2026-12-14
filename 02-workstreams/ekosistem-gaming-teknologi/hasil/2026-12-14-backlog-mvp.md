# Backlog MVP — BiinzzHot

- **Tanggal:** 2026-12-14
- **Status:** **Accepted**. Disetujui user pada 2026-12-14. Status per task dilacak di README workstream.
- **Acuan:** [TDD rinci](2026-12-14-tdd-rinci.md) (nomor § di bawah merujuk ke TDD), [dokumen induk](2026-12-14-dokumen-induk-v1.md).

**Aturan backlog**
- Satu task = satu PR kecil, kira-kira 1–3 sesi kerja (2–3 jam per sesi).
- **Estimasi relatif:** S ≈ 1 sesi, M ≈ 2 sesi, L ≈ 3 sesi.
- **Prioritas:**
  - P0 = launch blocker;
  - P1 = penting tetapi bisa menyusul sesaat setelah launch;
  - P2 = Growth.
- **Status task:** Backlog / Ready / In Progress / Review / Done.
- Setiap task harus memenuhi Definition of Done dokumen induk: lint, typecheck, dan test lulus; state loading/empty/error ada; izin diuji; dokumentasi diperbarui.

---

## W1 — Foundation (milestone M1)
**Exit:** `npm run build` stabil, DB dan migrasi awal berjalan, CI hijau, layout responsif tampil.

| ID | Task | Prio | Est | Dependency | Acceptance criteria | Test |
|---|---|---|---|---|---|---|
| FND-01 | Scaffold Next.js + Payload + TS + Tailwind di `kode/`, ESLint, Prettier, `tsconfig` strict | P0 | M | TDD disetujui | `npm run dev` membuka `/` dan `/admin`; lint dan typecheck bersih | Smoke build |
| FND-02 | Postgres dev via `docker-compose.dev.yml`, `src/lib/env.ts` (Zod), `.env.example` | P0 | S | FND-01 | App gagal start dengan pesan jelas bila env kurang; `.env.example` tanpa nilai | Unit env |
| FND-03 | Logger terstruktur + redaksi + `requestId`, error boundary, `/api/sehat` | P0 | S | FND-01 | Log JSON; key sensitif ter-redaksi; `/api/sehat` → `{ok, db}` | Unit redaksi |
| FND-04 | Koleksi `users` (role, status, field access §5.3), `media` (validasi §8), global `site-settings`, migrasi awal, seed super-admin dev | P0 | M | FND-02 | Login admin; contributor tidak bisa mengubah role sendiri; upload SVG/>5 MB ditolak | Integrasi akses + upload |
| FND-05 | Design system dasar: token warna/tipografi, Button, Card, Input, Badge, layout publik (header, nav mobile, footer, skip link) | P0 | M | FND-01 | Responsif 360–1440 px; fokus terlihat; kontras AA | E2E smoke render + cek kontras |
| FND-06 | CI GitHub Actions: lint, typecheck, unit/integrasi (service Postgres), build, E2E smoke | P0 | M | FND-04 | PR menjalankan semua job; gagal jika satu gagal | CI itu sendiri |
| FND-07 | Test harness: Vitest (unit + integrasi Local API, DB test terisolasi), Playwright config | P0 | S | FND-02 | `npm test` jalan lokal dan di CI | — |

## W2 — Public MVP (milestone M2)
**Exit:** pengunjung bisa menemukan layanan, membaca berita, dan mengirim lead. SEO teknis lulus.

| ID | Task | Prio | Est | Dependency | Acceptance criteria | Test |
|---|---|---|---|---|---|---|
| PUB-01 | Koleksi `categories`, `tags`, `articles` (field §4.1, tanpa workflow; status default draft), seed 10 kategori + contoh artikel dev | P0 | M | FND-04 | Admin membuat artikel; slug unik otomatis; readingTime terhitung | Unit slug/readingTime |
| PUB-02 | `/berita`, `/kategori/[slug]`, `/tag/[slug]` dengan paginasi 12, state empty | P0 | M | PUB-01 | Hanya artikel publik (§6.1 visibilitas); paginasi benar; empty state | Integrasi query visibilitas |
| PUB-03 | `/berita/[slug]`: render Lexical aman, sumber, label sponsor, artikel terkait, `/penulis/[slug]` | P0 | M | PUB-02 | Draft/slug salah → 404; label "Konten Bersponsor" tampil bila sponsored | E2E draft 404 |
| PUB-04 | Koleksi `services`, `portfolio-items`, `pages`; halaman `/layanan`, `/portofolio`, `/tentang`, legal; seed 8 layanan | P0 | M | FND-05 | Hanya `published` yang tampil; halaman legal ada | E2E halaman publik terbuka |
| PUB-05 | Beranda: hero dari site-settings, berita unggulan/terbaru, layanan, CTA | P0 | S | PUB-02, PUB-04 | Tampil baik di mobile; tanpa data → empty state rapi | E2E beranda |
| PUB-06 | `contact-leads` + form `/kontak` & `/pasang-iklan` (Server Action, Zod, Turnstile, honeypot, rate limit 5/jam), email notifikasi admin | P0 | M | PUB-04 | Input tidak valid → pesan per field; spam ditolak; lead tersimpan; email (atau log) terkirim | Integrasi validasi + rate limit; E2E kirim form |
| PUB-07 | SEO: `generateMetadata`, canonical, OG, JSON-LD, sitemap, robots, security headers | P0 | M | PUB-03 | Metadata unik per halaman; sitemap hanya berisi URL publik; header terpasang | Unit seo helper; E2E cek meta |
| PUB-08 | Pencarian `/cari` (judul + ringkasan), empty state | P1 | S | PUB-02 | Hasil relevan, paginasi, query kosong aman | Integrasi |
| PUB-09 | Optimasi gambar & ISR + revalidasi on-demand saat konten berubah | P0 | S | PUB-03 | Perubahan artikel tampil ≤ beberapa detik setelah simpan; `next/image` dengan `sizes` | Integrasi revalidate hook |

## W3 — Identity & Editorial MVP (milestone M3)
**Exit:** artikel bisa ditulis, direview, dan diterbitkan dengan aman; izin dan ownership teruji.

| ID | Task | Prio | Est | Dependency | Acceptance criteria | Test |
|---|---|---|---|---|---|---|
| EDT-01 | `src/domain/editorial/transisi.ts`: state machine §6.1 (murni) | P0 | M | PUB-01 | Semua transisi sah/tidak sah sesuai tabel; notes wajib untuk revisi/tolak | Unit tabel lengkap |
| EDT-02 | Access artikel §5.2: read dibatasi ownership, update isi per status, `status` read-only, hapus hanya draft | P0 | M | EDT-01 | Contributor A tidak bisa read/update/delete artikel privat B (via ID/URL → 404/403) | Integrasi IDOR |
| EDT-03 | Endpoint `POST /api/articles/:id/transition` + koleksi `editorial-reviews` + `audit-logs` (transaksi) | P0 | M | EDT-02 | Setiap transisi menyimpan aktor, waktu, catatan; tanpa izin → ditolak di server | Integrasi |
| EDT-04 | UI admin: tombol transisi kontekstual per peran/status + modal catatan + jadwal | P0 | M | EDT-03 | Hanya tombol sah yang muncul; error server tampil jelas | E2E |
| EDT-05 | Penjadwalan: visibilitas `scheduled` + job rapikan status | P0 | S | EDT-03 | Artikel terjadwal tampil tepat waktu; job mengubah status | Unit visibilitas tepi waktu |
| EDT-06 | Alur undangan kontributor (admin buat akun → email set-password), pendaftaran publik mati, lock login | P0 | S | FND-04 | Kontributor bisa login setelah set password; brute force terkunci | Integrasi |
| EDT-07 | Dashboard kontributor: artikel saya per status, catatan revisi terakhir, notifikasi in-app | P0 | M | EDT-03 | Hanya data milik sendiri; empty state | E2E contributor submit → editor approve → publik |
| EDT-08 | Riwayat revisi (Payload versions) tampil untuk editor | P1 | S | EDT-03 | Editor bisa membandingkan versi | Manual |
| EDT-09 | Notifikasi email transisi (submit → editor; revisi/approve/terbit → penulis) | P1 | S | EDT-03 | Email/log terkirim sekali per transisi | Integrasi |

## W4 — Advertising MVP (milestone M4)
**Exit:** admin mengelola kampanye manual; iklan tayang sesuai aturan; metrik dasar akurat.

| ID | Task | Prio | Est | Dependency | Acceptance criteria | Test |
|---|---|---|---|---|---|---|
| ADS-01 | Koleksi `advertisers`, `campaigns` (+ payments manual), `ad-creatives`, `ad-slots`; access admin/`canManageAds`; seed slot | P0 | M | FND-04 | Editor tanpa flag tidak bisa akses; tanggal tidak valid ditolak; tidak ada field kartu | Integrasi akses |
| ADS-02 | Domain kampanye §6.2 + endpoint transisi + audit | P0 | M | ADS-01 | Transisi sesuai tabel; alasan wajib; pembayaran kurang → tidak bisa ke scheduled tanpa override | Unit + integrasi |
| ADS-03 | `isCreativeEligible` §6.3 + komponen `SlotIklan` (pemilihan berbobot, tanpa layout shift, label "Iklan") | P0 | M | ADS-02 | Draft/rejected/paused/completed/luar periode/creative belum disetujui/slot mati → tidak tampil | Unit tepi periode & zona waktu; E2E tampil/tidak tampil |
| ADS-04 | Token HMAC, `POST /api/iklan/event`, `GET /api/iklan/klik/:token`, dedupe, filter bot, rate limit, `ad-events` | P0 | L | ADS-03 | Event duplikat tidak dihitung dua kali; token palsu/kedaluwarsa ditolak; redirect hanya ke URL di DB | Unit dedupe; integrasi |
| ADS-05 | Laporan kampanye: impresi, klik, CTR per creative/slot/hari (WIB) + catatan definisi metrik | P0 | M | ADS-04 | CTR benar, impresi 0 → "—"; hanya admin/`canManageAds` | Unit CTR; integrasi |
| ADS-06 | Kill switch `adsEnabled` + halaman kebijakan iklan | P0 | S | ADS-03 | Matikan → semua slot hilang | E2E |

## W5 — Quality & Launch (milestone M5)
**Exit:** release checklist dokumen induk §6 lulus, backup dan restore sudah diuji, rilis.

| ID | Task | Prio | Est | Dependency | Acceptance criteria | Test |
|---|---|---|---|---|---|---|
| QA-01 | Dockerfile standalone + compose staging/production + Caddy + `RUNBOOK.md` | P0 | M | Hosting disetujui | Deploy staging dengan satu perintah; health check hijau | Smoke staging |
| QA-02 | Backup harian ke R2 + **restore drill** terdokumentasi | P0 | M | QA-01 | Restore ke DB kosong berhasil; langkah tertulis | Drill |
| QA-03 | Security pass: checklist §9 TDD dan dokumen §6; `npm audit`; CSP enforce | P0 | M | W4 | Tidak ada temuan critical/high | Checklist + test keamanan |
| QA-04 | A11y & performa: keyboard, label, kontras, Lighthouse mobile ≥ 90 (perf/a11y/SEO) | P0 | M | W4 | Target tercapai atau dicatat dengan alasan | Lighthouse + manual |
| QA-05 | Konten & legal: privasi, syarat, kebijakan editorial/iklan final; bersihkan data uji; nama merek dan domain dicek (K1) | P0 | S | — | Halaman legal final; tanpa konten dummy | Manual |
| QA-06 | Staging acceptance oleh owner → rilis production → smoke pascarilis | P0 | S | QA-01–05 | Owner menandatangani; smoke produksi lulus | E2E di produksi (read-only) |
| QA-07 | Error monitoring (Sentry opsional) + alert sederhana uptime | P1 | S | QA-01 | Error produksi terlihat dalam ≤ 5 menit | Manual |

## Ditunda (P2 / Growth)
- Akun pembaca, komentar, bookmark/like (K2, K6)
- Portal pengiklan (K4), payment gateway (K5)
- Newsletter, RSS (P1 bila sempat)
- Pencarian full-text Postgres, analitik konten lanjut, personalisasi, multi-bahasa
- Redirect otomatis saat slug artikel terbit berubah
- Kebijakan kontributor tertulis (task non-kode; **wajib sebelum kontributor eksternal pertama**, K3)

## Ringkasan beban
| Fase | Jumlah task (P0) | Est. sesi (≈2–3 jam) |
|---|---|---|
| W1 | 7 (7) | ~11 |
| W2 | 9 (8) | ~15 |
| W3 | 9 (7) | ~14 |
| W4 | 6 (6) | ~12 |
| W5 | 7 (6) | ~11 |
| **Total** | **38 (34)** | **~63 sesi ≈ 13–16 minggu** (termasuk buffer) dengan 5 sesi/minggu |

Ini perkiraan kasar. Angka akan dikoreksi setelah W1 selesai berdasarkan kecepatan nyata.
