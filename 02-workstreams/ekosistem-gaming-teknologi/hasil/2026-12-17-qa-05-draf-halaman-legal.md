# QA-05 — Draf teks halaman legal

- Tanggal: 2026-12-17
- Status: **draf, menunggu pemilik**. Isi bagian `[DALAM KURUNG SIKU]`, tinjau, lalu terbitkan.
- Bukan nasihat hukum. Sebaiknya dibaca sekali oleh konsultan hukum sebelum rilis, terutama Kebijakan Privasi (UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi).

## Celah yang perlu diputuskan sebelum terbit

Draf menulis apa yang dijanjikan kebijakan. Dua janji belum dijalankan otomatis oleh sistem:

1. **Retensi 24 bulan (lead) dan 13 bulan (event iklan) belum otomatis.** Belum ada job penghapus. Pilih: hapus manual berkala dari admin, atau minta job penghapus otomatis dibuat (tugas kecil).
2. **Retensi akun dan log audit** (`[12 bulan]` setelah akun nonaktif) juga belum ada mekanismenya. Angkanya usulan.

## Cara memakai

1. Admin → **Halaman** → buat satu halaman per bagian di bawah, dengan slug persis: `tentang`, `kebijakan-privasi`, `syarat`, `kebijakan-editorial`, `kebijakan-iklan`.
2. Salin isi bagian (mulai dari baris di bawah judul) ke field **Isi**. Judul `###` menjadi Heading 3 di editor.
3. Isi SEO (judul ≤ 70 karakter, deskripsi ≤ 160) sudah disiapkan di tiap bagian.
4. Centang **Terbit**. Tautannya otomatis muncul: footer, menu (Tentang), form kontak (Kebijakan Privasi), dan label iklan (Kebijakan Iklan).

## Data yang perlu diisi pemilik

| Penanda | Contoh isi |
|---|---|
| `[NAMA SITUS]` | Nama merek final (sama dengan "Nama situs" di Pengaturan Situs) |
| `[DOMAIN]` | contoh.id |
| `[PENGELOLA]` | Nama badan usaha (PT/CV) atau nama perorangan pengelola |
| `[ALAMAT]` | Alamat korespondensi |
| `[EMAIL KONTAK]` | Email untuk pertanyaan umum dan permintaan data pribadi |
| `[EMAIL REDAKSI]` | Email untuk koreksi dan hak jawab (boleh sama) |
| `[EMAIL IKLAN]` | Email untuk urusan iklan (boleh sama) |
| `[LOKASI SERVER]` | Negara pusat data VPS |
| `[PENYEDIA EMAIL]` | Layanan pengirim email (rencana: Resend) |
| `[TANGGAL BERLAKU]` | Tanggal halaman diterbitkan |
| `[JANGKA WAKTU JAWAB]` | Batas waktu menjawab permintaan data pribadi; minta konsultan hukum mengonfirmasi angka yang diwajibkan UU PDP |

Fakta teknis dalam draf ini diambil dari kode (per 2026-12-17): retensi lead 24 bulan dan event iklan 13 bulan (keputusan A6 TDD), hash IP harian, impresi ≥ 50% terlihat selama 1 detik, deduplikasi 30 menit, label iklan bawaan "Iklan", backup 14 harian + 8 mingguan, tanpa analitik (saklar `analyticsEnabled` belum terhubung ke apa pun). Bila fitur berubah (misalnya analitik dinyalakan, akun pembaca dibuka, atau komentar ditambah), Kebijakan Privasi harus diperbarui lebih dulu.

---

## 1. Tentang (`tentang`)

**Judul:** Tentang Kami
**SEO:** "Tentang [NAMA SITUS]" / "[NAMA SITUS]: berita gaming dan teknologi, serta jasa pembuatan website dan aplikasi."

[NAMA SITUS] adalah media dan studio digital yang berfokus pada dunia gaming dan teknologi. Kami menjalankan dua hal yang saling terhubung:

- **Portal berita**: kabar, ulasan, rilis, dan panduan seputar game mobile, PC dan konsol, Roblox, aplikasi, serta perkembangan AI dan teknologi.
- **Jasa teknologi**: pembuatan company profile, portal berita, e-commerce, landing page, web app, dan aplikasi mobile, beserta pemeliharaannya.

### Cara kami bekerja

Setiap artikel ditulis oleh penulis atau kontributor dan diperiksa editor sebelum terbit. Konten bersponsor selalu diberi label. Selengkapnya di [Kebijakan Editorial](/kebijakan-editorial) dan [Kebijakan Iklan](/kebijakan-iklan).

### Pengelola

[NAMA SITUS] dikelola oleh [PENGELOLA], [ALAMAT].

[OPSIONAL: satu atau dua paragraf cerita singkat: kapan dan mengapa situs ini dibuat, siapa di baliknya. Tulis dengan fakta, tanpa klaim angka pembaca yang belum ada.]

### Hubungi kami

- Pertanyaan umum dan kerja sama: [EMAIL KONTAK] atau [form kontak](/kontak)
- Koreksi berita: [EMAIL REDAKSI]
- Pasang iklan: [halaman Pasang Iklan](/pasang-iklan)

---

## 2. Kebijakan Privasi (`kebijakan-privasi`)

**Judul:** Kebijakan Privasi
**SEO:** "Kebijakan Privasi" / "Data apa yang dikumpulkan [NAMA SITUS], untuk apa, berapa lama disimpan, dan cara meminta akses atau penghapusan."

Berlaku sejak [TANGGAL BERLAKU].

Halaman ini menjelaskan data pribadi apa yang kami kumpulkan di [DOMAIN], untuk apa, berapa lama disimpan, dan apa hak Anda. Pengendali data adalah [PENGELOLA], [ALAMAT]. Kami tunduk pada Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.

Prinsip kami sederhana: kami hanya mengumpulkan data yang diperlukan untuk tujuan yang jelas, dan tidak menjual data pribadi kepada siapa pun.

### Saat Anda hanya membaca

Membaca berita tidak memerlukan akun. Kami **tidak** memasang analitik pihak ketiga, piksel iklan, atau pelacak lintas situs.

- **Preferensi tema** (terang/gelap) disimpan di perangkat Anda (penyimpanan lokal browser), tidak dikirim ke server kami.
- **Font** dimuat dari server kami sendiri, bukan dari layanan pihak ketiga.
- **Catatan teknis server** (waktu, alamat halaman, kode status, pesan galat) dipakai untuk menjaga situs tetap berjalan dan aman. Kata sandi, token, alamat email, dan cookie disensor dari catatan ini.

### Saat iklan ditampilkan

Untuk menghitung impresi dan klik iklan secara wajar (tanpa hitungan ganda dan tanpa trafik bot), kami membuat **kode pengunjung sementara**. Kode ini adalah hash satu arah dari alamat IP dan jenis browser Anda, dicampur kunci rahasia yang **berganti setiap hari**. Alamat IP dan jenis browser itu sendiri tidak disimpan, dan kode dari hari yang berbeda tidak bisa dihubungkan satu sama lain.

Iklan di situs ini dikelola langsung oleh kami. Iklan tidak memakai cookie, tidak menargetkan Anda berdasarkan riwayat penelusuran, dan pengiklan hanya menerima angka gabungan (jumlah impresi, klik, dan CTR), bukan data per orang.

Catatan impresi dan klik disimpan paling lama **13 bulan**.

### Saat Anda mengisi form Kontak atau Pasang Iklan

| Data | Wajib? | Untuk apa |
|---|---|---|
| Nama, email | Ya | Membalas permintaan Anda |
| Telepon/WhatsApp, perusahaan | Tidak | Menghubungi lewat jalur yang Anda pilih |
| Layanan yang diminati, perkiraan anggaran, pesan | Pesan wajib | Memahami kebutuhan dan menyiapkan penawaran |
| Waktu persetujuan | Otomatis | Bukti bahwa Anda menyetujui pemrosesan |
| Kode jaringan (hash alamat IP) | Otomatis | Membatasi kiriman berulang dan spam. Alamat IP mentah tidak disimpan |

Dasar pemrosesannya adalah **persetujuan** Anda (kotak centang di form) dan langkah awal sebelum kemungkinan kerja sama. Data ini hanya dibaca oleh admin kami dan tidak dipakai untuk mengirim promosi tanpa izin terpisah.

Form dilindungi **Cloudflare Turnstile** untuk membedakan manusia dari bot. Turnstile memproses sinyal teknis dari browser Anda (misalnya alamat IP dan karakteristik browser) di bawah [kebijakan privasi Cloudflare](https://www.cloudflare.com/privacypolicy/).

Data form disimpan paling lama **24 bulan** sejak dikirim, lalu dihapus, kecuali menjadi bagian dari kontrak kerja yang punya kewajiban simpan sendiri.

### Jika Anda penulis, kontributor, atau staf

Akun hanya dibuat lewat undangan admin. Kami menyimpan nama, email, peran, kata sandi (dalam bentuk hash, tidak bisa dibaca siapa pun), serta bio, foto, dan nama penulis yang Anda isi. Nama penulis, bio, dan foto tampil publik di artikel Anda.

Demi keamanan, kami mencatat aktivitas penting di log audit (misalnya perubahan status artikel dan percobaan login yang gagal). Untuk login gagal, yang dicatat adalah hash jaringan, bukan alamat IP mentah. Akun dan log audit disimpan selama akun aktif dan [12 bulan] setelah akun dinonaktifkan.

### Pihak yang memproses data atas nama kami

| Penyedia | Untuk apa | Lokasi |
|---|---|---|
| [PENYEDIA VPS] | Server dan database situs | [LOKASI SERVER] |
| Cloudflare (Turnstile, R2) | Anti-bot di form; penyimpanan cadangan privat | Jaringan global Cloudflare |
| [PENYEDIA EMAIL] | Mengirim email undangan dan notifikasi | [LOKASI] |

Sebagian penyedia dapat memproses data di luar Indonesia. Kami hanya memakai penyedia yang memberi perlindungan data setara atau lebih tinggi, sesuai ketentuan UU PDP tentang transfer data ke luar wilayah hukum Indonesia.

Kami hanya membuka data kepada pihak lain bila diwajibkan hukum atau atas perintah otoritas yang berwenang.

### Cadangan

Database dicadangkan setiap hari. Cadangan disimpan paling lama sekitar 2 bulan (14 cadangan harian dan 8 mingguan), lalu terhapus otomatis. Data yang sudah Anda minta dihapus bisa tetap ada di cadangan sampai cadangan itu terhapus, dan tidak dipulihkan kecuali untuk memulihkan sistem.

### Hak Anda

Sesuai UU PDP, Anda berhak:

- mendapat informasi tentang pemrosesan data Anda;
- meminta salinan data pribadi Anda;
- memperbaiki data yang keliru;
- meminta penghapusan data;
- menarik persetujuan kapan saja (penarikan tidak membatalkan pemrosesan yang sudah terjadi sebelumnya);
- mengajukan keberatan atas pemrosesan.

Kirim permintaan ke **[EMAIL KONTAK]** dengan subjek "Permintaan data pribadi". Kami mungkin meminta Anda membuktikan bahwa data itu milik Anda, misalnya dengan membalas dari alamat email yang sama. Kami menjawab paling lambat [JANGKA WAKTU JAWAB].

### Keamanan

Situs memakai HTTPS. Akses ke data dibatasi menurut peran, kata sandi disimpan dalam bentuk hash, dan alamat IP hanya disimpan dalam bentuk hash. Bila terjadi kebocoran data yang menyangkut Anda, kami akan memberi tahu Anda dan otoritas terkait sesuai ketentuan UU PDP.

### Anak-anak

Pembaca di bawah 18 tahun boleh membaca situs ini. Form kontak dan pasang iklan ditujukan bagi orang dewasa atau dengan sepengetahuan orang tua/wali. Bila Anda orang tua dan mengetahui anak Anda mengirim data pribadi kepada kami, hubungi kami untuk penghapusan.

### Perubahan

Bila kebijakan ini berubah, tanggal "Berlaku sejak" di atas diperbarui. Perubahan penting (misalnya penambahan analitik) diumumkan di halaman ini sebelum berlaku.

---

## 3. Syarat Penggunaan (`syarat`)

**Judul:** Syarat Penggunaan
**SEO:** "Syarat Penggunaan" / "Aturan memakai situs [NAMA SITUS]: hak cipta konten, tautan, kontributor, dan batas tanggung jawab."

Berlaku sejak [TANGGAL BERLAKU].

Dengan memakai [DOMAIN], Anda menyetujui syarat berikut. Situs ini dikelola oleh [PENGELOLA].

### Konten dan hak cipta

Artikel, foto, grafis, dan desain situs ini dilindungi hak cipta milik [PENGELOLA] atau pemilik aslinya yang disebutkan. Anda boleh:

- membagikan tautan ke artikel kami;
- mengutip sebagian kecil artikel dengan menyebut [NAMA SITUS] dan menautkan ke sumber aslinya.

Anda tidak boleh menyalin artikel utuh, menerbitkan ulang, atau memakai konten kami untuk kepentingan komersial tanpa izin tertulis. Nama game, logo, dan materi promosi milik penerbit game tetap milik pemiliknya masing-masing dan kami tampilkan untuk keperluan pemberitaan.

### Informasi di situs

Kami berusaha agar informasi akurat dan terkini, tetapi berita gaming dan teknologi cepat berubah. Harga, jadwal rilis, spesifikasi, dan fitur bisa berubah tanpa pemberitahuan dari penerbitnya. Panduan dan tips bersifat informasi umum. Keputusan pembelian atau pemakaian tetap tanggung jawab Anda. Bila menemukan kesalahan, laporkan sesuai [Kebijakan Editorial](/kebijakan-editorial).

### Tautan ke situs lain

Artikel dan iklan dapat menautkan ke situs pihak lain. Kami tidak mengendalikan isi, keamanan, atau kebijakan privasi situs tersebut.

### Kontributor

Penulis dan kontributor bergabung lewat undangan dan wajib mematuhi [Kebijakan Editorial](/kebijakan-editorial). Dengan mengirim tulisan, kontributor menyatakan bahwa tulisan itu karya sendiri dan tidak melanggar hak orang lain, serta memberi [PENGELOLA] izin untuk menyunting, menerbitkan, dan menampilkan tulisan tersebut di situs dan kanal resmi kami. [KEPUTUSAN PEMILIK: hak cipta tetap pada kontributor dengan lisensi noneksklusif untuk kami, ATAU dialihkan ke pengelola untuk tulisan berbayar. Tulis satu yang dipilih.]

Akun bersifat pribadi. Jangan meminjamkan akun atau membagikan kata sandi. Kami dapat menonaktifkan akun yang melanggar syarat ini atau Kebijakan Editorial.

### Yang tidak boleh dilakukan

- Mengganggu atau membebani situs (misalnya serangan, pemindaian celah, atau pengambilan data otomatis secara masif).
- Mengirim spam atau data palsu lewat form.
- Mencoba mengakses area admin atau data yang bukan hak Anda.

### Jasa teknologi

Permintaan lewat form kontak belum merupakan perjanjian. Pekerjaan jasa (website, aplikasi, dan lainnya) diatur dalam penawaran dan perjanjian tertulis tersendiri.

### Batas tanggung jawab

Situs disediakan "sebagaimana adanya". Sejauh diizinkan hukum, [PENGELOLA] tidak bertanggung jawab atas kerugian tidak langsung yang timbul dari pemakaian situs, gangguan layanan, atau isi situs pihak lain yang ditautkan.

### Hukum yang berlaku

Syarat ini tunduk pada hukum Republik Indonesia. Perselisihan diupayakan selesai secara musyawarah lebih dulu.

### Perubahan dan kontak

Syarat ini bisa diperbarui. Versi yang berlaku adalah yang tampil di halaman ini. Pertanyaan: [EMAIL KONTAK].

---

## 4. Kebijakan Editorial (`kebijakan-editorial`)

**Judul:** Kebijakan Editorial
**SEO:** "Kebijakan Editorial" / "Cara [NAMA SITUS] menulis, memeriksa, mengoreksi berita, dan memisahkan konten bersponsor."

Kepercayaan pembaca adalah modal utama kami. Halaman ini menjelaskan cara artikel dibuat, diperiksa, dan dikoreksi.

### Prinsip

- **Akurat**: fakta diperiksa sebelum terbit. Klaim penting dilengkapi sumber.
- **Atribusi jelas**: sumber dikutip dan ditautkan. Kami menyebut bila sebuah kabar baru berupa rumor atau bocoran, dan siapa sumbernya.
- **Berimbang**: ulasan menyebut kelebihan dan kekurangan. Penilaian adalah pendapat penulis, bukan pesanan.
- **Terpisah dari iklan**: pengiklan tidak bisa membeli ulasan, nilai, atau liputan berita.

Kami berpedoman pada Kode Etik Jurnalistik dan Pedoman Pemberitaan Media Siber dari Dewan Pers.

### Alur terbit

1. Penulis atau kontributor menulis draf dan mencantumkan sumber.
2. Editor memeriksa fakta, sumber, bahasa, dan kesesuaian dengan kebijakan ini, lalu meminta revisi bila perlu.
3. Hanya editor atau admin yang bisa menerbitkan. Kontributor tidak bisa menerbitkan sendiri.

Setiap artikel menampilkan nama penulis dan tanggal terbit.

### Konten bersponsor

Artikel yang dibayar atau disponsori pihak lain selalu diberi label **"Konten Bersponsor"** di kartu artikel dan di halaman artikel. Konten bersponsor tetap melewati pemeriksaan editor, tidak boleh menyamar sebagai berita, dan tidak memengaruhi liputan kami yang lain. Iklan banner dan slot iklan lain diatur dalam [Kebijakan Iklan](/kebijakan-iklan).

### Konflik kepentingan

Penulis wajib memberi tahu editor bila punya hubungan dengan pihak yang diliput, misalnya bekerja untuk penerbit game tersebut atau menerima produk gratis. Bila produk ulasan diberikan oleh penerbit, hal itu disebut di artikel.

### Penggunaan AI

[KEPUTUSAN PEMILIK, usulan:] Alat AI boleh membantu riset awal, ejaan, atau terjemahan. Setiap fakta tetap diperiksa manusia, dan kami tidak menerbitkan artikel yang seluruhnya ditulis AI tanpa penulisan ulang dan pemeriksaan editor. Gambar buatan AI diberi keterangan.

### Koreksi dan hak jawab

Bila kami salah, kami memperbaikinya secara terbuka:

- Kesalahan fakta diperbaiki di artikel, disertai catatan koreksi berisi apa yang diubah dan kapan.
- Kesalahan kecil yang tidak mengubah makna (misalnya salah ketik) diperbaiki tanpa catatan.
- Pihak yang dirugikan oleh pemberitaan dapat menggunakan **hak jawab**. Tanggapan dimuat secara proporsional dan ditautkan dari artikel terkait.

Kirim koreksi atau hak jawab ke **[EMAIL REDAKSI]** dengan menyertakan tautan artikel, bagian yang dipersoalkan, dan dasar atau buktinya.

### Kontributor

Kontributor bergabung lewat undangan. Kami tidak menerima plagiarisme, tulisan hasil salin ulang tanpa izin, atau artikel titipan yang tidak diungkapkan. Pelanggaran dapat berujung pada penarikan artikel dan penonaktifan akun.

---

## 5. Kebijakan Iklan (`kebijakan-iklan`)

**Judul:** Kebijakan Iklan
**SEO:** "Kebijakan Iklan" / "Format, aturan materi, cara tayang, dan cara menghitung iklan di [NAMA SITUS]."

Iklan membantu kami membiayai liputan. Halaman ini menjelaskan aturan iklan di [DOMAIN], untuk pembaca maupun pengiklan.

### Bagi pembaca

- Iklan selalu ditandai sebagai iklan dan dilengkapi tautan "Tentang iklan" yang mengarah ke halaman ini.
- Artikel berbayar diberi label **"Konten Bersponsor"**.
- Iklan dikelola langsung oleh kami, bukan jaringan iklan otomatis. Iklan tidak memakai cookie dan tidak menargetkan Anda berdasarkan riwayat penelusuran. Lihat [Kebijakan Privasi](/kebijakan-privasi).
- Pengiklan tidak memengaruhi isi berita atau ulasan kami.

### Format

Banner, iklan samping (sidebar), iklan di dalam artikel, dan artikel bersponsor. Ketersediaan slot dan harga dapat ditanyakan lewat [halaman Pasang Iklan](/pasang-iklan).

### Materi yang tidak kami terima

Sebagian pembaca kami masih remaja, sehingga kami menolak iklan:

- judi dan taruhan dalam bentuk apa pun, termasuk situs slot dan mekanisme serupa judi;
- pinjaman online tanpa izin OJK, investasi atau trading yang tidak berizin, serta skema cepat kaya;
- rokok, rokok elektrik, minuman beralkohol, dan obat tanpa izin edar;
- konten dewasa atau seksual;
- cheat, hack, mod ilegal, server bajakan, joki akun, atau jual-beli akun yang melanggar aturan penerbit game;
- unduhan bajakan, perangkat lunak berbahaya, atau tautan yang menyamar;
- klaim menyesatkan, harga palsu, atau iklan yang meniru tampilan berita maupun situs kami;
- ujaran kebencian, SARA, atau kekerasan yang tidak sesuai usia;
- iklan politik [KEPUTUSAN PEMILIK: terima dengan label khusus, atau tolak].

Iklan game harus sesuai dengan klasifikasi usia game tersebut. Kami berhak menolak, meminta perubahan, atau menghentikan iklan yang melanggar kebijakan ini atau hukum yang berlaku, kapan pun.

### Proses

1. Pengiklan mengirim permintaan lewat [halaman Pasang Iklan](/pasang-iklan).
2. Kami meninjau pengiklan dan materi iklan.
3. Harga, periode, dan slot disepakati secara tertulis. Pembayaran dicatat oleh admin. Situs ini tidak memproses pembayaran kartu.
4. Iklan hanya tampil bila materi sudah disetujui dan masih dalam periode tayang yang disepakati.
5. Setelah kampanye berakhir, pengiklan menerima laporan.

### Cara kami menghitung

- **Impresi**: minimal separuh iklan terlihat di layar pembaca selama minimal 1 detik. Iklan yang dimuat tetapi tidak pernah terlihat tidak dihitung. Tampilan berulang dari pembaca yang sama dalam 30 menit dihitung sekali.
- **Klik**: pembaca mengeklik iklan. Klik berulang dalam 30 menit dan klik dari bot tidak dihitung.
- **CTR**: klik dibagi impresi.

Angka kami sengaja konservatif. Pembaca yang memakai pemblokir iklan, atau koneksi yang gagal mengirim catatan, tidak terhitung. Laporan berisi angka gabungan, bukan data per orang.

### Kontak

Urusan iklan: [EMAIL IKLAN] atau [halaman Pasang Iklan](/pasang-iklan).
