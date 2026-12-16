#!/usr/bin/env bash
# Deploy satu lingkungan dengan satu perintah (QA-01, TDD §11.3).
#
#   ./deploy.sh <staging|production> <tag-image>
#
# Langkah: cek .env.<lingkungan> → tarik image → jalankan app + DB → tunggu /api/sehat hijau.
# Migrasi DB berjalan otomatis saat app start. Tag yang berhasil dicatat di .riwayat-<lingkungan>
# (untuk rollback, lihat RUNBOOK.md). Production: backup otomatis dulu (backup/backup.sh).
# Opsional: PULL=0 untuk image lokal (uji smoke).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

gagal() { printf '[deploy] GAGAL: %s\n' "$*" >&2; exit 1; }
log() { printf '[deploy %s] %s\n' "$(date +%H:%M:%S)" "$*" >&2; }

LINGKUNGAN="${1:-}"
TAG="${2:-}"
case "$LINGKUNGAN" in staging | production) ;; *) gagal "lingkungan harus staging atau production" ;; esac
[ -n "$TAG" ] || gagal "tag image wajib diisi (mis. sha commit dari GHCR)"
ENV_FILE=".env.$LINGKUNGAN"
[ -f "$ENV_FILE" ] || gagal "$ENV_FILE belum ada (salin dari env.app.example)"
grep -qx "LINGKUNGAN=$LINGKUNGAN" "$ENV_FILE" || gagal "LINGKUNGAN di $ENV_FILE harus $LINGKUNGAN"
command -v docker >/dev/null || gagal "docker tidak ditemukan"

export TAG
dc() { ./dc.sh "$LINGKUNGAN" "$@"; }

docker network inspect biinzzhot-edge >/dev/null 2>&1 || docker network create biinzzhot-edge >/dev/null

if [ "${PULL:-1}" = 1 ]; then
  log "tarik image tag $TAG"
  dc pull app || gagal "image tidak bisa ditarik"
fi

# TDD §11.4: backup production selalu diambil sebelum migrasi (deploy pertama dilewati).
if [ "$LINGKUNGAN" = production ] && [ -n "$(dc ps -q app 2>/dev/null)" ]; then
  if [ "${SKIP_BACKUP:-0}" = 1 ]; then
    log "PERINGATAN: backup sebelum deploy dilewati (SKIP_BACKUP=1)"
  else
    log "backup production sebelum deploy"
    ./backup/backup.sh production >/dev/null || gagal "backup gagal; deploy dibatalkan (SKIP_BACKUP=1 untuk memaksa)"
  fi
fi

log "jalankan biinzzhot-$LINGKUNGAN"
dc up -d --remove-orphans

log "tunggu app sehat (migrasi berjalan saat start)"
ID="$(dc ps -q app)"
STATUS=starting
for _ in $(seq 1 72); do
  STATUS="$(docker inspect -f '{{.State.Health.Status}}' "$ID" 2>/dev/null || echo hilang)"
  case "$STATUS" in healthy | unhealthy | hilang) break ;; esac
  sleep 5
done
if [ "$STATUS" != healthy ]; then
  dc logs --tail 80 app >&2 || true
  gagal "app tidak sehat (status: $STATUS). Lihat RUNBOOK.md bagian rollback."
fi

printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$TAG" >>".riwayat-$LINGKUNGAN"
log "selesai: $LINGKUNGAN berjalan dengan tag $TAG"
