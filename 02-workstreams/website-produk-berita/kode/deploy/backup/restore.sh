#!/usr/bin/env bash
# Kembalikan dump ke database tujuan.
#
# Pemakaian: [TUJUAN_URI=<uri>] restore.sh [--yakin] [--timpa] <berkas.dump>
#   URI database tujuan dibaca dari env TUJUAN_URI (tidak lewat argumen, agar tidak tampil di `ps`).
#   Bila TUJUAN_URI kosong dan ada terminal, URI ditanyakan (input tersembunyi).
#   --timpa  hapus objek yang ada lebih dulu (pg_restore --clean --if-exists)
#   --yakin  wajib bila tujuan dianggap produksi
#
# Tujuan dianggap PRODUKSI bila salah satu benar:
#   1. host+port+nama DB sama dengan DATABASE_URI di deploy/.env.prod (atau env DATABASE_URI), atau
#   2. host mengandung "neon.tech" (semua database Neon, termasuk staging, dianggap berbahaya).
# Database tujuan harus sudah ada. Untuk uji lokal, buat DB kosong lebih dulu.
set -euo pipefail

PG_IMAGE="${PG_IMAGE:-postgres:17}"
SKRIP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_PROD="${ENV_PROD:-$SKRIP_DIR/../.env.prod}"
# shellcheck source=uri.sh
. "$SKRIP_DIR/uri.sh"

gagal() { printf '[restore] GAGAL: %s\n' "$*" >&2; exit 1; }
pakai() { sed -n '2,15p' "${BASH_SOURCE[0]}" >&2; exit 2; }

YAKIN=0 TIMPA=0 ARGS=()
for a in "$@"; do
  case "$a" in
    --yakin) YAKIN=1 ;;
    --timpa) TIMPA=1 ;;
    -h|--help) pakai ;;
    --*) gagal "opsi tidak dikenal: $a" ;;
    *) ARGS+=("$a") ;;
  esac
done
[ "${#ARGS[@]}" -eq 1 ] || { printf '[restore] butuh tepat 1 argumen: berkas dump\n' >&2; pakai; }
BERKAS="${ARGS[0]}"
if [ -z "${TUJUAN_URI:-}" ] && [ -t 0 ]; then
  read -rsp "URI database tujuan (tidak ditampilkan): " TUJUAN_URI
  echo >&2
fi
[ -n "${TUJUAN_URI:-}" ] || gagal "URI tujuan belum diisi (env TUJUAN_URI)"
TUJUAN="$TUJUAN_URI"

[ -f "$BERKAS" ] || gagal "berkas tidak ada: $BERKAS"
command -v docker >/dev/null || gagal "docker tidak ditemukan"
case "$TUJUAN" in postgres://*|postgresql://*) ;; *) gagal "URI tujuan harus diawali postgresql://" ;; esac

# host:port/db huruf kecil, tanpa userinfo dan query
normalisasi() {
  local s="${1#*://}"
  s="${s%%\?*}"
  s="${s%/}"
  s="${s##*@}"
  local hostport="${s%%/*}" db="${s#*/}"
  [ "$db" = "$s" ] && db=""
  local host="${hostport%%:*}" port=5432
  case "$hostport" in *:*) port="${hostport##*:}" ;; esac
  printf '%s:%s/%s' "${host,,}" "$port" "$db"
}

adalah_produksi() {
  local t host
  t="$(normalisasi "$TUJUAN")"
  host="${t%%:*}"
  case "$host" in *neon.tech*) return 0 ;; esac
  local kandidat=("${DATABASE_URI:-}")
  if [ -f "$ENV_PROD" ]; then
    kandidat+=("$(grep -E '^DATABASE_URI=' "$ENV_PROD" | tail -n1 | cut -d= -f2- | tr -d '"'"'"'\r' || true)")
  fi
  local k
  for k in "${kandidat[@]}"; do
    [ -n "$k" ] || continue
    [ "$(normalisasi "$k")" = "$t" ] && return 0
  done
  return 1
}

if adalah_produksi && [ "$YAKIN" -ne 1 ]; then
  gagal "tujuan terdeteksi PRODUKSI ($(normalisasi "$TUJUAN")). Restore bisa menimpa data nyata. Ulangi dengan --yakin bila memang sengaja."
fi

ABS="$(cd "$(dirname "$BERKAS")" && pwd)/$(basename "$BERKAS")"
docker run --rm -v "$ABS:/in/dump:ro" "$PG_IMAGE" pg_restore --list /in/dump >/dev/null \
  || gagal "berkas bukan dump yang valid"

OPSI=(--no-owner --no-acl)
[ "$TIMPA" -eq 1 ] && OPSI+=(--clean --if-exists)

printf '[restore] memulihkan %s ke %s\n' "$(basename "$BERKAS")" "$(normalisasi "$TUJUAN")" >&2
# URI diurai menjadi env libpq (-e NAMA tanpa nilai) agar kata sandi tidak masuk argv.
pg_dari_uri "$TUJUAN" || gagal "URI tujuan tidak bisa dibaca"
[ -n "${PGDATABASE:-}" ] || gagal "URI tujuan harus menyebut nama database"
unset TUJUAN_URI
docker run --rm --network host "${PG_DOCKER_ENV[@]}" -v "$ABS:/in/dump:ro" "$PG_IMAGE" \
  pg_restore "${OPSI[@]}" -d "$PGDATABASE" /in/dump \
  || gagal "pg_restore melaporkan kesalahan; periksa keluaran di atas"
printf '[restore] selesai\n' >&2
