#!/usr/bin/env bash
# Docker compose untuk satu lingkungan, tanpa mengetik ulang project, env, dan tag.
#
#   ./dc.sh <staging|production> <perintah compose...>
#   contoh: ./dc.sh production ps | ./dc.sh production logs -f app | ./dc.sh staging down
#
# TAG diambil dari deploy terakhir di .riwayat-<lingkungan> (bisa ditimpa: TAG=... ./dc.sh ...).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
LINGKUNGAN="${1:-}"
case "$LINGKUNGAN" in staging | production) ;; *)
  echo "[dc] lingkungan harus staging atau production" >&2
  exit 2
  ;;
esac
shift
export ENV_FILE=".env.$LINGKUNGAN"
[ -f "$ENV_FILE" ] || { echo "[dc] $ENV_FILE belum ada" >&2; exit 1; }
if [ -z "${TAG:-}" ]; then
  TAG="$(tail -n 1 ".riwayat-$LINGKUNGAN" 2>/dev/null | awk '{print $2}')"
fi
export TAG="${TAG:-main}"
exec docker compose -p "biinzzhot-$LINGKUNGAN" --env-file "$ENV_FILE" -f compose.app.yml "$@"
