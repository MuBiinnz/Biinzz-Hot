#!/usr/bin/env bash
# Pulihkan satu lingkungan dari backup: database + media (QA-02, TDD §11.5).
#
#   ./backup/restore.sh <staging|production> <nama-dasar> [--yakin]
#
# <nama-dasar> = nama backup tanpa akhiran, mis. biinzzhot-production-20261216-0300-1a2b3c4d.
# Berkas diambil dari R2 (bila .env.backup berisi R2_BACKUP_*) atau dari BACKUP_LOCAL_DIR.
# Restore ke production WAJIB --yakin. Langkah: hentikan app → pulihkan DB dalam satu transaksi
# (objek lama diganti) → ganti isi volume media → jalankan app → tunggu /api/sehat hijau.
# Backup dari lingkungan lain boleh dipakai (mis. data production ke staging): atur BACKUP_DARI.
set -euo pipefail
DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DEPLOY_DIR"

log() { printf '[restore %s] %s\n' "$(date +%H:%M:%S)" "$*" >&2; }
gagal() { log "GAGAL: $*"; exit 1; }

YAKIN=0 ARGS=()
for a in "$@"; do
  case "$a" in
    --yakin) YAKIN=1 ;;
    --*) gagal "opsi tidak dikenal: $a" ;;
    *) ARGS+=("$a") ;;
  esac
done
[ "${#ARGS[@]}" -eq 2 ] || gagal "pemakaian: restore.sh <staging|production> <nama-dasar> [--yakin]"
LINGKUNGAN="${ARGS[0]}" DASAR="${ARGS[1]}"
case "$LINGKUNGAN" in staging | production) ;; *) gagal "lingkungan harus staging atau production" ;; esac
[[ "$DASAR" =~ ^biinzzhot-(staging|production)-[0-9]{8}-[0-9]{4}-[0-9a-f]{8}$ ]] || gagal "nama dasar tidak valid: $DASAR"
ASAL="${BASH_REMATCH[1]}"
if [ "$LINGKUNGAN" = production ] && [ "$YAKIN" -ne 1 ]; then
  gagal "restore ke PRODUCTION menimpa data nyata. Ulangi dengan --yakin bila memang sengaja."
fi
[ -f .env.backup ] && { set -a; . ./.env.backup; set +a; }
RCLONE_IMAGE="${RCLONE_IMAGE:-rclone/rclone:1.76.0}"
BACKUP_LOCAL_DIR="${BACKUP_LOCAL_DIR:-./backup-lokal}"
DARI="${BACKUP_DARI:-$ASAL}"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
chmod 777 "$TMP"

# --- 1. ambil berkas ---
if [ -n "${R2_BACKUP_BUCKET:-}" ]; then
  log "unduh $DASAR dari R2"
  export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare RCLONE_S3_NO_CHECK_BUCKET=true
  export RCLONE_CONFIG_R2_ENDPOINT="$R2_BACKUP_ENDPOINT"
  export RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_BACKUP_ACCESS_KEY_ID"
  export RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$R2_BACKUP_SECRET_ACCESS_KEY"
  for f in "$DASAR.dump" "$DASAR.media.tar.gz"; do
    docker run --rm --user "$(id -u):$(id -g)" \
      -e RCLONE_CONFIG_R2_TYPE -e RCLONE_CONFIG_R2_PROVIDER -e RCLONE_S3_NO_CHECK_BUCKET \
      -e RCLONE_CONFIG_R2_ENDPOINT -e RCLONE_CONFIG_R2_ACCESS_KEY_ID -e RCLONE_CONFIG_R2_SECRET_ACCESS_KEY \
      -v "$TMP:/data" "$RCLONE_IMAGE" copyto "r2:$R2_BACKUP_BUCKET/backup/$DARI/$f" "/data/$f" ||
      gagal "unduh $f gagal"
  done
else
  for f in "$DASAR.dump" "$DASAR.media.tar.gz"; do
    [ -s "$BACKUP_LOCAL_DIR/$f" ] || gagal "berkas tidak ada: $BACKUP_LOCAL_DIR/$f"
    cp "$BACKUP_LOCAL_DIR/$f" "$TMP/$f"
  done
fi
tar -tzf "$TMP/$DASAR.media.tar.gz" >/dev/null || gagal "arsip media rusak"

# --- 2. hentikan app, pastikan DB jalan ---
log "hentikan app $LINGKUNGAN"
./dc.sh "$LINGKUNGAN" stop app >/dev/null 2>&1 || true
./dc.sh "$LINGKUNGAN" up -d --wait db >/dev/null 2>"$TMP/compose.log" ||
  { cat "$TMP/compose.log" >&2; gagal "DB tidak bisa dijalankan"; }
./dc.sh "$LINGKUNGAN" exec -T db pg_restore --list <"$TMP/$DASAR.dump" >/dev/null ||
  gagal "berkas dump tidak valid"

# --- 3. pulihkan DB (satu transaksi: gagal = DB tidak berubah) ---
log "pulihkan database"
./dc.sh "$LINGKUNGAN" exec -T db pg_restore -U biinzz -d biinzzhot --clean --if-exists \
  --no-owner --no-acl --single-transaction --exit-on-error <"$TMP/$DASAR.dump" ||
  gagal "pg_restore gagal; DB tidak berubah, app masih berhenti. Jalankan ulang deploy.sh bila perlu."

# --- 4. pulihkan media ---
log "pulihkan media"
./dc.sh "$LINGKUNGAN" run --rm --no-deps -T --entrypoint sh app \
  -c 'find /app/media -mindepth 1 -delete && tar -xzf - -C /app/media' \
  <"$TMP/$DASAR.media.tar.gz" 2>"$TMP/compose.log" ||
  { cat "$TMP/compose.log" >&2; gagal "pemulihan media gagal"; }

# --- 5. jalankan app, tunggu sehat ---
log "jalankan app"
./dc.sh "$LINGKUNGAN" up -d --wait --wait-timeout 360 app >/dev/null 2>"$TMP/compose.log" ||
  { cat "$TMP/compose.log" >&2; gagal "app tidak sehat setelah restore. Cek: ./dc.sh $LINGKUNGAN logs app"; }
log "selesai: $LINGKUNGAN dipulihkan dari $DASAR"
