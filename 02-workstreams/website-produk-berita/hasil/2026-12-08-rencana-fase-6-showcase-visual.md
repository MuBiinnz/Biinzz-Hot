# Rencana Implementasi Fase 6: Showcase 3D & Desain Visual

> **Untuk agen:** WAJIB pakai superpowers:subagent-driven-development untuk mengeksekusi rencana ini task demi task. Langkah ditandai dengan checkbox (`- [ ]`).

**Tujuan:** Beranda punya showcase 3D yang menyesuaikan kemampuan perangkat. Admin bisa mengganti model 3D dari panel. Seluruh situs memakai desain visual final. Semua ini tidak boleh membuat HP spek rendah atau halaman berita jadi lambat.

**Arsitektur:**
- **Halaman dirender server seperti sekarang.** Hero beranda adalah poster statis (gambar atau gradien CSS), sekaligus elemen LCP.
- **Pulau klien `Showcase`** membaca kemampuan perangkat setelah halaman tampil, lalu memilih satu dari tiga tingkat:
  - **penuh:** `WebGPURenderer`.
  - **standar:** `WebGLRenderer`.
  - **ringan:** poster tetap, tanpa memuat Three.js.
- **Pemuatan 3D tertunda.** Kode 3D (Three.js, R3F, Drei) di-`import()` dinamis setelah browser senggang. Kode ini hanya ada di beranda dan di detail produk yang punya model.
- **Model 3D** disimpan di koleksi baru `model-3d`, yang hanya bisa diisi admin. Model dipakai oleh:
  - global `beranda`, untuk showcase;
  - field `produk.model3d`, untuk detail game.
- **Tanpa model, adegan memakai bentuk prosedural** (placeholder, sesuai §12).
- **GSAP ScrollTrigger + Lenis hanya dimuat di beranda.**

**Tech stack:** three 0.187, @react-three/fiber 9.8, @react-three/drei 10.7, gsap 3.15, lenis 1.3, `next/font` (font di-host sendiri saat build), Tailwind 4 `@theme`.

**Spec:** `hasil/2026-12-07-desain-website.md` §3 (anti-tujuan: lambat di HP spek rendah), §9 (beranda, detail game, siapa mengunggah GLB), §12 (3D & performa), §16 (desain visual diserahkan ke builder).

## Batasan global

- Lokasi kode: `02-workstreams/website-produk-berita/kode/`. Semua path di bawah relatif ke `kode/apps/web/` kecuali disebut lain.
- **Repo publik.** Tidak ada rahasia di file mana pun.
- Bahasa antarmuka, pesan error, dan dokumentasi: Bahasa Indonesia.
- Perilaku F1/F2a tidak boleh berubah. Perintah berikut tetap hijau: `bun run test:int`, `bun run test:e2e --workers=1`, `bunx tsc --noEmit`, `bun run build`. Teks dan peran (role) yang dipakai tes e2e lama tidak boleh hilang.
- **Perubahan skema wajib disertai migrasi baru** (`bun run payload migrate:create`), karena produksi memakai `prodMigrations`.
- **Kode 3D dan animasi tidak boleh masuk bundel halaman lain.** Three.js, R3F, Drei, GSAP, dan Lenis hanya boleh dimuat lewat `import()` dinamis dari komponen klien showcase.
- **Aksesibilitas (desain diserahkan ke builder, §16):**
  - kontras teks minimal WCAG AA (4,5:1 untuk teks biasa, 3:1 untuk teks besar);
  - fokus keyboard terlihat;
  - target sentuh minimal 44×44 px;
  - `prefers-reduced-motion` dihormati: tanpa 3D bergerak, tanpa smooth scroll, tanpa animasi scroll.
- **Tidak ada CDN pihak ketiga saat runtime.** Font di-host sendiri lewat `next/font`. Decoder Draco dan KTX2 disajikan dari `/public` situs sendiri.

## Arah visual [AI, keputusan builder §16]

- **Tema gelap untuk seluruh situs**, sebab showcase 3D lebih hidup di atas latar gelap.
  - Latar `#0B0E1A`, permukaan kartu `#141A2E`, garis `#26304D`.
  - Teks utama `#EEF1FA`, teks sekunder `#A7B0C8`.
- **Dua aksen** untuk dua jalur (§9, anti-tujuan "jalur tercampur"):
  - jalur Gamer: `#7CF29A` (hijau neon), dengan teks gelap di atasnya;
  - jalur Bisnis: `#7AA7FF` (biru tenang).
  - Builder boleh menggeser nilai warna asal kontras tetap lulus.
- **Tipografi:** judul memakai Space Grotesk, isi memakai Inter, keduanya dari `next/font/google` dengan subset `latin`.
- **Bentuk:** sudut membulat `rounded-xl`, kartu dengan bayangan halus, hover yang menaikkan kartu sedikit (hanya bila tidak ada reduced-motion).

## Fokus review

1. **HP spek rendah / Save-Data / reduced-motion.** Yang diharapkan: tingkat `ringan`, dan tidak ada satu pun permintaan jaringan ke chunk Three.js. Tes ada di Task 3.
2. **Browser tanpa WebGPU, atau WebGPU gagal inisialisasi.** Yang diharapkan: turun ke WebGL. Kalau WebGL juga gagal (konteks hilang, error render), poster tetap tampil, tanpa layar kosong dan tanpa error yang tidak tertangkap. Tes ada di Task 3.
3. **Admin mengunggah file bukan GLB, atau GLB lebih dari 15 MB.** Yang diharapkan: ditolak dengan pesan Bahasa Indonesia. Developer tidak bisa mengisi `model3d` sama sekali. Tes ada di Task 2.
4. **Halaman berita tetap ringan.** Yang diharapkan: tidak ada skrip yang memuat Three.js, GSAP, atau Lenis di `/berita` dan `/berita/[slug]`. Tes ada di Task 3 dan Task 4.
5. **JavaScript mati, atau gagal dimuat.** Yang diharapkan: semua isi beranda tetap terlihat. Animasi scroll tidak boleh menyembunyikan konten lewat CSS awal (`opacity: 0` di HTML server). Tes ada di Task 4.

---

### Task 1: Fondasi desain visual

**Files:**
- Modify: `src/app/(situs)/globals.css` (token `@theme`: warna, font, radius), `src/app/(situs)/layout.tsx` (font, header, footer), `src/app/(situs)/page.tsx` (tata letak beranda + poster hero), `src/components/KartuSampul.tsx`, halaman situs lain seperlunya agar cocok dengan tema gelap (ganti `text-slate-600`/`bg-white` dan sejenisnya dengan token)
- Create: `src/components/situs/Tombol.tsx` (gaya tombol/tautan utama: varian `gamer`, `bisnis`, `netral`), `src/components/situs/NavSitus.tsx`
- Test: `tests/e2e/tampilan.e2e.spec.ts`

**Interfaces:**
- Produces: kelas token Tailwind (`bg-latar`, `bg-permukaan`, `text-teks`, `text-teks-2`, `border-garis`, `text-gamer`, `bg-gamer`, `text-bisnis`, `bg-bisnis`), `font-judul` / `font-isi`, komponen `Tombol`. Task 3 menaruh `Showcase` di slot hero beranda: `<div id="hero">` berisi `<PosterHero />` dari server.

- [ ] **Step 1: Tulis tes e2e yang gagal.** Isi `tampilan.e2e.spec.ts`:
  - Viewport 390×844: menu navigasi bisa dibuka. Tombol bernama "Menu" (`<details>`/`<summary>`, tanpa JS) memperlihatkan tautan Produk, Berita, Jasa Web, Tentang, dan Kontak.
  - Viewport desktop: tautan navigasi langsung terlihat.
  - Beranda punya `h1` yang memuat "Biinzz", dan elemen `#hero` terlihat.
  - Semua tautan di header punya tinggi kotak ≥ 44 px (`boundingBox()`).
- [ ] **Step 2: Jalankan tes, pastikan gagal.** Perintah: `bun run test:e2e --workers=1 tests/e2e/tampilan.e2e.spec.ts`.
- [ ] **Step 3: Implementasi.**
  - Token di `globals.css` memakai `@theme`.
  - Font lewat `next/font/google`: Space Grotesk dan Inter, sebagai variabel CSS.
  - Header: logo, nav desktop, dan menu `<details>` untuk mobile.
  - Footer.
  - Beranda: hero berisi `h1` "Biinzz", satu kalimat, dan dua tombol jalur, yaitu "Untuk Gamer" (→ `/produk?jenis=game`) dan "Untuk Bisnis" (→ `/jasa-web`). Kedua tombol ini **hanya di hero**. Heading bagian `Untuk Gamer` / `Untuk Bisnis` / `Berita terbaru` yang dipakai tes lama tetap ada.
  - `PosterHero` server: gradien CSS + bentuk dekoratif `aria-hidden`, tanpa gambar wajib, supaya LCP berupa teks/CSS.
  - Gaya fokus `focus-visible:outline` di semua tautan dan tombol.
- [ ] **Step 4: Cek kontras.** Pasangan yang diperiksa: teks/latar, teks-2/latar, teks-2/permukaan, latar-gelap/gamer, dan latar-gelap/bisnis. Semua harus ≥ 4,5:1. Catat rasionya di laporan.
- [ ] **Step 5: Jalankan semua tes.** Hasil yang diharapkan: tes baru lulus, dan seluruh e2e lama + int + tsc tetap hijau.
- [ ] **Step 6: Commit** `feat(web): desain visual gelap, tipografi, navigasi responsif`.

### Task 2: Model 3D yang dikelola admin

**Files:**
- Create:
  - `src/collections/Model3D.ts`: slug `model-3d`, upload. Hanya admin yang boleh create/update/delete; publik boleh read. `mimeTypes: ['model/gltf-binary', 'application/octet-stream']`. Hook memeriksa 4 byte pertama = `glTF` dan ukuran ≤ 15 MB. Pesan error: "File harus berupa model GLB." dan "Ukuran model maksimal 15 MB.". Field `alt` (teks, wajib).
  - `src/globals/Beranda.ts`: global `beranda`. Hanya admin yang boleh update; publik boleh read. Field `modelShowcase` (upload → `model-3d`, opsional) dan `judulHero` (teks, opsional, bawaan "Biinzz").
  - Migrasi baru di `src/migrations/`.
  - `scripts/salin-decoder.mjs`: menyalin decoder `three/examples/jsm/libs/draco/gltf/*` → `public/three/draco/` dan `three/examples/jsm/libs/basis/*` → `public/three/basis/`. Dijalankan oleh `predev` dan `prebuild`. Folder hasilnya di-ignore git.
- Modify:
  - `src/collections/Produk/index.ts`: field `model3d` (upload → `model-3d`, opsional, akses create/update hanya admin, deskripsi admin "Hanya admin. GLB Draco/KTX2.").
  - `src/payload.config.ts`:
    - daftarkan koleksi dan global;
    - naikkan `upload.limits.fileSize` ke 15 MB (Media tetap 5 MB lewat hook-nya);
    - `s3Storage` mencakup `model-3d`.
  - `src/lib/data.ts`: `ambilBeranda()` mengembalikan `{ judulHero, modelShowcase: { url, alt } | null }`.
  - `package.json`: dependensi `three`, `@react-three/fiber`, `@react-three/drei`, `@types/three` (dev).
  - `Dockerfile`, bila perlu agar decoder ikut tersalin di tahap build.
- Test: `tests/int/model-3d.int.spec.ts`

**Interfaces:**
- Produces:
  - `ambilBeranda(): Promise<{ judulHero: string; modelShowcase: { url: string; alt: string } | null }>`;
  - `produk.model3d` (relasi `Model3D | number | null`);
  - path decoder `/three/draco/` dan `/three/basis/`.

- [ ] **Step 1: Tulis tes int yang gagal:**
  - admin mengunggah GLB kecil yang valid (buat di tes: header `glTF` + versi 2 + panjang) → berhasil;
  - developer aktif mencoba create `model-3d` → ditolak;
  - admin mengunggah PNG berganti nama `.glb` → "File harus berupa model GLB.";
  - file berheader `glTF` berukuran 15 MB + 1 byte → "Ukuran model maksimal 15 MB.";
  - developer meng-update produk miliknya dengan `model3d` → field diabaikan atau ditolak (nilai tetap null);
  - pembaca anonim bisa membaca global `beranda`;
  - non-admin update global → ditolak;
  - upload Media 6 MB tetap ditolak "Ukuran gambar maksimal 5 MB." (batas global yang naik tidak membocorkan batas Media).
- [ ] **Step 2: Jalankan tes, pastikan gagal.**
- [ ] **Step 3: Implementasi + `bun run payload migrate:create f6_model_3d`.** Tes `migrasi.int.spec.ts` tetap lulus.
- [ ] **Step 4: Jalankan semua tes int + tsc.** Hasil yang diharapkan: hijau.
- [ ] **Step 5: Commit** `feat(web): koleksi model-3d, global beranda, field model produk`.

### Task 3: Tingkat perangkat + showcase 3D

**Files:**
- Create:
  - `src/lib/tingkatPerangkat.ts`: fungsi murni.
  - `src/components/showcase/Showcase.tsx` (`'use client'`):
    - menerima `{ modelUrl: string | null; poster: ReactNode; label: string }`;
    - merender poster dulu;
    - setelah `requestIdleCallback` (fallback `setTimeout` 1 dtk), mendeteksi tingkat;
    - bila bukan `ringan`, `import('./Adegan3D')`;
    - atribut `data-tingkat` di wadah.
  - `src/components/showcase/Adegan3D.tsx`:
    - R3F `<Canvas>`. Untuk tingkat `penuh`, prop `gl` berupa factory async yang membuat `WebGPURenderer` dari `three/webgpu` dan `await renderer.init()`. Kalau gagal, panggil `onGagal('webgpu')`, lalu `Showcase` mencoba ulang dengan `standar`.
    - Model: `useGLTF(modelUrl)` dengan `DRACOLoader` (`/three/draco/`) dan `KTX2Loader` (`/three/basis/`). Tanpa model: bentuk prosedural (torus-knot + beberapa ikosahedron, warna aksen) yang berputar pelan.
    - `dpr` dibatasi `[1, 1.5]` (standar) / `[1, 2]` (penuh). `frameloop="demand"` saat tab tidak terlihat.
  - `src/components/showcase/BatasGalat.tsx`: error boundary. Bila adegan error atau `webglcontextlost`, tampilkan poster lagi.
- Modify:
  - `src/app/(situs)/page.tsx`: hero memakai `Showcase` dengan `modelUrl` dari `ambilBeranda()`.
  - `src/app/(situs)/produk/[slug]/page.tsx`: bila `produk.model3d` ada, sampul dibungkus `Showcase` (sampul jadi poster). Tanpa model, perilaku tetap seperti sekarang.
- Test: `tests/int/tingkat-perangkat.int.spec.ts`, `tests/e2e/showcase.e2e.spec.ts`

**Interfaces:**
- Consumes: `ambilBeranda()`, `produk.model3d`, path decoder (Task 2); slot `#hero` dan `PosterHero` (Task 1).
- Produces:
  - `type Tingkat = 'penuh' | 'standar' | 'ringan'`;
  - `type Kemampuan = { reducedMotion: boolean; saveData: boolean; memoriGB: number | null; jumlahCpu: number | null; adaWebGPU: boolean; adaWebGL: boolean }`;
  - `tentukanTingkat(k: Kemampuan): Tingkat`;
  - `bacaKemampuan(): Promise<Kemampuan>` (hanya di browser; `adaWebGPU` = `navigator.gpu?.requestAdapter()` tidak null).

Aturan `tentukanTingkat`, dicek berurutan:

| # | Kondisi | Tingkat |
|---|---|---|
| 1 | `reducedMotion`, `saveData`, atau tidak `adaWebGL` | `ringan` |
| 2 | `memoriGB !== null && memoriGB < 4`, atau `jumlahCpu !== null && jumlahCpu < 4` | `ringan` |
| 3 | `adaWebGPU && (memoriGB ?? 4) >= 8` | `penuh` |
| 4 | selain itu | `standar` |

- [ ] **Step 1: Tulis tes int `tentukanTingkat` yang gagal.** Tabel kasusnya:
  - setiap pemicu `ringan` sendiri-sendiri;
  - `memoriGB` 2 → ringan;
  - `memoriGB` null + cpu 8 + WebGL tanpa WebGPU → standar;
  - WebGPU + memori 8 → penuh;
  - WebGPU + memori 4 → standar;
  - WebGPU + memori null → standar;
  - reduced-motion mengalahkan WebGPU.
- [ ] **Step 2: Tulis tes e2e `showcase.e2e.spec.ts` yang gagal:**
  - `emulateMedia({ reducedMotion: 'reduce' })` → `#hero [data-tingkat="ringan"]`, tidak ada `canvas`, dan tidak ada respons JS yang isinya memuat `WebGLRenderer`.
  - `addInitScript` membuat `navigator.connection.saveData = true` → ringan.
  - `addInitScript` membuat `navigator.deviceMemory = 2` → ringan.
  - Bawaan (Chromium headless dengan WebGL SwiftShader) → `data-tingkat` bukan `ringan`, dan `canvas` muncul ≤ 20 dtk. Kalau lingkungan CI tidak punya WebGL, tes dilewati dengan `test.skip` berdasarkan deteksi WebGL di halaman, dengan alasan tertulis.
  - `addInitScript` yang membuat `HTMLCanvasElement.prototype.getContext` melempar error setelah deteksi → poster tetap terlihat, dan tidak ada `pageerror`.
  - `/berita` dan satu `/berita/[slug]`: tidak ada respons JS yang isinya memuat `WebGLRenderer`.
- [ ] **Step 3: Jalankan tes, pastikan gagal.**
- [ ] **Step 4: Implementasi.**
- [ ] **Step 5: Jalankan semua tes.** Hasil yang diharapkan: hijau, termasuk e2e lama `beranda-ke-play-store`.
- [ ] **Step 6: Commit** `feat(web): showcase 3D tiga tingkat perangkat, model dari admin`.

### Task 4: Animasi scroll beranda + verifikasi performa

**Files:**
- Create: `src/components/showcase/GerakBeranda.tsx` (`'use client'`). Komponen ini me-render `null`. Setelah mount dan bila tidak reduced-motion, ia meng-`import()` GSAP + ScrollTrigger + Lenis, lalu:
  - memasang Lenis (smooth scroll) dan menyambungkannya ke `ScrollTrigger.update`;
  - menganimasikan elemen `[data-gerak]` dengan `gsap.from` (opacity 0 → 1, y 24 → 0) saat masuk viewport;
  - saat unmount: `lenis.destroy()` dan semua trigger di-`kill()`, supaya navigasi ke halaman lain tidak membawa Lenis.
- Modify:
  - `src/app/(situs)/page.tsx`: pasang `<GerakBeranda />` dan `data-gerak` di bagian-bagian beranda;
  - `package.json`: `gsap`, `lenis`.
- Create: `scripts/ukur-performa.md`. Bukan skrip, melainkan catatan prosedur dan hasil Lighthouse.
- Test: `tests/e2e/gerak.e2e.spec.ts`

- [ ] **Step 1: Tulis tes e2e yang gagal:**
  - beranda → `html` mendapat kelas `lenis` ≤ 10 dtk;
  - beranda dengan reduced-motion → tidak ada kelas `lenis`, dan semua heading bagian terlihat;
  - klik tautan "Berita" dari beranda → di `/berita` kelas `lenis` hilang, dan tidak ada respons JS yang memuat `ScrollTrigger`;
  - `javaScriptEnabled: false` → heading `Untuk Gamer`, `Untuk Bisnis`, dan `Berita terbaru` terlihat (`toBeVisible`).
- [ ] **Step 2: Jalankan tes, pastikan gagal. Lalu implementasi. Lalu pastikan hijau.**
- [ ] **Step 3: Verifikasi performa pada build produksi lokal.** Langkahnya:
  1. `bun run build` → `bun run start` dengan database dev berisi seed.
  2. `npx lighthouse http://localhost:3000/ --form-factor=mobile --only-categories=performance --output=json`, memakai Chromium dari Playwright (`CHROME_PATH`).
  3. Ulangi untuk `/berita`.

  Catat LCP, TBT, CLS, dan ukuran JS awal ke `scripts/ukur-performa.md`.
  - **Target:** LCP < 2,5 dtk dan CLS < 0,1 di `/` dan `/berita`, dengan throttling bawaan Lighthouse mobile.
  - **Kalau meleset:** perbaiki penyebab terbesar dulu (font, gambar hero, JS awal), lalu ukur ulang. Kalau tetap meleset setelah dua putaran, catat angka dan penyebabnya sebagai temuan, jangan dipalsukan.
- [ ] **Step 4: Jalankan semua tes + tsc + build.** Hasil yang diharapkan: hijau.
- [ ] **Step 5: Commit** `feat(web): animasi scroll beranda (gsap+lenis), ukur performa`.

---

## Dokumentasi (oleh controller, setelah semua task selesai)

- Workstream: `README.md` (status W5 F6, bagian "Hasil Fase 6", backlog) dan `LOG.md`.
- Keputusan AI: `03-pengetahuan/keputusan/2026-12-08-keputusan-eksekusi-fase-6.md`.
- Workspace: `docs/log/2026-12-08.md`, `01-harian/2026/12/2026-12-08.md`, riwayat di `docs/MASTER-PLAN.md`, `INDEX.md` (`scripts/ws.sh index`).
- `kode/README.md`: cara mengganti model showcase dari admin, dan cara menyiapkan GLB (Draco + KTX2, contoh perintah `gltf-transform`).
