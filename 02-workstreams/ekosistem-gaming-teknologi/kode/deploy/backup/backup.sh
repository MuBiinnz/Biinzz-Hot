#!/usr/bin/env bash
# Backup satu lingkungan: database + media (QA-02, TDD §11.5).
#
#   ./backup/backup.sh <staging|production>
#
# Hasil satu backup = dua berkas dengan nama dasar sama:
#   biinzzhot-<lingkungan>-<YYYYMMDD>-<HHMM>-<8hex>.dump        (pg_dump -Fc)
#   biinzzhot-<lingkungan>-<YYYYMMDD>-<HHMM>-<8hex>.media.tar.gz (isi volume media)
#
# Tujuan:
#   - R2 (bucket PRIVAT khusus backup, bukan bucket media) bila .env.backup berisi
#     R2_BACKUP_BUCKET, R2_BACKUP_ENDPOINT, R2_BACKUP_ACCESS_KEY_ID, R2_BACKUP_SECRET_ACCESS_KEY;
#   - selain itu folder lokal BACKUP_LOCAL_DIR (bawaan ./backup-lokal), untuk uji/drill.
# Rotasi setelah unggahan terverifikasi: simpan backup terbaru per hari untuk KEEP_DAILY (14) hari
# dan terbaru per minggu ISO untuk KEEP_WEEKLY (8) minggu. Berkas lain di folder tujuan tidak disentuh.
set -euo pipefail
DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DEPLOY_DIR"

log() { printf '[backup %s] %s\n' "$(date +%H:%M:%S)" "$*" >&2; }
gagal() { log "GAGAL: $*"; exit 1; }

LINGKUNGAN="${1:-}"
case "$LINGKUNGAN" in staging | production) ;; *) gagal "lingkungan harus staging atau production" ;; esac
[ -f .env.backup ] && { set -a; . ./.env.backup; set +a; }
RCLONE_IMAGE="${RCLONE_IMAGE:-rclone/rclone:1.76.0}"
KEEP_DAILY="${KEEP_DAILY:-14}"
KEEP_WEEKLY="${KEEP_WEEKLY:-8}"
BACKUP_LOCAL_DIR="${BACKUP_LOCAL_DIR:-./backup-lokal}"
case "$KEEP_DAILY$KEEP_WEEKLY" in *[!0-9]*) gagal "KEEP_DAILY/KEEP_WEEKLY harus angka" ;; esac

MODE=lokal
if [ -n "${R2_BACKUP_BUCKET:-}" ]; then
  for v in R2_BACKUP_ENDPOINT R2_BACKUP_ACCESS_KEY_ID R2_BACKUP_SECRET_ACCESS_KEY; do
    [ -n "${!v:-}" ] || gagal "R2_BACKUP_BUCKET terisi tapi $v kosong"
  done
  MODE=r2
fi
PREFIX="backup/$LINGKUNGAN"
POLA="^biinzzhot-$LINGKUNGAN-[0-9]{8}-[0-9]{4}-[0-9a-f]{8}\\.(dump|media\\.tar\\.gz)\$"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
chmod 755 "$TMP"
DASAR="biinzzhot-$LINGKUNGAN-$(date -u +%Y%m%d-%H%M)-$(od -An -N4 -tx1 /dev/urandom | tr -d ' \n')"

# --- penyimpanan ---
rclone_r2() {
  # Rahasia lewat env (-e NAMA tanpa nilai), tidak lewat argv, agar tidak tampil di `ps`.
  export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare RCLONE_S3_NO_CHECK_BUCKET=true
  export RCLONE_CONFIG_R2_ENDPOINT="$R2_BACKUP_ENDPOINT"
  export RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_BACKUP_ACCESS_KEY_ID"
  export RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$R2_BACKUP_SECRET_ACCESS_KEY"
  docker run --rm \
    -e RCLONE_CONFIG_R2_TYPE -e RCLONE_CONFIG_R2_PROVIDER -e RCLONE_S3_NO_CHECK_BUCKET \
    -e RCLONE_CONFIG_R2_ENDPOINT -e RCLONE_CONFIG_R2_ACCESS_KEY_ID -e RCLONE_CONFIG_R2_SECRET_ACCESS_KEY \
    -v "$TMP:/data:ro" "$RCLONE_IMAGE" "$@" --retries 2 --low-level-retries 3 --contimeout 15s --timeout 120s
}
simpan_put() { # <nama>
  if [ "$MODE" = r2 ]; then
    rclone_r2 copyto "/data/$1" "r2:$R2_BACKUP_BUCKET/$PREFIX/$1"
  else
    mkdir -p "$BACKUP_LOCAL_DIR"
    # Tulis ke nama sementara lalu rename: tidak pernah ada berkas setengah jadi yang cocok POLA.
    cp "$TMP/$1" "$BACKUP_LOCAL_DIR/.$1.tmp" && mv "$BACKUP_LOCAL_DIR/.$1.tmp" "$BACKUP_LOCAL_DIR/$1"
  fi
}
simpan_list() { # cetak "nama ukuran"
  if [ "$MODE" = r2 ]; then
    rclone_r2 lsf --format "ps" --separator " " "r2:$R2_BACKUP_BUCKET/$PREFIX/"
  else
    [ -d "$BACKUP_LOCAL_DIR" ] || return 0
    find "$BACKUP_LOCAL_DIR" -maxdepth 1 -type f -name "biinzzhot-$LINGKUNGAN-*" -printf '%f %s\n'
  fi
}
simpan_delete() { # <nama>
  if [ "$MODE" = r2 ]; then
    rclone_r2 deletefile "r2:$R2_BACKUP_BUCKET/$PREFIX/$1"
  else
    rm -f -- "$BACKUP_LOCAL_DIR/$1"
  fi
}

# --- 1. dump database (di dalam container DB: versi klien selalu cocok) ---
[ -n "$(./dc.sh "$LINGKUNGAN" ps -q db)" ] || gagal "container DB $LINGKUNGAN tidak berjalan"
log "dump database ke $DASAR.dump (mode $MODE)"
./dc.sh "$LINGKUNGAN" exec -T db pg_dump -U biinzz -d biinzzhot -Fc --no-owner --no-acl \
  >"$TMP/$DASAR.dump" || gagal "pg_dump gagal"
[ -s "$TMP/$DASAR.dump" ] || gagal "berkas dump kosong"
./dc.sh "$LINGKUNGAN" exec -T db pg_restore --list <"$TMP/$DASAR.dump" >/dev/null ||
  gagal "pg_restore --list menolak berkas dump"

# --- 2. arsip media (volume app) ---
log "arsip media ke $DASAR.media.tar.gz"
[ -n "$(./dc.sh "$LINGKUNGAN" ps -q app)" ] || gagal "container app $LINGKUNGAN tidak berjalan"
./dc.sh "$LINGKUNGAN" exec -T app tar -C /app/media -czf - . >"$TMP/$DASAR.media.tar.gz" ||
  gagal "arsip media gagal"
tar -tzf "$TMP/$DASAR.media.tar.gz" >/dev/null || gagal "arsip media rusak"

# --- 3. unggah + cek ukuran di tujuan ---
for f in "$DASAR.dump" "$DASAR.media.tar.gz"; do
  simpan_put "$f" || gagal "unggah $f gagal"
done
DAFTAR_TUJUAN="$(simpan_list)" || gagal "tidak bisa membaca daftar tujuan"
for f in "$DASAR.dump" "$DASAR.media.tar.gz"; do
  di_tujuan="$(awk -v n="$f" '$1 == n { print $2 }' <<<"$DAFTAR_TUJUAN")"
  [ "$di_tujuan" = "$(stat -c %s "$TMP/$f")" ] || gagal "ukuran $f di tujuan beda dari lokal"
done
log "unggah terverifikasi ($(stat -c %s "$TMP/$DASAR.dump") + $(stat -c %s "$TMP/$DASAR.media.tar.gz") byte)"

# --- 4. rotasi: hanya setelah backup baru terbukti ada ---
DASAR_ADA="$(awk '{print $1}' <<<"$DAFTAR_TUJUAN" | grep -E "$POLA" | sed -E 's/\.(dump|media\.tar\.gz)$//' | sort -ru)" || true
declare -A hari_ada minggu_ada simpan
for d in $DASAR_ADA; do
  t="$(sed -E "s/^biinzzhot-$LINGKUNGAN-([0-9]{8})-.*/\\1/" <<<"$d")"
  minggu="$(date -d "${t:0:4}-${t:4:2}-${t:6:2}" +%G-%V)" || gagal "tanggal tidak terbaca pada $d"
  if [ -z "${hari_ada[$t]:-}" ]; then
    hari_ada[$t]=1
    [ "${#hari_ada[@]}" -le "$KEEP_DAILY" ] && simpan[$d]=1
  fi
  if [ -z "${minggu_ada[$minggu]:-}" ]; then
    minggu_ada[$minggu]=1
    [ "${#minggu_ada[@]}" -le "$KEEP_WEEKLY" ] && simpan[$d]=1
  fi
done
[ -n "${simpan[$DASAR]:-}" ] || gagal "rotasi akan membuang backup yang baru dibuat; dibatalkan"
for d in $DASAR_ADA; do
  if [ -z "${simpan[$d]:-}" ]; then
    log "hapus backup lama $d"
    for f in "$d.dump" "$d.media.tar.gz"; do
      if grep -qx "$f" <<<"$(awk '{print $1}' <<<"$DAFTAR_TUJUAN")"; then
        simpan_delete "$f" || gagal "gagal menghapus $f"
      fi
    done
  fi
done

log "selesai: $DASAR"
printf '%s\n' "$DASAR"
