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

## 4. Rollback

1. Lihat tag sebelumnya: `tail -n 5 .riwayat-production`.
2. Jalankan `./deploy.sh production <tag-sebelumnya>`.

Migrasi DB hanya berjalan maju. Bila rilis yang di-rollback membawa migrasi baru, image lama
bisa tidak cocok dengan skema. Dalam kasus itu kembalikan juga DB dari backup sebelum deploy
(RUNBOOK bagian backup, QA-02), baru deploy tag lama.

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
