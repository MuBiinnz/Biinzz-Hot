#!/usr/bin/env bash
# Pembungkus rclone (docker) untuk R2, memakai env R2_BACKUP_* seperti backup.sh (bucket backup privat, bukan bucket media).
# Contoh: ( set -a; . ./.env.backup; set +a; ./backup/r2.sh lsl "r2:$R2_BACKUP_BUCKET/backup/db/" )
# Unduh ke folder lokal: R2_DIR_LOKAL=$PWD/pulih ./backup/r2.sh copyto "r2:<bucket>/backup/db/<berkas>" /data/pulih.dump
set -euo pipefail
RCLONE_IMAGE="${RCLONE_IMAGE:-rclone/rclone:1.76.0}"
for v in R2_BACKUP_ENDPOINT R2_BACKUP_ACCESS_KEY_ID R2_BACKUP_SECRET_ACCESS_KEY; do
  [ -n "${!v:-}" ] || { echo "[r2] $v belum diisi" >&2; exit 1; }
done
export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare RCLONE_S3_NO_CHECK_BUCKET=true
export RCLONE_CONFIG_R2_ENDPOINT="$R2_BACKUP_ENDPOINT"
export RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_BACKUP_ACCESS_KEY_ID"
export RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$R2_BACKUP_SECRET_ACCESS_KEY"
MONTIR=()
[ -n "${R2_DIR_LOKAL:-}" ] && MONTIR=(-v "$R2_DIR_LOKAL:/data")
exec docker run --rm \
  -e RCLONE_CONFIG_R2_TYPE -e RCLONE_CONFIG_R2_PROVIDER -e RCLONE_S3_NO_CHECK_BUCKET \
  -e RCLONE_CONFIG_R2_ENDPOINT -e RCLONE_CONFIG_R2_ACCESS_KEY_ID -e RCLONE_CONFIG_R2_SECRET_ACCESS_KEY \
  "${MONTIR[@]}" "$RCLONE_IMAGE" "$@"
