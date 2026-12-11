# Runbook Deploy Biinzz Web

Panduan langkah demi langkah untuk deploy pertama dan operasi harian. Ditulis untuk orang yang
belum berpengalaman dengan server. Semua perintah bisa disalin; ganti nilai `<...>` dengan nilai
Anda. **Jangan pernah menaruh rahasia (kata sandi, token, kunci) di repo ini.** Repo bersifat publik.

Gambaran sistem:

```
Pengunjung -> Cloudflare (DNS, proxy, SSL) -> VPS: Caddy -> web (produksi) / web-staging
                                                        |
                              Neon (PostgreSQL)   R2 (media)   R2 bucket PRIVAT (backup)
```

Satu VPS menjalankan tiga kontainer: `caddy`, `web` (produksi), `web-staging`. Database di Neon,
media di Cloudflare R2 dan backup di bucket R2 privat yang terpisah. Image aplikasi dibangun otomatis oleh GitHub Actions dan
disimpan di GHCR (`ghcr.io/mubiinnz/biinzz-web`).

## 1. Yang perlu disiapkan

- Domain yang bisa diatur DNS-nya di Cloudflare (contoh: `contoh.example`).
- Akun: Cloudflare, Neon, Resend, GitHub (akses ke repo MuBiinnz/Biinzz-Hot), penyedia VPS.
- Laptop dengan terminal dan `ssh`.
- Catat semua nilai rahasia di pengelola kata sandi, bukan di berkas repo.

## 2. Sewa VPS dan pengerasan dasar

**Spesifikasi (desain §15):** 4 vCPU, 8 GB RAM, disk 80 GB+, Ubuntu 24.04 LTS, IPv4 publik.

Setelah VPS dibuat, penyedia memberi IP dan akses `root`. Dari laptop:

```bash
# 1. Buat kunci SSH di laptop (lewati bila sudah punya). Tekan Enter untuk semua pertanyaan
#    atau isi passphrase.
ssh-keygen -t ed25519 -C "biinzz-vps" -f ~/.ssh/biinzz_vps

# 2. Masuk sebagai root pertama kali
ssh root@<IP_VPS>
```

Di VPS (sebagai root):

```bash
# 3. Update sistem
apt update && apt upgrade -y

# 4. Buat user non-root bernama deploy
adduser --disabled-password --gecos "" deploy
usermod -aG sudo deploy
echo "deploy ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh

# 5. Pasang kunci publik laptop (isi dari ~/.ssh/biinzz_vps.pub di laptop)
echo "<ISI_KUNCI_PUBLIK>" >> /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys
```

**Jangan tutup sesi root.** Buka terminal baru di laptop dan uji: `ssh -i ~/.ssh/biinzz_vps deploy@<IP_VPS>`.
Kalau berhasil masuk, lanjut di sesi root:

```bash
# 6. Matikan login root dan login dengan kata sandi
sed -i 's/^#\?PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
systemctl restart ssh

# Pastikan pengaturannya benar-benar berlaku. Ubuntu di banyak penyedia cloud punya berkas
# tambahan di /etc/ssh/sshd_config.d/ (mis. 50-cloud-init.conf) yang bisa menimpa
# PasswordAuthentication. Kedua perintah ini harus menampilkan "no":
sshd -T | grep -iE 'passwordauthentication|permitrootlogin'
grep -ri passwordauthentication /etc/ssh/sshd_config.d/ || true
# Bila masih "yes", ubah juga berkas di sshd_config.d tadi menjadi "no", lalu: systemctl restart ssh

# 7. Firewall: hanya 22, 80, 443
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable
ufw status

# 8. Update keamanan otomatis
apt install -y unattended-upgrades
dpkg-reconfigure -plow unattended-upgrades   # pilih Yes

# 9. Zona waktu WIB (penting untuk jadwal backup, bagian 13)
timedatectl set-timezone Asia/Jakarta
```

Mulai sekarang semua perintah VPS dijalankan sebagai user `deploy`.

## 3. Instal Docker

Sebagai `deploy` di VPS:

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker deploy
exit    # keluar lalu masuk lagi agar grup docker berlaku
```

Masuk lagi, lalu cek: `docker version && docker compose version`.

Siapkan folder kerja:

```bash
sudo install -d -o deploy -g deploy /opt/biinzz
```

Folder `/opt/biinzz` wajib persis ini: workflow deploy GitHub memakainya.

## 4. Domain dan DNS di Cloudflare

1. Tambahkan domain ke Cloudflare dan arahkan nameserver di registrar sesuai petunjuk Cloudflare.
2. Di **DNS > Records**, buat record **A** (isi `<IP_VPS>`):

   | Nama      | Isi        | Proxy                                  |
   |-----------|------------|----------------------------------------|
   | `@`       | `<IP_VPS>` | **DNS only (awan abu-abu)** untuk sementara |
   | `staging` | `<IP_VPS>` | **DNS only (awan abu-abu)** untuk sementara |

   Awan dibuat abu-abu dulu agar Caddy bisa mengambil sertifikat TLS pada deploy pertama. Setelah
   situs jalan, awan diubah ke oranye di bagian 12.
3. Jika memakai origin demo terpisah, tambahkan juga `demo` (atau domain lain) dengan cara yang sama,
   dan aktifkan blok `{$DEMO_DOMAIN}` di `Caddyfile`.
4. Di **SSL/TLS > Overview**, pilih mode **Full (strict)**. (Jangan "Flexible": akan menyebabkan
   pengalihan berulang.)

## 5. Neon (database)

Staging dan produksi **wajib memakai database terpisah**. Migrasi berjalan otomatis di setiap boot
kontainer; kalau keduanya berbagi satu database, dua kontainer akan memigrasi database yang sama
bersamaan dan bisa saling merusak.

1. Buat project di <https://neon.tech>, region Singapura (`ap-southeast-1`) bila tersedia.
2. Buat dua database: satu produksi (mis. `biinzz_prod`), satu staging (mis. `biinzz_staging`).
   Boleh juga dua branch dengan database masing-masing. Pastikan **URL koneksinya berbeda**.
3. Aktifkan ekstensi `vector` di masing-masing database (SQL Editor Neon, pilih database yang benar):

   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```

4. Salin URL koneksi (`postgresql://USER:PASSWORD@HOST/DB?sslmode=require`).
   - Untuk **aplikasi** boleh URL biasa.
   - Untuk **backup** dan **restore**, pakai URL **langsung** (tanpa `-pooler` di nama host).
     `pg_dump` dan `pg_restore` tidak cocok dengan pooler.

## 6. Cloudflare R2 (media dan backup, DUA bucket terpisah)

Dump database berisi seluruh data situs (termasuk hash kata sandi dan data rekening terenkripsi).
R2 tidak punya akses privat per folder: bila satu bucket dibuka publik, semua isinya ikut terbuka,
dan nama berkas backup bisa ditebak. Karena itu backup **wajib** di bucket sendiri yang privat.

**Bucket media** (dibaca aplikasi lewat `R2_*` di `.env.prod`):

1. Cloudflare > **R2** > **Create bucket**, nama mis. `biinzz-media`.
2. **R2 > Manage API tokens > Create API token**, izin **Object Read & Write**, batasi ke bucket
   `biinzz-media` saja. Simpan `Access Key ID`, `Secret Access Key`, dan endpoint
   `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`.
3. **Tidak perlu** domain publik. Media disajikan oleh aplikasi sendiri lewat `/api/media/file/...`,
   dan variabel `R2_PUBLIC_URL` tidak dipakai (sudah dihapus dari contoh env).

   > **PERINGATAN:** jangan membuka bucket (Settings > Public access, custom domain, atau
   > `r2.dev`) untuk bucket mana pun yang berisi backup. Domain publik membuka **seluruh** isi bucket.

**Bucket backup** (dibaca `backup.sh` lewat `.env.backup`, bagian 13):

1. **Create bucket** kedua, nama mis. `biinzz-backup`. Biarkan **Public access dimatikan**
   (jangan sambungkan domain, jangan aktifkan `r2.dev`).
2. **Create API token** **baru** (bukan token media), izin **Object Read & Write**, batasi ke bucket
   `biinzz-backup` saja. Simpan `Access Key ID`, `Secret Access Key`, dan endpoint.
   Token media tidak boleh bisa membaca bucket ini, dan sebaliknya.

## 7. Turnstile dan Resend

**Turnstile** (anti bot, dipakai form daftar, laporan, brief):

1. Cloudflare > **Turnstile > Add widget**, domain `contoh.example` (+ `staging.contoh.example`).
2. Simpan **Site key** (publik) dan **Secret key** (rahasia).

**Resend** (email):

1. <https://resend.com> > **Domains > Add domain** `contoh.example`.
2. Tambahkan record DNS yang diminta Resend di Cloudflare (DNS only), tunggu status **Verified**.
3. Buat **API key**; simpan. `EMAIL_FROM` harus alamat di domain terverifikasi, mis. `noreply@contoh.example`.

## 8. GitHub: secret, Environment, dan akses image

**Secret untuk workflow deploy** (Settings > Secrets and variables > Actions):

| Secret         | Isi                                                                                    |
|----------------|----------------------------------------------------------------------------------------|
| `VPS_HOST`     | IP atau hostname VPS                                                                   |
| `VPS_USER`     | `deploy`                                                                               |
| `VPS_SSH_KEY`  | isi **kunci privat khusus GitHub Actions** (lihat di bawah), bukan kunci pribadi laptop |
| `VPS_HOST_KEY` | (opsional, disarankan) baris known_hosts VPS. Dapatkan dengan `ssh-keyscan -t ed25519 <IP_VPS>` dan cocokkan fingerprint-nya dengan yang tampil di panel penyedia VPS |

**Kunci SSH khusus deploy (disarankan).** Jangan menaruh kunci pribadi laptop (`biinzz_vps`) di
GitHub. Buat sepasang kunci baru yang hanya dipakai Actions, supaya bisa dicabut sendiri tanpa
mengganggu akses Anda. Di laptop:

```bash
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/biinzz_gha -N ""
cat ~/.ssh/biinzz_gha.pub      # kunci PUBLIK: tempel ke VPS (di bawah)
cat ~/.ssh/biinzz_gha          # kunci PRIVAT: isi secret VPS_SSH_KEY
```

Di VPS (sebagai `deploy`), tambahkan kunci publik itu ke daftar yang diizinkan:

```bash
echo "<ISI_biinzz_gha.pub>" >> ~/.ssh/authorized_keys
```

Untuk mencabut akses Actions, hapus baris kunci itu dari `~/.ssh/authorized_keys`.

Workflow memakai **GitHub Environments** `staging` dan `produksi`. Environment dibuat otomatis
saat run pertama, tetapi lebih baik dibuat sendiri (Settings > Environments > New environment).
Untuk `produksi`, aktifkan **Required reviewers** supaya deploy produksi butuh persetujuan.
Secret di atas bisa diisi di tingkat repo (berlaku untuk keduanya) atau per Environment.

**Akses image (GHCR).** Image baru dari GitHub Actions bersifat privat. Pilih salah satu:

- **A (paling mudah):** setelah image pertama terbit, buka
  <https://github.com/MuBiinnz?tab=packages> (atau foto profil > Your profile > Packages) > `biinzz-web` >
  **Package settings > Change visibility > Public**. Cukup sekali.
- **B:** biarkan privat dan di VPS jalankan sekali `docker login ghcr.io -u <USER_GITHUB>` dengan
  Personal Access Token berizin `read:packages` sebagai kata sandi.

## 9. Pasang berkas di VPS dan isi env

Dari laptop, di folder repo:

```bash
scp -i ~/.ssh/biinzz_vps -r 02-workstreams/website-produk-berita/kode/deploy/. deploy@<IP_VPS>:/opt/biinzz/
```

> **Peringatan: menyalin ulang menimpa berkas di VPS.** `scp` di atas menimpa `Caddyfile`,
> `docker-compose.prod.yml`, skrip backup, dan berkas contoh dengan versi repo. Berkas yang aman
> (tidak ada di repo, jadi tidak tertimpa): `.env.prod`, `.env.staging`, `.env.backup`, folder
> `caddy-lokal/` (pengaturan Cloudflare/`trusted_proxies`, bagian 12), dan `TAG`. Jangan mengedit
> `Caddyfile` atau `docker-compose.prod.yml` langsung di VPS; simpan perubahan khusus VPS di
> `caddy-lokal/`. Setelah menyalin ulang, jalankan `up -d` lagi agar perubahan berlaku.

Di VPS:

```bash
cd /opt/biinzz
mkdir -p caddy-lokal    # tempat pengaturan Caddy khusus VPS (bagian 12)
cp env.prod.example .env.prod
cp env.staging.example .env.staging
nano .env.prod          # isi semua nilai (lihat tabel di bawah)
nano .env.staging
chmod 600 .env.prod .env.staging
```

Variabel yang diperiksa aplikasi saat boot. Kalau ada yang salah, kontainer **menolak jalan** dan
log menyebut semua masalahnya sekaligus:

| Variabel                | Aturan                                                                                  |
|-------------------------|-----------------------------------------------------------------------------------------|
| `DATABASE_URI`          | wajib; URL Neon database produksi (staging: database lain)                              |
| `PAYLOAD_SECRET`        | wajib; string acak panjang: `openssl rand -base64 48`                                   |
| `PAYOUT_ENCRYPTION_KEY` | wajib; **base64 dari tepat 32 byte**: `openssl rand -base64 32`. Simpan salinannya; kalau hilang, data rekening terenkripsi tidak bisa dibaca |
| `WA_ADMIN`              | wajib; nomor WhatsApp admin format `62812...`                                           |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | wajib; dari bagian 7                                       |
| `SITE_URL`              | wajib; **https**, bukan localhost, **origin saja** (tanpa path/query), mis. `https://contoh.example` |
| `DEMO_ORIGIN`           | wajib; **https** dan **beda origin** dari `SITE_URL`, mis. `https://demo.contoh.example` |
| `DOMAIN`                | dibaca Caddy; tanpa `https://`, mis. `contoh.example` (staging otomatis `staging.<DOMAIN>`) |
| `RESEND_API_KEY`        | disarankan; kosong = email tidak terkirim (hanya peringatan)                            |
| `R2_*`                  | disarankan; bucket **media**; kosong = media disimpan di disk VPS (hanya peringatan). Backup memakai `R2_BACKUP_*` di `.env.backup` (bagian 13), bukan di sini |

`SITE_URL` dan `TURNSTILE_SITE_KEY` dibaca saat **runtime**, jadi mengubahnya cukup dengan
mengedit `.env.prod` lalu `up -d` ulang; image tidak perlu dibangun ulang.

`.env.staging` berbeda dari produksi pada: `SITE_URL=https://staging.<domain>`, `DATABASE_URI`
sendiri, `DEMO_ORIGIN` sendiri (lihat `env.staging.example`).

Kunci acak dibuat di laptop atau VPS, bukan dibagikan lewat chat.

## 10. Deploy pertama

Pastikan image sudah ada di GHCR (workflow `image-website` jalan setelah merge ke `main`; cek di
tab Packages) dan akses image sudah diatur (bagian 8). Lalu di VPS:

```bash
cd /opt/biinzz
# pilih tag. Untuk pertama kali pakai sha tertentu agar jelas versinya: sha-<7 huruf commit>
export TAG=sha-<7_HURUF_COMMIT>
docker compose -f docker-compose.prod.yml --env-file .env.prod pull
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
docker compose -f docker-compose.prod.yml --env-file .env.prod ps
echo "web=$TAG staging=$TAG" > /opt/biinzz/TAG     # catatan versi yang sedang jalan (lihat bagian 14)
```

Pada boot pertama aplikasi menjalankan migrasi otomatis; tunggu 1-2 menit sampai `ps` menunjukkan
`healthy` untuk `web` dan `web-staging`. Bila ada yang `Restarting`/`unhealthy`:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod logs --tail=100 web
```

Kesalahan env atau migrasi tampil di situ. Perbaiki `.env.prod`, lalu jalankan ulang **semua**
layanan (supaya `caddy` ikut dibuat; `up -d web` saja tidak membuat `caddy`):

```bash
TAG=$TAG docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
```

**Staging yang rusak tidak boleh menjatuhkan produksi.** `caddy` hanya menunggu `web` (produksi)
sehat; `web-staging` tidak ditunggu. Bila `.env.staging` salah, hanya `staging.<domain>` yang
menjawab 502 (atau `web-staging` restart terus), sedangkan `https://<domain>` tetap jalan. Cek
dan perbaiki staging terpisah: `logs --tail=100 web-staging`.

Cek dari laptop:

```bash
curl -i https://<domain>/api/sehat          # harus 200
curl -i https://staging.<domain>/api/sehat  # harus 200
```

Jika Caddy gagal mengambil sertifikat: pastikan DNS sudah mengarah ke VPS, awan masih abu-abu,
dan port 80/443 terbuka. Lihat `docker compose ... logs caddy`.

## 11. Buat admin pertama SEGERA

Halaman pendaftaran publik `/daftar` **sengaja tertutup** ("Pendaftaran belum dibuka") selama belum
ada satu pun pengguna. Alasannya: pengguna pertama otomatis menjadi **admin**, dan pendaftaran
publik tidak boleh memicunya. Artinya siapa pun yang pertama membuat akun lewat `/admin` menjadi
admin. Jadi:

1. Segera setelah deploy pertama (sebelum alamat dibagikan), buka `https://<domain>/admin`.
2. Isi formulir **Create first user** dengan email dan kata sandi kuat (>= 12 karakter) milik Anda sendiri. Email ini bebas; `ADMIN_EMAIL` di `.env.prod` hanya alamat penerima notifikasi pendaftar baru, bukan akun admin.
3. Ulangi untuk staging: `https://staging.<domain>/admin`.
4. Setelah itu `/daftar` terbuka untuk kontributor, dan akun baru berstatus menunggu persetujuan admin.

> Catatan: `Caddyfile` membatasi badan permintaan 16 MB (`request_body max_size`) karena unggahan model 3D bisa sampai 15 MB; naikkan bersama batas unggah Payload bila perlu. Badan di atas 16 MB langsung dijawab Caddy dengan 413 polos (tanpa pesan Bahasa Indonesia); pesan "Ukuran berkas maksimal 15 MB." hanya muncul untuk berkas 15-16 MB.

## 12. Kunci Cloudflare ke depan Caddy (setelah situs jalan)

Lakukan setelah bagian 10 dan 11 berhasil.

1. **Proksikan DNS:** di Cloudflare ubah record `@` dan `staging` ke awan **oranye (Proxied)**. Pastikan
   SSL/TLS mode tetap **Full (strict)**. Cek `https://<domain>/api/sehat` masih 200.
2. **Batasi port 80/443 hanya untuk IP Cloudflare** (agar tak ada yang menembus Cloudflare langsung ke
   IP VPS). Lakukan **setelah** sertifikat terbit dan awan sudah oranye; bila dilakukan saat awan
   abu-abu, pengambilan sertifikat gagal.

   **Penting: `ufw` TIDAK bisa melakukan ini.** Port yang dipublikasikan Docker (80/443 milik Caddy)
   dipasang Docker langsung di iptables, melewati `ufw`. Jadi `ufw allow from <IP Cloudflare> ...`
   atau `ufw delete allow 80` tidak berpengaruh pada Caddy. Aturan yang benar ditaruh di rantai
   `DOCKER-USER`, yaitu rantai yang disediakan Docker untuk aturan pemakai dan diperiksa lebih dulu.
   Skrip `cf-firewall.sh` (sudah ikut ter-scp ke `/opt/biinzz`) memasangnya: lalu lintas masuk ke
   port 80/443 dari luar hanya diizinkan dari IP Cloudflare, sisanya dibuang. Lalu lintas keluar
   dari kontainer (ke Neon, R2) tidak terpengaruh.

   ```bash
   sudo install -m 755 /opt/biinzz/cf-firewall.sh /usr/local/sbin/biinzz-cf-firewall.sh
   sudo tee /etc/systemd/system/biinzz-cf-firewall.service >/dev/null <<'UNIT'
   [Unit]
   Description=Batasi 80/443 Docker ke IP Cloudflare
   After=docker.service network-online.target
   Wants=network-online.target
   PartOf=docker.service

   [Service]
   Type=oneshot
   RemainAfterExit=yes
   ExecStart=/usr/local/sbin/biinzz-cf-firewall.sh
   # Bila gagal mengambil daftar IP Cloudflare (mis. jaringan belum siap saat boot), coba lagi.
   Restart=on-failure
   RestartSec=30

   [Install]
   WantedBy=multi-user.target docker.service
   UNIT
   sudo systemctl daemon-reload
   sudo systemctl enable --now biinzz-cf-firewall.service
   sudo systemctl status biinzz-cf-firewall.service --no-pager
   sudo iptables -S DOCKER-USER
   ```

   Unit systemd ini membuat aturan dipasang ulang otomatis setiap VPS boot atau Docker restart,
   jadi tetap berlaku tanpa `iptables-persistent`. Uji dari laptop (bukan dari VPS):

   ```bash
   curl -m 8 -sS -o /dev/null -w "%{http_code}\n" http://<IP_VPS>/   # harus timeout (kode 000)
   curl -sS -o /dev/null -w "%{http_code}\n" https://<domain>/api/sehat   # harus 200 (lewat Cloudflare)
   ```

   Skrip mengambil daftar IP Cloudflare lebih dulu dan baru menyentuh iptables bila daftarnya
   berhasil didapat (aturan lalu dipasang sekaligus lewat `iptables-restore`). Jadi kegagalan
   jaringan tidak pernah meninggalkan rantai kosong; selama unit belum berhasil, aturan lama
   (atau tidak ada aturan, saat boot pertama) tetap berlaku: cek `systemctl status` setelah boot.

   Daftar IP Cloudflare diambil saat skrip jalan. Untuk memperbaruinya (cek tiap beberapa bulan):
   `sudo systemctl restart biinzz-cf-firewall.service`. Jangan tutup port 22 (itu urusan `ufw`,
   dan tidak diubah di sini).

   **Jalur IPv6.** Skrip hanya mengatur IPv4. Bila port dipublikasikan tanpa menyebut alamat, Docker
   (lewat `docker-proxy`) ikut mendengarkan di `[::]` (IPv6), dan jalur itu tidak melewati
   `DOCKER-USER`, sehingga orang bisa memintas Cloudflare lewat IPv6 server. Karena itu
   `docker-compose.prod.yml` sengaja mengikat `0.0.0.0:80`, `0.0.0.0:443` (tcp dan udp), yaitu
   IPv4 saja. Setelah `up -d`, buktikan tidak ada yang mendengarkan di IPv6:

   ```bash
   sudo ss -ltnp | grep -E ':(80|443)\b'      # hanya boleh ada 0.0.0.0:80 dan 0.0.0.0:443, tanpa [::]
   IP6=$(ip -6 addr show scope global | awk '/inet6/ {print $2; exit}' | cut -d/ -f1)
   [ -n "$IP6" ] && curl -6 -m 8 -sS -o /dev/null -w "%{http_code}\n" "http://[$IP6]/"   # harus gagal (kode 000)
   ```

   Aturan `ufw allow 80/tcp` dan `443` (bagian 2) juga membuka versi IPv6 (`80/tcp (v6)`), tetapi
   itu tidak berbahaya selama tidak ada proses yang mendengarkan di IPv6 (hasil `ss` di atas).
   Bila ingin lebih rapat, hapus baris v6-nya setelah mengecek `sudo ufw status numbered`.
   Jangan membuat record AAAA ke VPS dan jangan mengaktifkan IPv6 di Docker. Bila suatu saat
   perlu IPv6, aturan serupa harus dibuat dengan `ip6tables` di rantai `DOCKER-USER`. Alternatif tanpa iptables: Cloudflare Tunnel (cloudflared),
   yang membuat port 80/443 tidak perlu dibuka sama sekali.
3. **IP pengunjung yang benar.** Aplikasi memakai header `X-Forwarded-For` sebagai `remoteip`
   Turnstile dan untuk pembatasan per IP. `Caddyfile` menimpa header itu dengan `{client_ip}`
   (bukan menambahkan ke kiriman klien, jadi tidak bisa dipalsukan). Tanpa pengaturan di bawah,
   `{client_ip}` hanyalah IP Cloudflare; dengan pengaturan ini ia menjadi IP pengunjung asli
   (dari `CF-Connecting-IP`, hanya dipercaya bila datang dari IP Cloudflare).

   Pengaturan ini ditaruh di berkas **khusus VPS** `caddy-lokal/cloudflare.caddy`, bukan di
   `Caddyfile`, supaya tidak hilang saat berkas deploy disalin ulang (bagian 9). Daftar IP
   terbaru ada di <https://www.cloudflare.com/ips-v4> dan <https://www.cloudflare.com/ips-v6>;
   tempel semuanya (dipisah spasi) pada baris `trusted_proxies static`:

   ```bash
   cd /opt/biinzz
   mkdir -p caddy-lokal
   cat > caddy-lokal/cloudflare.caddy <<'CADDY'
   servers {
       trusted_proxies static 173.245.48.0/20 103.21.244.0/22 103.22.200.0/22 103.31.4.0/22 141.101.64.0/18 108.162.192.0/18 190.93.240.0/20 188.114.96.0/20 197.234.240.0/22 198.41.128.0/17 162.158.0.0/15 104.16.0.0/13 104.24.0.0/14 172.64.0.0/13 131.0.72.0/22 2400:cb00::/32 2606:4700::/32 2803:f800::/32 2405:b500::/32 2405:8100::/32 2a06:98c0::/29 2c0f:f248::/32
       client_ip_headers CF-Connecting-IP
   }
   CADDY
   docker compose -f docker-compose.prod.yml --env-file .env.prod restart caddy
   docker compose -f docker-compose.prod.yml --env-file .env.prod logs --tail=20 caddy
   ```

   Perbarui daftar IP itu tiap beberapa bulan (edit berkasnya, lalu `restart caddy`). Berkas ini
   hanya ada di VPS; setelah `scp` ulang (bagian 9) cukup `up -d`, tidak perlu mengeditnya lagi.

## 13. Backup harian ke R2

`deploy/backup/backup.sh` membuat dump `biinzz-<YYYYMMDD-HHMM>-<acak>.dump`, memverifikasinya, mengunggah
ke `r2:<bucket_backup>/backup/db/`, memastikan ukuran di R2 sama, baru kemudian merotasi: **14 backup
harian + 8 mingguan** disimpan, sisanya dihapus. Gagal di langkah mana pun = keluar dengan kode
bukan 0, backup lama tidak disentuh, dan berkas sementara selalu dihapus. Skrip memakai docker
(`postgres:17`, `rclone/rclone`), jadi tidak perlu memasang apa pun selain Docker.

Backup masuk ke **bucket privat terpisah** (`R2_BACKUP_*`, bagian 6), dengan token API sendiri yang
hanya berlaku untuk bucket itu. Jangan memakai bucket atau kunci media, dan jangan pernah membuka
bucket backup untuk publik. Nama dump memuat akhiran acak 8 karakter
(`biinzz-<YYYYMMDD-HHMM>-<acak>.dump`) sebagai lapis tambahan; perlindungan utamanya tetap bucket privat.

Buat berkas env khusus backup (jangan pakai `.env.prod`, supaya hanya variabel perlu yang terbaca).
Berkas ini dibaca oleh **shell** (`. ./.env.backup`), bukan oleh Docker, jadi **setiap nilai wajib
diapit tanda kutip tunggal** `'...'`. Tanpa kutip, karakter seperti `&` (ada di URL Neon:
`?sslmode=require&channel_binding=require`), `$`, `#`, atau spasi pada kata sandi merusak perintah
atau memotong nilainya. Bila kata sandi memuat tanda kutip tunggal, ganti ia dengan `'\''`.

```bash
cd /opt/biinzz
cat > .env.backup <<'ENV'
DATABASE_URI='postgresql://USER:PASSWORD@HOST-LANGSUNG/biinzz_prod?sslmode=require&channel_binding=require'
R2_BACKUP_BUCKET='<bucket_backup_privat>'
R2_BACKUP_ENDPOINT='https://<ACCOUNT_ID>.r2.cloudflarestorage.com'
R2_BACKUP_ACCESS_KEY_ID='<kunci_token_backup>'
R2_BACKUP_SECRET_ACCESS_KEY='<rahasia_token_backup>'
ENV
chmod 600 .env.backup
chmod +x backup/backup.sh backup/restore.sh
```

Coba sekali dengan tangan; harus berakhir `selesai:` dan kode keluar 0:

```bash
cd /opt/biinzz && ( set -a; . ./.env.backup; set +a; ./backup/backup.sh ); echo "kode keluar: $?"
```

Jadwalkan jam **02:00 WIB**. Zona waktu VPS sudah `Asia/Jakarta` (bagian 2, langkah 9), jadi:

```bash
crontab -e
# tambahkan satu baris:
0 2 * * * cd /opt/biinzz && ( set -a; . ./.env.backup; set +a; ./backup/backup.sh ) >> /home/deploy/biinzz-backup.log 2>&1
```

Bila zona waktu VPS tetap UTC, pakai `0 19 * * *` (19:00 UTC = 02:00 WIB). Cek zona waktu dengan `timedatectl`.

Tanda kurung `( ... )` menjalankan perintah di subshell, jadi rahasia dari `.env.backup` tidak tertinggal di sesi terminal Anda. `r2.sh` adalah pembungkus rclone yang meneruskan kunci R2 lewat environment (tidak tampil di daftar proses).

Cek berkala (mis. tiap minggu): `tail -n 20 /home/deploy/biinzz-backup.log` dan daftar di R2:

```bash
cd /opt/biinzz && ( set -a; . ./.env.backup; set +a; ./backup/r2.sh lsl "r2:$R2_BACKUP_BUCKET/backup/db/" )
```

**Checklist setelah backup pertama berhasil: pastikan dump TIDAK bisa diunduh publik.** Ambil nama
berkas dari daftar di atas, lalu coba dari laptop (tanpa kunci apa pun):

```bash
curl -s -o /dev/null -w "%{http_code}\n" "https://<ACCOUNT_ID>.r2.cloudflarestorage.com/<bucket_backup>/backup/db/<berkas>.dump"
```

Hasil harus `403` atau `404` (bukan `200`). Di Cloudflare > R2 > bucket backup > **Settings**, pastikan
**Public Development URL (r2.dev)** dan **Custom Domains** sama-sama kosong/Disabled. Bila `200`:
segera matikan akses publik, putar (ganti) token backup, dan anggap isi dump sudah bocor
(ganti `PAYLOAD_SECRET` dan kata sandi pengguna).

Disarankan juga memantau dengan layanan gratis seperti healthchecks.io (tambahkan `&& curl -fsS <URL_PING>` di akhir baris cron) agar tahu bila backup berhenti.

## 14. Operasi harian

### Cek kesehatan

```bash
curl -fsS https://<domain>/api/sehat && echo OK
cd /opt/biinzz && docker compose -f docker-compose.prod.yml --env-file .env.prod ps
docker compose -f docker-compose.prod.yml --env-file .env.prod logs --tail=50 web
docker compose -f docker-compose.prod.yml --env-file .env.prod logs --tail=50 caddy
```

Daftar periksa: `caddy`, `web`, dan `web-staging` berstatus `Up`; `web` dan `web-staging` `healthy`.
`web-staging` yang bermasalah tidak mempengaruhi `caddy` maupun produksi (bagian 10).

### Deploy versi baru

Dari GitHub: **Actions > deploy-website > Run workflow**, pilih `lingkungan` (`staging` dulu, lalu
`produksi`) dan `tag` (mis. `sha-abc1234`). Workflow masuk ke VPS lewat SSH, `pull` lalu `up -d`
hanya untuk layanan itu. Cek `/api/sehat` sesudahnya. Workflow tidak menulis `/opt/biinzz/TAG`; perbarui sendiri (format di bawah) bila ingin catatan di VPS.

### Mencatat tag yang sedang jalan

`docker-compose.prod.yml` memakai `${TAG:-main}`. Kalau `up -d` dijalankan tanpa `TAG=`, kontainer
**diam-diam pindah ke `:main`**. Aturan aman:

- **Selalu** sertakan `TAG=` dan **selalu sebut nama layanan** pada perintah manual:
  `TAG=sha-abc1234 docker compose -f docker-compose.prod.yml --env-file .env.prod up -d web`.
- Jangan jalankan `up -d` tanpa nama layanan kecuali `TAG` sudah diekspor.
- Sumber kebenaran tag yang sedang jalan:
  `docker compose -f docker-compose.prod.yml --env-file .env.prod ps --format '{{.Service}} {{.Image}}'`.
- Catat juga di `/opt/biinzz/TAG` setiap deploy manual (`echo "web=sha-abc1234 staging=sha-abc1234" > /opt/biinzz/TAG`).
  Workflow GitHub tidak menulis berkas ini; catatan tag terpercaya ada di riwayat run workflow.

### Rollback ke tag sebelumnya

Lihat tag lama di tab Packages GitHub (`sha-...`) atau riwayat run workflow. Lalu salah satu:

- Dari GitHub: **Run workflow** dengan `tag` lama.
- Atau di VPS:

  ```bash
  cd /opt/biinzz
  TAG=sha-<TAG_LAMA> docker compose -f docker-compose.prod.yml --env-file .env.prod pull web
  TAG=sha-<TAG_LAMA> docker compose -f docker-compose.prod.yml --env-file .env.prod up -d web
  curl -fsS https://<domain>/api/sehat && echo OK
  ```

Rollback kode tidak mengembalikan database. Jika versi baru sudah menjalankan migrasi yang
mengubah skema, versi lama mungkin tidak cocok: dalam kasus itu pulihkan database dari backup
(di bawah) atau maju ke perbaikan, bukan sekadar mundur.

### Restore dari backup

Restore **menimpa data**. Latih dulu ke database kosong sebelum menyentuh produksi.

1. Unduh backup dari bucket backup (ganti nama berkas sesuai daftar di bagian 13):

   ```bash
   cd /opt/biinzz && mkdir -p pulih
   ( set -a; . ./.env.backup; set +a
     R2_DIR_LOKAL="$PWD/pulih" ./backup/r2.sh copyto "r2:$R2_BACKUP_BUCKET/backup/db/<NAMA_BERKAS>.dump" /data/pulih.dump )
   ```

2. Latihan ke database kosong (buat database baru di Neon, aktifkan `vector`):

   ```bash
   ./backup/restore.sh pulih/pulih.dump
   # skrip menanyakan URI tujuan (ketikan tidak ditampilkan). Tempel, mis.:
   # postgresql://USER:PASSWORD@HOST/DB_LATIHAN?sslmode=require&channel_binding=require
   ```

   **Pakai URL langsung (direct) Neon, bukan yang berakhiran `-pooler`**, sama seperti backup
   (bagian 5). `pg_restore` lewat pooler bisa gagal atau memulihkan sebagian.

   Karena host Neon dianggap produksi, skrip meminta `--yakin` juga di sini; itu normal. URI tujuan sengaja tidak diberikan sebagai argumen perintah (argumen terlihat oleh semua user lewat `ps` dan tersimpan di riwayat shell); skrip membacanya dari prompt tersembunyi atau dari variabel env `TUJUAN_URI`.
3. Pemulihan produksi sungguhan (hentikan aplikasi dulu agar tidak ada tulisan baru):

   ```bash
   docker compose -f docker-compose.prod.yml --env-file .env.prod stop web
   ./backup/restore.sh --yakin --timpa pulih/pulih.dump    # tempel URI produksi LANGSUNG (bukan -pooler) saat ditanya
   TAG=sha-<TAG_YANG_SEDANG_JALAN> docker compose -f docker-compose.prod.yml --env-file .env.prod up -d web
   rm -rf pulih
   ```

**Cara skrip menilai "produksi":** tujuan dianggap produksi bila host+port+nama database sama dengan
`DATABASE_URI` di `deploy/.env.prod` (atau variabel env `DATABASE_URI`), **atau** host mengandung
`neon.tech` (jadi staging di Neon juga perlu `--yakin`). Tanpa `--yakin`, skrip berhenti sebelum
menyentuh database. Opsi `--timpa` menghapus objek yang ada sebelum memulihkan; tanpanya, tujuan
harus kosong.

Latihan restore ke database kosong sebaiknya dilakukan tiap beberapa bulan; backup yang tidak pernah
dicoba dipulihkan belum bisa dipercaya.

## 15. Masalah umum

| Gejala | Penyebab biasa | Tindakan |
|--------|----------------|----------|
| `staging.<domain>` 502 tetapi situs utama normal | `web-staging` rusak (biasanya `.env.staging`) | `logs --tail=100 web-staging`; produksi tidak terpengaruh |
| Kontainer `web` restart terus | variabel env salah, atau migrasi gagal | `logs --tail=100 web`, perbaiki `.env.prod` |
| `pull` ditolak (`denied`) | image GHCR masih privat | bagian 8, opsi A atau B |
| Caddy gagal sertifikat | awan Cloudflare oranye/firewall terlalu dini, atau DNS belum benar | bagian 4 dan 12 |
| Turnstile gagal untuk semua orang | `TURNSTILE_SECRET_KEY` salah, atau IP pengunjung salah | cek kunci; aktifkan `trusted_proxies` (bagian 12) |
| `/daftar` bilang "belum dibuka" | belum ada pengguna | bagian 11 |
| Backup gagal | URL pooler, kunci `R2_BACKUP_*` salah, bucket salah | baca `~/biinzz-backup.log` |

Uji lokal backup/restore: `bash deploy/backup/uji-lokal.sh` (butuh Docker dan Postgres dev di port 54329).
