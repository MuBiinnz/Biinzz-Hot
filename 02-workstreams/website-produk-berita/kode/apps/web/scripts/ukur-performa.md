# Catatan ukur performa (Lighthouse)

Bukan skrip: prosedur dan hasil pengukuran manual. Ulangi bila halaman depan berubah banyak.

## Prosedur

1. Siapkan DB kosong khusus ukur (jangan DB dev yang dibuat lewat push, nanti migrasi produksi menawarkan "data loss"):
   `docker exec kode-db-1 psql -U postgres -c "CREATE DATABASE biinzz_perf"`.
2. Arahkan `DATABASE_URI` ke DB itu, isi env produksi (kunci uji Turnstile dari Cloudflare, `SITE_URL` dan `DEMO_ORIGIN` berskema https), lalu `bun run build && bun run start`. Migrasi berjalan saat boot.
3. Isi seed e2e: skrip kecil memanggil `seedE2E(await getTestPayload())` dengan `DATABASE_URI_TEST` ke DB yang sama, dijalankan dengan `tsx` (Bun gagal memuat Lexical di luar Next).
4. Chromium dari Playwright: `CHROME_PATH=~/.cache/ms-playwright/chromium-<versi>/chrome-linux*/chrome`.
5. Ukur, tiga kali per halaman:
   `npx lighthouse http://localhost:3000/<jalur> --form-factor=mobile --only-categories=performance --output=json --output-path=<file> --chrome-flags="--headless=new --no-sandbox"`
6. Hasil JSON jangan di-commit.

## Hasil: 2026-12-11 (setelah animasi scroll beranda)

Lingkungan: Linux, Chromium Playwright headless (tanpa GPU, WebGL lewat SwiftShader), throttling bawaan Lighthouse mobile (4x CPU, 4G lambat), `next start` lokal, seed e2e (3 berita, beberapa produk).

| Halaman | Putaran | LCP (ms) | TBT (ms) | CLS | Skor |
|---------|---------|----------|----------|-----|------|
| `/` | 1 | 930 | 5274 | 0 | 0,70 |
| `/` | 2 | 778 | 1565 | 0 | 0,74 |
| `/` | 3 | 771 | 1504 | 0 | 0,74 |
| `/berita` | 1 | 812 | 291 | 0 | 0,94 |
| `/berita` | 2 | 776 | 93 | 0 | 0,99 |
| `/berita` | 3 | 969 | 410 | 0 | 0,90 |

JS ditransfer (seluruh pemuatan, termasuk yang menyusul setelah idle): `/` 496 KB, `/berita` 147 KB. Selisih sekitar 349 KB di beranda adalah kode showcase 3D, GSAP, dan Lenis yang sengaja dimuat belakangan lewat `import()`; `/berita` tidak memuatnya (dibuktikan tes e2e).

Target LCP < 2,5 dtk dan CLS < 0,1: **lulus** di kedua halaman, tanpa perbaikan tambahan.

## Temuan

- TBT beranda tinggi (1,5 dtk, sekali 5,3 dtk) dan bukan target tugas ini. Penyebab dugaan: adegan 3D dirender perangkat lunak (SwiftShader) di bawah throttling CPU 4x setelah idle. Di perangkat dengan GPU angka ini lebih kecil, dan perangkat lemah/Save-Data/reduced-motion tidak memuat 3D sama sekali. Perlu diukur ulang di perangkat nyata.
- Gambar sampul seed di Lighthouse menghasilkan 400 dari `/_next/image` karena `SITE_URL` uji (`situs.example.test`) tidak bisa dijangkau; artefak lingkungan ukur, bukan galat situs.
- 404 pada `/favicon.ico` di konsol: situs belum punya ikon. Diperbaiki dengan `src/app/icon.svg`.
