# Keputusan: Keputusan teknis selama Fase 6 (showcase 3D & desain visual)

- **Tanggal:** 2026-12-08 s.d. 2026-12-11
- **Status:** Diterima. Keputusan ini diambil AI atas nama user, dan user boleh mengoreksinya.
- **Workstream:** `website-produk-berita`
- **Rencana:** `02-workstreams/website-produk-berita/hasil/2026-12-08-rencana-fase-6-showcase-visual.md`, disetujui user ("Setuju, jalankan").

## Konteks
Dokumen desain (§16) menyerahkan desain visual, palet, dan tipografi ke builder. §12 sudah menetapkan tiga tingkat perangkat dan model 3D seadanya yang bisa diganti dari admin.

Pekerjaan dijalankan oleh subagen dengan review per task, lalu review akhir seluruh branch. Celah yang tidak dijawab rencana diputuskan AI dan dicatat di sini, bersama risikonya bila keputusan itu keliru.

## Keputusan

1. **Tema gelap untuk seluruh situs**, dengan dua aksen: hijau neon untuk jalur Gamer dan biru tenang untuk jalur Bisnis. Judul memakai font Space Grotesk dan isi memakai Inter, di-host sendiri saat build.
   - Semua pasangan warna teks lulus WCAG AA, dengan rasio 8–17:1.
   - Risiko bila keliru: hanya perlu mengganti token warna di satu file (`globals.css`).
2. **Menu mobile memakai `<details>`**, jadi tetap jalan tanpa JavaScript. Komponen kecil di sisi klien menutupnya setelah pindah halaman. Risiko: tidak ada.
3. **Batas kontrol form memakai warna sendiri (`kontrol`, #7482b0)**, karena warna garis dekoratif terlalu samar untuk kolom isian (aturan WCAG 1.4.11). Risiko: tidak ada.
4. **Model 3D hanya bisa diunggah admin.** Isi file diperiksa dari byte awalnya (`glTF`), bukan dari jenis file yang diklaim browser. Batasnya 15 MB, dan model tidak boleh merujuk berkas eksternal.
   - Batas unggah global naik ke 15 MB. Gambar tetap dibatasi 5 MB lewat hook, dan ada tes yang menjaganya.
   - Risiko: admin harus mengecilkan model di luar situs dulu. Caranya ada di `kode/README.md`.
5. **Caddy membatasi body permintaan 16 MB.** Sebelumnya tidak ada batas sama sekali. Risiko: unggahan di atas 16 MB mendapat error 413 polos, bukan pesan Bahasa Indonesia.
6. **Decoder Draco dan KTX2 disalin dari paket `three` ke `/public/three/` saat build**, tidak diambil dari CDN pihak ketiga dan tidak di-commit. Sudah dibuktikan lewat build Docker sungguhan. Risiko: tidak ada.
7. **Aturan tingkat perangkat**, dicek berurutan:

   | Kondisi | Tingkat |
   |---|---|
   | reduced-motion, Save-Data, tanpa WebGL, memori < 4 GB, atau CPU < 4 inti | **ringan**: tanpa 3D sama sekali |
   | WebGPU tersedia dan memori ≥ 8 GB | **penuh** |
   | selain itu | **standar**: WebGL |

   - Risiko: HP kelas menengah masuk tingkat standar dan tetap memuat 3D. Ini perlu diukur di HP sungguhan (lihat Backlog).
8. **WebGPU yang gagal turun ke WebGL satu kali saja.** Kalau model GLB gagal dimuat, situs langsung kembali ke poster tanpa mengunduh ulang. Risiko: tidak ada.
9. **Loader Draco/KTX2 dipakai bersama seluruh halaman (singleton)**, supaya pool worker tidak bocor saat pindah halaman. Risiko: tidak ada.
10. **Tombol "Jeda animasi 3D" selalu terlihat saat adegan 3D aktif**, dan pilihan disimpan di browser. Alasannya aturan WCAG 2.2.2: animasi yang berjalan terus harus bisa dihentikan. Risiko: tidak ada.
11. **Animasi scroll tidak pernah menyembunyikan konten di HTML server.** Elemen yang sudah terlihat saat halaman dibuka tidak dianimasikan, sehingga CLS 0 dan konten tetap terbaca tanpa JS. Risiko: tidak ada.
12. **Tes e2e showcase memakai WebGL software (SwiftShader)** supaya adegan 3D benar-benar diuji, di lokal maupun CI. Jalur WebGPU asli tidak bisa diuji di headless, jadi diuji dengan WebGPU palsu yang gagal. Risiko: bug khusus GPU sungguhan bisa lolos.
13. **Pengukuran Lighthouse dicatat apa adanya** di `kode/apps/web/scripts/ukur-performa.md`:
    - LCP sekitar 0,8 dtk dan CLS 0 di `/` maupun `/berita`, jadi target lulus.
    - TBT beranda tinggi di bawah emulasi CPU 4× dengan 3D software. Penyebabnya belum dipisah antara 3D dan animasi.
    - Gambar sampul `/berita` belum terukur, karena `SITE_URL` lokal ditolak validasi produksi.
14. **Tes "profil penulis" diberi waktu tunggu navigasi 30 dtk.** Rute itu dikompilasi saat pertama diakses di mode dev, sama seperti tes navigasi lain. Risiko: tidak ada.
15. **Pustaka `@react-three/drei` tidak dipakai.** Loader resmi `three` lebih kecil, dan butuh renderer sungguhan untuk KTX2. Risiko: tidak ada.
16. **Masuk backlog, bukan fase ini:**
    - ukur TBT di HP Android kelas menengah sungguhan sebelum F6 dinyatakan tuntas;
    - sinyal tambahan untuk tingkat ringan (`effectiveType` 2g/3g) dan batas ukuran GLB untuk tingkat standar;
    - aturan cache Cloudflare untuk `/api/model-3d/file/*`;
    - tes e2e untuk produk ber-GLB;
    - ukur gambar sampul `/berita` di staging.
    - Risiko: HP menengah bisa terasa berat sampai pengukuran dilakukan. HP lemah sudah aman karena masuk tingkat ringan.
