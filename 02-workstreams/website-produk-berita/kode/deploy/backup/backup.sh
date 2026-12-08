#!/usr/bin/env bash
# Backup harian database ke Cloudflare R2 (atau folder lokal untuk uji).
#
# Wajib : DATABASE_URI  (pakai URL langsung Neon, BUKAN yang berakhiran -pooler).
#         Parameter URI yang didukung: sslmode, channel_binding, connect_timeout, options, application_name
# Bucket backup WAJIB privat dan terpisah dari bucket media (token API khusus bucket itu saja).
# Mode R2 (semua harus terisi): R2_BACKUP_BUCKET, R2_BACKUP_ENDPOINT, R2_BACKUP_ACCESS_KEY_ID, R2_BACKUP_SECRET_ACCESS_KEY
# Mode lokal (uji): bila R2_BACKUP_BUCKET kosong, berkas disimpan di BACKUP_LOCAL_DIR (bawaan ./backup-lokal)
# Opsional: PG_IMAGE (bawaan postgres:17), RCLONE_IMAGE (bawaan rclone/rclone:1.76.0),
#           KEEP_DAILY (14), KEEP_WEEKLY (8)
#
# pg_dump, pg_restore, dan rclone dijalankan lewat docker agar versi klien cocok dengan Neon PG17.
set -euo pipefail

SKRIP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=uri.sh
. "$SKRIP_DIR/uri.sh"

PG_IMAGE="${PG_IMAGE:-postgres:17}"
RCLONE_IMAGE="${RCLONE_IMAGE:-rclone/rclone:1.76.0}"
KEEP_DAILY="${KEEP_DAILY:-14}"
KEEP_WEEKLY="${KEEP_WEEKLY:-8}"
BACKUP_LOCAL_DIR="${BACKUP_LOCAL_DIR:-./backup-lokal}"
R2_PREFIX="backup/db"
# Akhiran acak 8 hex opsional (nama lama tanpa akhiran tetap dikenali). Nama yang tidak bisa
# ditebak adalah lapis tambahan; perlindungan utamanya: bucket backup PRIVAT, terpisah dari media.
POLA='^biinzz-[0-9]{8}-[0-9]{4}(-[0-9a-f]{8})?\.dump$'

log() { printf '[backup %s] %s\n' "$(date +%H:%M:%S)" "$*" >&2; }
gagal() { log "GAGAL: $*"; exit 1; }

[ -n "${DATABASE_URI:-}" ] || gagal "DATABASE_URI belum diisi"
command -v docker >/dev/null || gagal "docker tidak ditemukan"
case "$KEEP_DAILY$KEEP_WEEKLY" in *[!0-9]*) gagal "KEEP_DAILY/KEEP_WEEKLY harus angka" ;; esac

MODE=lokal
if [ -n "${R2_BACKUP_BUCKET:-}" ]; then
  for v in R2_BACKUP_ENDPOINT R2_BACKUP_ACCESS_KEY_ID R2_BACKUP_SECRET_ACCESS_KEY; do
    [ -n "${!v:-}" ] || gagal "R2_BACKUP_BUCKET terisi tapi $v kosong"
  done
  MODE=r2
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
chmod 755 "$TMP"

NAMA="biinzz-$(date +%Y%m%d-%H%M)-$(od -An -N4 -tx1 /dev/urandom | tr -d ' \n').dump"

# --- penyimpanan: put / list / delete ---
rclone_r2() {
  # Rahasia lewat env tanpa nilai di argv (-e NAMA), supaya tidak tampil di `ps`.
  export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare RCLONE_S3_NO_CHECK_BUCKET=true
  export RCLONE_CONFIG_R2_ENDPOINT="$R2_BACKUP_ENDPOINT"
  export RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_BACKUP_ACCESS_KEY_ID"
  export RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$R2_BACKUP_SECRET_ACCESS_KEY"
  docker run --rm \
    -e RCLONE_CONFIG_R2_TYPE -e RCLONE_CONFIG_R2_PROVIDER -e RCLONE_S3_NO_CHECK_BUCKET \
    -e RCLONE_CONFIG_R2_ENDPOINT -e RCLONE_CONFIG_R2_ACCESS_KEY_ID -e RCLONE_CONFIG_R2_SECRET_ACCESS_KEY \
    -v "$TMP:/data:ro" \
    "$RCLONE_IMAGE" "$@" --retries 2 --low-level-retries 3 --contimeout 15s --timeout 60s
}

simpan_put() {
  if [ "$MODE" = r2 ]; then
    rclone_r2 copyto "/data/$NAMA" "r2:$R2_BACKUP_BUCKET/$R2_PREFIX/$NAMA"
  else
    mkdir -p "$BACKUP_LOCAL_DIR"
    # tulis ke nama sementara lalu rename: tidak pernah ada berkas setengah jadi yang cocok POLA
    cp "$TMP/$NAMA" "$BACKUP_LOCAL_DIR/.$NAMA.tmp"
    mv "$BACKUP_LOCAL_DIR/.$NAMA.tmp" "$BACKUP_LOCAL_DIR/$NAMA"
  fi
}

# Cetak "nama ukuran" per baris untuk berkas yang cocok POLA.
simpan_list() {
  if [ "$MODE" = r2 ]; then
    rclone_r2 lsf --format "ps" --separator " " "r2:$R2_BACKUP_BUCKET/$R2_PREFIX/"
  else
    [ -d "$BACKUP_LOCAL_DIR" ] || return 0
    find "$BACKUP_LOCAL_DIR" -maxdepth 1 -type f -name 'biinzz-*.dump' -printf '%f %s\n'
  fi
}

simpan_delete() {
  if [ "$MODE" = r2 ]; then
    rclone_r2 deletefile "r2:$R2_BACKUP_BUCKET/$R2_PREFIX/$1"
  else
    rm -f -- "$BACKUP_LOCAL_DIR/$1"
  fi
}

# --- 1. dump ---
log "dump ke $NAMA (mode $MODE)"
# URI diurai menjadi env libpq (-e NAMA tanpa nilai) agar kata sandi tidak masuk argv.
pg_dari_uri "$DATABASE_URI" || gagal "DATABASE_URI tidak bisa dibaca"
docker run --rm --network host "${PG_DOCKER_ENV[@]}" -v "$TMP:/out" "$PG_IMAGE" \
  pg_dump -Fc --no-owner --no-acl -f "/out/$NAMA" \
  || gagal "pg_dump gagal"

# --- 2. verifikasi ---
[ -s "$TMP/$NAMA" ] || gagal "berkas dump kosong"
docker run --rm -v "$TMP:/out:ro" "$PG_IMAGE" pg_restore --list "/out/$NAMA" >/dev/null \
  || gagal "pg_restore --list menolak berkas dump"
UKURAN="$(stat -c %s "$TMP/$NAMA")"
log "dump valid ($UKURAN byte)"

# --- 3. unggah + cek ukuran di tujuan ---
simpan_put || gagal "unggah ke penyimpanan gagal"
DI_TUJUAN="$(simpan_list | awk -v n="$NAMA" '$1 == n { print $2 }')" || gagal "tidak bisa membaca daftar tujuan"
[ "$DI_TUJUAN" = "$UKURAN" ] || gagal "ukuran di tujuan ($DI_TUJUAN) beda dari lokal ($UKURAN)"
log "unggah terverifikasi"

# --- 4. rotasi: hanya setelah backup baru terbukti ada ---
# Simpan: terbaru per hari untuk KEEP_DAILY hari terakhir, ditambah terbaru per minggu ISO
# untuk KEEP_WEEKLY minggu terakhir. Hanya berkas ber-POLA yang disentuh.
DAFTAR="$(simpan_list | awk '{print $1}' | grep -E "$POLA" | sort -r)" || true
declare -A hari_terlihat minggu_terlihat simpan
for f in $DAFTAR; do
  t="${f:7:8}"
  tgl="${t:0:4}-${t:4:2}-${t:6:2}"
  minggu="$(date -d "$tgl" +%G-%V)" || gagal "tanggal tidak terbaca pada $f"
  if [ -z "${hari_terlihat[$t]:-}" ]; then
    hari_terlihat[$t]=1
    if [ "${#hari_terlihat[@]}" -le "$KEEP_DAILY" ]; then simpan[$f]=1; fi
  fi
  if [ -z "${minggu_terlihat[$minggu]:-}" ]; then
    minggu_terlihat[$minggu]=1
    if [ "${#minggu_terlihat[@]}" -le "$KEEP_WEEKLY" ]; then simpan[$f]=1; fi
  fi
done
[ -n "${simpan[$NAMA]:-}" ] || gagal "rotasi akan membuang backup yang baru dibuat; dibatalkan"
for f in $DAFTAR; do
  if [ -z "${simpan[$f]:-}" ]; then
    log "hapus backup lama $f"
    simpan_delete "$f" || gagal "gagal menghapus $f"
  fi
done

log "selesai: $NAMA"
