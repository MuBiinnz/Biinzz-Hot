# Delivery Gate W5 — Quality & launch

- **Tanggal:** 2026-12-17
- **Hasil:** ✅ **PASS untuk bagian engineering** (QA-01–QA-04, QA-07). ⏳ **W5 belum tuntas**: QA-05 (isi legal, merek/domain) dan QA-06 (acceptance pemilik, rilis production) hanya bisa dikerjakan pemilik. T7 tetap 🔄 sampai keduanya selesai.
- **Exit W5 (backlog):** release checklist lulus; backup/restore teruji; launch.

## Ringkasan task

| Task | Acceptance criteria | Bukti | Status | PR |
|---|---|---|---|---|
| QA-01 | Deploy staging dengan satu perintah; health check hijau | Image standalone + compose staging/production + Caddy; smoke lokal stack penuh lulus. CI "Image web" di main kini hijau termasuk **push ke GHCR** (run 6fa0f6a: build, smoke PostgreSQL + `/api/sehat`, push) | ✅ (staging nyata butuh VPS) | #52 |
| QA-02 | Restore ke DB kosong berhasil; langkah tertulis | Drill dua kali: backup → `down -v` → restore ke DB kosong (17 dtk) → jumlah baris sama, login berhasil, gambar sama (sha256). RUNBOOK §7 | ✅ (unggah R2 nyata butuh kunci) | #53 |
| QA-03 | Tidak ada temuan critical/high | Checklist TDD §9 + §6 dengan test per ancaman; `npm audit` 0 critical/high; CSP enforce, CSRF origin, batas login per IP, audit login gagal | ✅ | #54 |
| QA-04 | Target tercapai atau dicatat dengan alasan | A11y 0 masalah (9 halaman × 2 tema), fokus terlihat; LCP 0,8–1,1 dtk, CLS 0; Lighthouse a11y 100 semua halaman, perf 93–99; beranda 59 di run lokal **dicatat dengan alasan** (CPU uji di bawah patokan), diukur ulang di staging | ✅ | #55, #56 |
| QA-05 | Halaman legal final; tanpa konten dummy | Butuh teks legal dan keputusan merek/domain dari pemilik | ⏳ Pemilik | |
| QA-06 | Owner menandatangani; smoke produksi lulus | Butuh VPS, domain, staging nyata, dan tanda tangan pemilik | ⏳ Pemilik | |
| QA-07 (P1) | Error produksi terlihat ≤ 5 menit | Alert webhook dari logger + `onRequestError`; uji nyata: 3× health 503 → 1 alert dalam detik, 500 → alert tanpa query. Uptime luar di RUNBOOK §8 | ✅ di kode (aktif setelah webhook diisi) | #57 |

## Release checklist (dokumen induk §6)

| Area | Status | Bukti / yang tersisa |
|---|---|---|
| Produk | ⏳ | Semua P0 W1–W4 selesai (gate W2–W4 PASS). Tanda tangan acceptance oleh pemilik (QA-06). |
| Kode | ✅ | Lint, typecheck, prettier; vitest **554**; E2E production **110**; build production. CI hijau di setiap PR W5 (#52–#57). |
| Database | ✅ | Migrasi dicek sinkron dengan skema (cek menyeluruh W4); backup harian + restore drill lulus (QA-02); backup otomatis sebelum migrasi production. |
| Keamanan | ✅ | QA-03: peran/kepemilikan, upload, rate limit, rahasia (pindai repo bersih), header (CSP enforce + HSTS dll.). Pelanggaran CSP eval tersisa di `/kontak` ditutup di #56. |
| Konten | ⏳ | Data uji dev tidak ikut ke production (DB production kosong saat deploy). Kategori, gambar, sumber artikel pertama diisi pemilik (QA-05). |
| SEO | ✅ / ⏳ | Sitemap, robots, canonical, metadata, OG diuji E2E sejak W2. `/cari` sengaja noindex. Halaman `/tentang` dan legal 404 sampai diterbitkan (QA-05). |
| Legal & privasi | ⏳ | Kebijakan privasi, syarat, kebijakan editorial/iklan: teks dari pemilik (QA-05). Halaman dan tautannya sudah siap di admin. |
| Operasional | ✅ / ⏳ | Monitoring dan alert (QA-07), rollback (RUNBOOK §4), health check. Pemilik mengisi `ALERT_WEBHOOK_URL` dan memasang pemantau uptime. |
| Pascarilis | ⏳ | Smoke produksi (QA-06) setelah deploy. |

## Temuan & bug yang ditutup selama W5

1. **Image tidak bisa dibangun** (QA-01): `.npmrc` tidak tersalin dan `COPY public/` gagal. Keduanya diperbaiki dan dikunci oleh smoke di CI.
2. **CSP belum enforce, CSRF menerima origin mana pun** (QA-03): Payload menerima semua origin bila daftar `csrf` kosong. Kini origin = `NEXT_PUBLIC_SITE_URL` dan CSP enforce.
3. **Login tanpa batas per IP, login gagal tanpa jejak** (QA-03): dibatasi 10 kali per 15 menit per IP; audit `users.login_gagal` tanpa email/IP mentah.
4. **`/favicon.ico` 404 di setiap halaman** (QA-04): ditambah ikon sementara.
5. **Pelanggaran CSP eval di `/kontak`** (QA-04): zod ikut ke bundle klien lewat konstanta lead. Test CSP sebelumnya hanya membaca konsol, kini juga event `securitypolicyviolation`.
6. **`NEXT_PUBLIC_*` terbaca nilai build di server** (QA-07): ditemukan saat uji alert. Pola aman dicatat di `kode/README.md`.
7. **Salah ketik nama DB tidak membuat app gagal** (QA-07): adapter Payload membuat DB baru otomatis. Gejalanya dicatat di RUNBOOK §3.

## Keputusan teknis W5 yang perlu diketahui

- Satu VPS, staging dan production sebagai compose project terpisah di belakang satu Caddy (TDD §11.1).
- Media masih di volume disk; pindah ke R2 menunggu kunci pemilik (butuh `@payloadcms/storage-s3`).
- Dependensi baru W5: image Docker `rclone/rclone:1.76.0` untuk backup (bukan paket npm). Lighthouse hanya dijalankan sekali lewat `npx` dengan izin pemilik dan tidak masuk proyek.
- Sentry tidak dipakai. Alert lewat webhook chat sudah cukup untuk kriteria QA-07 tanpa akun dan bundle tambahan.
- Pembatas laju (login, form, event iklan) disimpan di memori proses: cukup untuk satu instance.

## Yang harus dilakukan pemilik (urut untuk rilis)

1. **VPS + domain + DNS**, lalu siapkan `.env.staging` / `.env.production` dari `deploy/env.app.example`. `NEXT_PUBLIC_SITE_URL` harus sama persis dengan alamat di browser, karena nilai itu juga origin CSRF.
2. **Kunci:** Turnstile (wajib), bucket + token R2 untuk backup, penyedia email, `ALERT_WEBHOOK_URL`.
3. `./deploy.sh staging <tag>` → cek RUNBOOK §3. Pasang cron backup (§7) dan pemantau uptime (§8.2).
4. **QA-05:**
   - tulis dan terbitkan halaman tentang, privasi, syarat, kebijakan editorial, dan kebijakan iklan;
   - konfirmasi nama merek/domain;
   - siapkan logo resmi untuk mengganti ikon dan wordmark sementara;
   - centang layanan "Tampil di situs".
5. Ukur ulang Lighthouse beranda di staging (minimal 3 run, median).
6. **QA-06:**
   - acceptance di staging (kriteria dokumen induk §1.12), lalu tanda tangan;
   - `./deploy.sh production <tag>`, lalu smoke pascarilis;
   - nyalakan kill switch iklan saat kampanye pertama siap.
7. Bersih-bersih:
   - hapus paket GHCR lama `biinzz-web`;
   - putuskan nasib folder `Biinzz-Hot/` dan `cloudflared.deb` di root workspace (tidak di-commit).
