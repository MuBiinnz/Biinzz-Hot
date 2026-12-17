# RUNBOOK — Deploy BiinzzHot (staging & production)

Satu VPS menjalankan tiga compose project (TDD §11.1):

| Project                | Isi                                                          | Berkas                                       |
| ---------------------- | ------------------------------------------------------------ | -------------------------------------------- |
| `biinzzhot-edge`       | Caddy, satu-satunya yang membuka port 80/443, HTTPS otomatis | `compose.edge.yml`, `Caddyfile`, `.env.edge` |
| `biinzzhot-staging`    | app + PostgreSQL staging                                     | `compose.app.yml`, `.env.staging`            |
| `biinzzhot-production` | app + PostgreSQL production                                  | `compose.app.yml`, `.env.production`         |

Ketiganya terhubung lewat jaringan Docker `biinzzhot-edge`. DB tidak pernah dibuka ke internet.
Image dibangun GitHub Actions setiap merge ke `main` (`.github/workflows/image-web.yml`) dan
didorong ke `ghcr.io/mubiinnz/biinzzhot-web` dengan tag sha commit dan `main`.

> Berkas `.env.*` berisi rahasia. Hanya ada di VPS, tidak pernah di repo (repo publik).

## 1. Persiapan VPS (sekali)

1. VPS Linux dengan Docker Engine + plugin compose. Minimal 2 GB RAM untuk dua lingkungan.
2. Firewall: buka hanya 22 (SSH), 80, dan 443.
3. DNS: arahkan domain production dan domain staging (mis. `staging.<domain>`) ke IP VPS.
4. Salin folder `deploy/` dari repo ke VPS, mis. ke `/opt/biinzzhot/deploy`:
   `scp -r 02-workstreams/ekosistem-gaming-teknologi/kode/deploy user@vps:/opt/biinzzhot/`
5. Akses image GHCR. Paket baru di GHCR bersifat privat. Pilih salah satu:
   - jadikan paket `biinzzhot-web` publik di GitHub (Packages → Package settings), atau
   - di VPS: `docker login ghcr.io -u <user-github>` dengan token klasik berizin `read:packages` saja.

   Bila image belum ada di GHCR (push dari Actions ditolak, lihat LOG workstream), build di VPS:
   `git clone https://github.com/MuBiinnz/Biinzz-Hot.git && cd Biinzz-Hot/02-workstreams/ekosistem-gaming-teknologi/kode`,
   `docker build -t ghcr.io/mubiinnz/biinzzhot-web:<sha> .`, lalu `PULL=0 ./deploy.sh <lingkungan> <sha>`.

6. Buat berkas env (di folder `deploy/` VPS):
   - `cp env.edge.example .env.edge`, lalu isi `DOMAIN` dan `STAGING_DOMAIN`;
   - `cp env.app.example .env.staging`, isi semua nilai dengan `LINGKUNGAN=staging`;
   - `cp env.app.example .env.production`, isi dengan `LINGKUNGAN=production`.
     Rahasia staging dan production harus **berbeda** (`openssl rand -hex 32`).
     `chmod 600 .env.*`.
7. Jalankan Caddy:
   `docker network create biinzzhot-edge` (bila belum ada), lalu
   `docker compose -p biinzzhot-edge --env-file .env.edge -f compose.edge.yml up -d`.
   Sampai app pertama berjalan, Caddy menjawab 502; itu normal.

## 2. Deploy (satu perintah)

```bash
cd /opt/biinzzhot/deploy
./deploy.sh staging <tag>      # tag = sha commit di GHCR, atau main
./deploy.sh production <tag>
```

`deploy.sh` mengecek berkas env, menarik image, menjalankan app + DB, lalu menunggu health
check `/api/sehat` hijau (maks. 6 menit). Migrasi DB berjalan otomatis saat app start; bila
migrasi gagal, app tidak pernah sehat dan skrip berhenti dengan log 80 baris terakhir.
Setiap deploy yang berhasil dicatat di `.riwayat-<lingkungan>`.

Alur yang disarankan: deploy ke staging → cek di browser → deploy tag yang sama ke production.

Akun admin pertama: buka `https://<domain>/admin`. Akun pertama di DB kosong menjadi super-admin.
Lakukan segera setelah deploy pertama, sebelum domain diumumkan.

## 3. Cek kesehatan & log

```bash
curl -fsS https://<domain>/api/sehat                         # {"ok":true,"db":"ok"}
./dc.sh production ps
./dc.sh production logs -f app
docker compose -p biinzzhot-edge --env-file .env.edge -f compose.edge.yml logs -f caddy
```

`dc.sh` menjalankan `docker compose` untuk satu lingkungan dengan tag deploy terakhir.

Log app berupa JSON terstruktur dengan `requestId`. Pesan error ke pengguna menyertakan
`requestId` yang sama, jadi cari dengan `logs app | grep <requestId>`.

Gejala keamanan yang wajar (QA-03):

- **Admin "keluar sendiri" saat menyimpan**: `NEXT_PUBLIC_SITE_URL` di `.env.<lingkungan>` tidak
  sama persis dengan alamat di browser. Nilai itu juga origin CSRF Payload: cookie dari origin
  lain diabaikan. Samakan (termasuk `https://`), lalu deploy ulang.
- **Login dibalas "Terlalu banyak percobaan dari jaringan Anda"**: 10 login gagal dari satu IP
  dalam 15 menit. Tunggu 15 menit, atau restart app (`./dc.sh <L> restart app`) bila IP kantor
  sendiri yang terblokir. Riwayatnya ada di admin → Log audit, aksi `users.login_gagal`.
- **Editor JSON kosong di admin**: CSP `/admin` mengizinkan `cdn.jsdelivr.net` untuk editor Monaco.
  Bila jaringan memblokir CDN itu, field JSON tampil kosong; field lain tidak terpengaruh.
- **Situs tampil kosong setelah deploy, health check hijau**: cek nama DB di `DATABASE_URL`.
  Adapter Payload membuat database baru otomatis bila namanya belum ada, jadi salah ketik nama
  DB tidak membuat app gagal start, melainkan jalan di DB kosong.

## 4. Rollback

1. Lihat tag sebelumnya: `tail -n 5 .riwayat-production`.
2. Jalankan `./deploy.sh production <tag-sebelumnya>`.

Migrasi DB hanya berjalan maju. Bila rilis yang di-rollback membawa migrasi baru, image lama
bisa tidak cocok dengan skema. Dalam kasus itu pulihkan DB dari backup yang diambil otomatis
sebelum deploy (bagian 7), baru deploy tag lama.

## 5. Ganti rahasia

- `PAYLOAD_SECRET`: semua sesi login keluar; token iklan yang sedang beredar (maks. 30 menit)
  ikut tidak berlaku bila `AD_TOKEN_SECRET` kosong.
- `AD_TOKEN_SECRET`: hanya token iklan yang beredar tidak berlaku.
- `POSTGRES_PASSWORD`: ubah dulu di DB (`ALTER USER biinzz PASSWORD '...'` lewat
  `./dc.sh production exec db psql -U biinzz -d biinzzhot`), baru di `.env.<lingkungan>`, lalu deploy ulang.

Setelah mengubah `.env.<lingkungan>`, jalankan `./deploy.sh <lingkungan> <tag-sekarang>`.

## 6. Hentikan & bersihkan

```bash
./dc.sh staging down   # data tetap di volume
```

`down -v` **menghapus volume DB dan media**. Jangan dipakai di production.

## 7. Backup & restore (QA-02, TDD §11.5)

Satu backup = dua berkas dengan nama dasar sama, mis. `biinzzhot-production-20261216-0300-1a2b3c4d`:
`.dump` (database, `pg_dump -Fc`) dan `.media.tar.gz` (isi volume media).

### 7.1 Persiapan (sekali)

1. Di Cloudflare R2 buat bucket **privat** khusus backup (mis. `biinzzhot-backup`), terpisah dari
   bucket media. Buat token API R2 dengan izin Object Read & Write **hanya untuk bucket itu**.
2. `cp env.backup.example .env.backup`, isi `R2_BACKUP_*`, lalu `chmod 600 .env.backup`.
   Tanpa `.env.backup`, backup disimpan di `deploy/backup-lokal/` (hanya untuk uji).
3. Uji sekali: `./backup/backup.sh production`. Baris terakhir = nama dasar backup.
4. Jadwal harian (crontab user yang menjalankan Docker, `crontab -e`):

   ```
   15 3 * * * cd /opt/biinzzhot/deploy && ./backup/backup.sh production >> backup.log 2>&1
   45 3 * * * cd /opt/biinzzhot/deploy && ./backup/backup.sh staging >> backup.log 2>&1
   ```

   Waktu cron mengikuti zona VPS. Retensi otomatis: 14 harian + 8 mingguan per lingkungan
   (`KEEP_DAILY`, `KEEP_WEEKLY`). Rotasi hanya berjalan setelah unggahan baru terverifikasi.

5. Pantau `backup.log`. Backup yang gagal berhenti dengan `GAGAL: ...` dan tidak menghapus apa pun.

`deploy.sh production` juga mengambil backup otomatis sebelum menjalankan image baru (migrasi).
Bila backup gagal, deploy dibatalkan. `SKIP_BACKUP=1` hanya untuk keadaan darurat.

### 7.2 Restore

```bash
./backup/restore.sh staging <nama-dasar>              # staging
./backup/restore.sh production <nama-dasar> --yakin   # production: menimpa data nyata
BACKUP_DARI=production ./backup/restore.sh staging <nama-dasar-production>   # salin data prod ke staging
```

Nama dasar backup terlihat di dashboard R2 (bucket backup, folder `backup/<lingkungan>/`) atau di
`backup.log`.

Skrip menghentikan app, memulihkan DB dalam **satu transaksi** (gagal = DB tidak berubah),
mengganti isi volume media, lalu menjalankan app dan menunggu sehat. Selama restore situs
lingkungan itu tidak bisa diakses (Caddy menjawab 502).

### 7.3 Restore drill (wajib di W5 dan setiap kuartal)

Drill membuktikan backup benar-benar bisa dipulihkan ke DB kosong. Jalankan di **staging** yang
baru dideploy (drill menghapus volume staging):

```bash
./dc.sh staging down -v && ./deploy.sh staging <tag>
./backup/drill.sh          # backup → hapus semua data → restore ke DB kosong → cocokkan
./backup/uji-rotasi.sh     # rotasi 14+8 dan kegagalan unggah tidak menghapus backup lama
```

`drill.sh` mencocokkan jumlah baris tabel utama, login akun uji, dan hash gambar. Catat hasil
dan durasinya di LOG workstream. Drill dengan R2 sungguhan: isi `.env.backup` lalu jalankan
`./backup/backup.sh staging` dan `./backup/restore.sh staging <nama-dasar>`.

Hasil drill pertama (2026-12-16, lokal, mode folder): **lulus**, restore 17 detik.

## 8. Monitoring & alert (QA-07)

Dua lapis, keduanya gratis dan tanpa agen tambahan di server.

### 8.1 Alert error dari aplikasi

Setiap log level error (health check gagal, job gagal, error render/route yang tidak
tertangani) dikirim ke webhook chat bila `ALERT_WEBHOOK_URL` diisi di `.env.<lingkungan>`.

1. Buat webhook kanal: Discord (Pengaturan kanal → Integrasi → Webhook), Slack (Incoming
   Webhooks), Mattermost, atau Google Chat. Semua menerima format yang sama.
2. Isi `ALERT_WEBHOOK_URL=https://...` lalu deploy ulang (`./deploy.sh <lingkungan> <tag>`).
3. Uji: `./dc.sh <lingkungan> stop db`, buka `https://<domain>/api/sehat` (503), alert
   "health check gagal" masuk dalam beberapa detik. Lalu `./dc.sh <lingkungan> start db`.
   Lakukan di staging, bukan production.

Perilaku:

- Isi alert diambil dari log yang sudah disensor (password, token, email, cookie tidak ikut).
  Query string dibuang dari path.
- Error yang sama dikirim paling banyak sekali per 5 menit, total maksimal 20 alert per jam.
  Alert berikutnya mencatat jumlah yang ditahan. Detail lengkap tetap ada di `logs app`.
- Webhook mati atau ditolak tidak mengganggu situs; hanya tercatat di stderr.

### 8.2 Uptime dari luar

Alert aplikasi tidak bisa memberi tahu bila server atau VPS mati total. Pasang pemantau dari
luar (mis. UptimeRobot, Better Stack, atau Uptime Kuma di mesin lain) ke:

- `https://<domain>/api/sehat`, interval 1–5 menit, gagal bila status bukan 200.
  Endpoint ini mengecek DB, jadi DB mati juga terdeteksi.
- Kirim notifikasinya ke kanal yang sama dengan `ALERT_WEBHOOK_URL`.
