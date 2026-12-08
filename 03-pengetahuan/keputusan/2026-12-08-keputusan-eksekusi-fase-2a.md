# Keputusan: Keputusan teknis selama Fase 2a (persiapan deploy)

- **Tanggal:** 2026-12-08
- **Status:** Diterima. Keputusan ini diambil AI atas nama user, dan user boleh mengoreksinya.
- **Workstream:** `website-produk-berita`

## Konteks
User belum punya VPS dan domain. Karena itu user memilih mengerjakan dulu semua bagian deploy yang tidak membutuhkan keduanya. Pekerjaan dijalankan oleh subagen dengan review per task, lalu review akhir. Celah yang tidak dijawab rencana diputuskan oleh AI dan dicatat di sini, beserta risikonya kalau keputusan itu keliru.

## Keputusan

1. **Satu image Docker untuk produksi dan staging.**
   - Alamat situs dan kunci situs Turnstile tidak lagi "dibakar" ke kode saat build lewat `NEXT_PUBLIC_*`. Keduanya dibaca saat situs berjalan, dari `SITE_URL` dan `TURNSTILE_SITE_KEY`.
   - Bukti: image yang sama dijalankan dengan dua `SITE_URL` berbeda, dan hasil sitemap, robots, canonical, serta JSON-LD ikut berbeda.
   - Risiko bila keliru: nama variabel env berubah, dan runbook sudah memakai nama baru.
2. **Pemeriksaan env wajib hanya saat server produksi menyala**, tidak saat `next build`. CI dan build bisa memakai env contoh, sedangkan server produksi dengan env salah langsung berhenti dengan pesan yang jelas. Risiko: tidak ada.
3. **Migrasi database.**
   - Tes tetap memakai sinkron skema otomatis di database tes.
   - Tes migrasi memakai database sekali pakai, yang dibuat lalu dihapus.
   - Migrasi hanya dijalankan otomatis di produksi, saat start. Kalau migrasi gagal, kontainer berhenti, tidak melayani setengah rusak.
   - Risiko: rendah.
4. **Backup dan restore memakai `pg_dump` dan `pg_restore` versi 17 lewat Docker**, sama dengan versi Neon, bukan program bawaan server. Risiko: tidak ada.
5. **Folder media lokal disediakan sebagai cadangan.** Folder itu bisa ditulis oleh user non-root dan diberi volume sendiri, sedangkan R2 tetap menjadi penyimpanan utama produksi. Risiko: pemakaian disk kecil bila R2 belum diisi.
6. **Caddy baru meneruskan trafik setelah web sehat** (`/api/sehat`).
7. **Penyaring tautan aman dipakai juga untuk deskripsi produk**, bukan hanya artikel, karena developer kontributor menulis deskripsinya sendiri. `DEMO_ORIGIN` wajib https.
8. **Alamat situs dinormalkan ke origin** untuk CSRF dan CORS. Nilai seperti `:443`, huruf besar, atau path tambahan tidak lagi membuat login admin gagal diam-diam, dan `SITE_URL` yang berisi path ditolak saat start.
9. **CI diuji sungguhan.** AI membuka PR draf supaya GitHub Actions benar-benar jalan; hasilnya hijau pada percobaan pertama.
10. **Image di GHCR diberi label sumber repo, tanpa atestasi provenance.** Paketnya tetap harus dijadikan publik satu kali, atau VPS login ke GHCR memakai token. Langkahnya ada di runbook.
11. **Rahasia tidak pernah muncul di daftar proses VPS (`ps`).** Kunci R2 dan password database dikirim lewat variabel env, bukan argumen perintah. Ini dibuktikan dengan tes yang mencatat semua perintah docker.
12. **Firewall Cloudflare memakai rantai iptables `DOCKER-USER`, bukan ufw**, karena ufw tidak bisa membatasi port yang dibuka Docker.
    - Port hanya dibuka di IPv4, supaya server tidak bisa diakses langsung lewat IPv6.
    - Aturan dipasang sekaligus (atomik), dan skrip dicoba ulang otomatis bila gagal saat server menyala.
    - Risiko: belum diuji dengan trafik Cloudflare sungguhan; perlu dicek saat deploy pertama, dan langkahnya ada di runbook.
13. **Backup disimpan di bucket R2 privat tersendiri dengan token khusus**, terpisah dari bucket media. Review akhir menemukan bahwa rencana awal (satu bucket, ditambah domain publik untuk media) membuat file backup database bisa diunduh siapa pun. Langkah domain publik dihapus karena tidak dipakai aplikasi. Risiko: tambah satu bucket (masih gratis).
14. **Caddy hanya menunggu web produksi**, bukan staging, supaya kesalahan di staging tidak mematikan situs produksi.
15. **IP pengunjung diambil dari koneksi langsung** (`X-Forwarded-For` ditimpa Caddy), supaya tidak bisa dipalsukan. Pengaturan khusus Cloudflare disimpan di file lokal VPS (`caddy-lokal/`), jadi tidak tertimpa saat file deploy disalin ulang.

## Belum bisa diuji (butuh akun user)
- Bucket R2 sungguhan: upload backup, rotasi, dan unduh untuk restore.
- Firewall di VPS sungguhan dengan trafik Cloudflare.
- Login admin lewat Cloudflare dan Caddy sungguhan.

## Dampak
Semua keputusan sudah tertanam di branch `feat/20261208-website-fase-2a`. Untuk meminta perubahan, cukup sebut nomornya.
