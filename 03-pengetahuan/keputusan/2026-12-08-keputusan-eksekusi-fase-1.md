# Keputusan: Keputusan teknis selama eksekusi Fase 1 website

- **Tanggal:** 2026-12-07 s.d. 2026-12-08
- **Status:** Diterima (diambil AI atas nama user; user boleh mengoreksi)
- **Workstream:** `website-produk-berita`

## Konteks
Fase 1 (fondasi) dikerjakan dengan subagen: satu implementer per task, review setelah setiap task,
dan review akhir seluruh branch. Rencana dan desain tidak menjawab semua hal. Celah yang muncul
diputuskan AI agar pekerjaan tidak berhenti. Setiap keputusan dicatat di sini lengkap dengan
**risikonya bila keliru**, supaya user bisa meninjau dan membatalkannya.

## Keputusan

### Penataan task (tidak berdampak ke pengguna)
1. Helper tes `buatUser` dibuat di Task 2, karena peran/status baru ada di sana. Risiko: tidak ada.
2. `foto` di Users dibuat di Task 3, saat koleksi Media lahir. Developer memakai foto sebagai logo studio (tanpa field logo terpisah). Risiko: kecil, field logo bisa ditambah nanti.
3. Relasi `produkTerkait` di Artikel ditambahkan di Task 5, `paketTerkait` di Task 6, karena koleksi tujuannya dibuat di task itu. Koleksi yang dirujuk didaftarkan lebih dulu di config. Risiko: tidak ada.
4. Tes e2e Task 7 dimulai dari `/jasa-web`. Klik `/` → "Lihat paket" diuji di Task 8, karena beranda dibuat di sana. Risiko: tidak ada.
5. Grup route template `(frontend)` diganti `(situs)`, sesuai nama di rencana. Risiko: tidak ada.
6. Playwright memakai database tes terpisah dan seed `seedE2E` yang idempoten. Risiko: rendah.
7. Versi Next.js 16.4.6 dan Payload 3.94.2 diterima. Risiko: tidak ada.
8. Port database lokal 54329, karena 5432 sudah terpakai. Risiko: tidak ada.
9. Tes integrasi dijalankan berurutan (`fileParallelism: false`) karena memakai satu DB tes. Risiko: suite lebih lambat.

### Aturan produk & keamanan
10. Data pengguna yang bisa dibaca publik hanya akun **disetujui**. Email dan alasan daftar hanya terlihat oleh pemilik dan admin. Risiko: halaman yang butuh akun belum disetujui tidak mendapat data (saat ini tidak ada).
11. Artikel **bersponsor** yang disimpan kontributor dengan status terbit selalu kembali ke `menunggu-persetujuan`, jadi perlu persetujuan ulang setiap kali diedit. Risiko: kontributor menunggu lagi setelah mengedit.
12. Penulis boleh menarik artikelnya sendiri dari terbit ke draf. Penulis tidak boleh mengeluarkan artikel dari `diturunkan`, dan tidak boleh menerbitkan dari `menunggu-persetujuan`.
13. "Hari ini" untuk batas 5 terbitan/hari dihitung per hari kalender WIB (Asia/Jakarta).
14. Saat akun dibekukan, artikel **dan** produk terbitnya ikut diturunkan.
15. Developer hanya boleh membuat/mengubah produk berjenis **game**, tidak boleh mengganti jenis ke non-game, dan tidak boleh mengganti pemilik.
16. URL demo game dicek berdasarkan **origin** persis, bukan awalan teks. Ini mencegah domain tiruan seperti `demo.example.test.evil.com`. Risiko: tidak ada.
17. Status bawaan artikel/produk adalah `draf`. "Langsung terbit" berarti tidak perlu persetujuan, bukan otomatis terbit saat disimpan. Risiko: tidak ada.
18. Nama usaha di form brief bersifat opsional, dan pesan WhatsApp menampilkan "-" bila kosong, karena pelaku UMKM perorangan bisa tidak punya nama usaha.
19. Beranda dan semua halaman detail selalu dirender langsung dari database (`force-dynamic`), supaya konten yang diturunkan langsung hilang. Cache/ISR bisa ditambahkan di fase performa (F6). Risiko: ada query DB di setiap kunjungan.
20. Kartu berita di beranda punya bagian sendiri, **Berita terbaru**, tidak dicampur dengan bagian "Untuk Bisnis". Ini mengikuti desain: jalur remaja dan pebisnis tidak dicampur.
21. Form di halaman Kontak cukup berisi nama dan pesan, lalu membuka WhatsApp admin dengan pesan yang sudah terisi. Tidak ada penyimpanan atau koleksi baru. Risiko: kecil, koleksi bisa ditambah nanti.
22. Akun yang belum disetujui, ditolak, atau dibekukan **tidak bisa login** sama sekali, termasuk lewat API. Admin tidak terkena aturan ini.
23. Kata sandi **tidak** dipotong spasinya. Ini mengoreksi instruksi AI sebelumnya yang keliru, karena login Payload tidak memotong spasi.
24. **Mengoreksi keputusan Task 6:** awalnya pembuatan Brief/Laporan/Users dibuka untuk umum di level koleksi, dan pemeriksaan anti-bot (Turnstile) hanya ada di server action. Review akhir menunjukkan cara ini bisa dilewati lewat REST/GraphQL. Sekarang pembuatan hanya untuk admin, dan server action menulis dengan daftar field yang sudah divalidasi. Risiko: pendaftaran lewat REST langsung tidak tersedia (tidak ada klien yang memakainya).
25. `/daftar` ditolak ("Pendaftaran belum dibuka.") selama belum ada pengguna sama sekali, supaya pendaftar umum tidak menjadi admin pertama.
26. Temuan kecil review akhir (M1–M7) dan catatan minor per task dipindah ke backlog F2. Lihat README workstream.

## Alasan & alternatif
- Kenapa: desain adalah acuan utama, rencana menurunkannya, dan celah di antara keduanya diputuskan agar eksekusi tidak terhenti.
- Alternatif yang ditolak: berhenti dan bertanya untuk setiap celah, yang akan membuat eksekusi berhenti berjam-jam.

## Dampak
- Semua keputusan di atas sudah tertanam di kode branch `feat/20261207-website-fase-1` dan diuji.
- User cukup menyebut nomor keputusan untuk meminta perubahan.
