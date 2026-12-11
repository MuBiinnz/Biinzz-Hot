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

Target LCP < 2,5 dtk dan CLS < 0,1: lulus pada angka di atas, dengan catatan gambar sampul belum terukur (lihat Batasan di bawah).

## Temuan

- TBT beranda tinggi dan bukan target tugas ini. Kontrol mode ringan menurunkannya tajam (lihat pengukuran ulang); sebabnya belum dipisahkan antara 3D, GSAP, dan Lenis.
- Gambar sampul seed menghasilkan 400 dari `/_next/image` pada lingkungan ukur ini (lihat Batasan); artefak lingkungan, bukan galat situs.
- 404 pada `/favicon.ico` di konsol: situs belum punya ikon. Diperbaiki dengan `src/app/icon.svg`.

## Pengukuran ulang (mesin sedang berat)

Dilakukan lagi pada 2026-12-11 dengan DB `biinzz_perf` baru dan seed ulang. Mesin sedang dipakai aplikasi desktop (load average 7-10), jadi **TBT sangat berisik** (`/berita` pun sekali mencapai 10,4 dtk). Pakai LCP dan CLS sebagai angka utama, TBT hanya sebagai petunjuk arah. Tabel putaran pertama di atas diambil dalam kondisi serupa.

| Skenario | Putaran | LCP (ms) | TBT (ms) | CLS |
|----------|---------|----------|----------|-----|
| `/` bawaan | 1 / 2 / 3 | 863 / 783 / 795 | 10407 / 2528 / 4131 | 0 / 0 / 0 |
| `/` kontrol `--force-prefers-reduced-motion` (tingkat ringan: tanpa 3D, GSAP, Lenis) | 1 / 2 / 3 | 794 / 822 / 788 | 405 / 759 / 326 | 0 / 0 / 0 |
| `/berita` bawaan | 1 / 2 / 3 | 817 / 800 / 832 | 10399 / 362 / 601 | 0 / 0 / 0 |

JS ditransfer: `/` bawaan 496 KB, `/` ringan 149 KB, `/berita` 147 KB.

Yang ditunjukkan data: pada mode ringan, TBT beranda turun dari kisaran 2,5-10 dtk menjadi 0,3-0,8 dtk, sebanding dengan `/berita`. Jadi lonjakan TBT berkaitan dengan JS yang dimuat di luar mode ringan (adegan 3D, GSAP, Lenis). Pengukuran ini **tidak memisahkan** ketiganya. Kontrol "hanya 3D dimatikan" tidak dikerjakan: Lighthouse tidak punya cara sederhana memaksa tingkat tanpa-3D tetapi dengan GSAP/Lenis tetap aktif tanpa mengubah kode. Penyebab rinci (misalnya SwiftShader di bawah throttle CPU 4x) tetap dugaan.

### Batasan: gambar sampul belum terukur

`validasiEnv` menolak `SITE_URL` localhost di mode produksi, dan URL media Payload dibentuk dari `SITE_URL` saat server berjalan. Dengan `SITE_URL` uji `https://situs.example.test`, `/_next/image` untuk sampul menghasilkan 400. Akibatnya LCP `/berita` dan `/` di atas **tidak representatif untuk gambar sampul**: LCP yang terukur adalah teks. CLS 0 juga hanya terbukti tanpa gambar (kartu memakai `aspect-video`, risikonya kecil, tetapi belum diukur). Untuk mengukur gambar: jalankan di staging berdomain https asli, atau seed media yang URL-nya dapat dijangkau server.

## Backlog

- Ukur di Android kelas menengah sungguhan (bukan emulasi): TBT beranda dan LCP dengan gambar sampul.
- Pertimbangkan sinyal tingkat ringan tambahan: `effectiveType` 2g/3g.
- Untuk tingkat `standar`: batasi devicePixelRatio ke 1 dan batasi fps.
- Tombol "matikan 3D" yang terlihat oleh pengunjung.
