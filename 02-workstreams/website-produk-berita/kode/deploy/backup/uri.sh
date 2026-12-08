#!/usr/bin/env bash
# Fungsi bersama (di-source oleh backup.sh dan restore.sh): ubah URI postgresql:// menjadi
# variabel lingkungan libpq (PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE, PGSSLMODE, ...),
# supaya URI beserta kata sandinya tidak pernah muncul di argumen perintah (terlihat di `ps`).
#
# Pemakaian:  pg_dari_uri "$URI"   -> mengekspor PG* dan mengisi array PG_DOCKER_ENV
#             (-e PGHOST -e PGUSER ... tanpa nilai) untuk dipakai pada `docker run`.

url_decode() {
  local s="${1//\\/\\\\}"
  # shellcheck disable=SC2059
  printf '%b' "${s//%/\\x}"
}

# shellcheck disable=SC2034  # variabel PG* diekspor lewat loop di akhir fungsi
pg_dari_uri() {
  local uri="$1" s query authority userinfo hostport path k v pair
  case "$uri" in postgres://*|postgresql://*) ;; *) echo "URI harus diawali postgresql://" >&2; return 1 ;; esac
  unset PGHOST PGPORT PGUSER PGPASSWORD PGDATABASE PGSSLMODE PGCHANNELBINDING PGCONNECT_TIMEOUT PGOPTIONS PGAPPNAME PGSERVICE PGPASSFILE
  s="${uri#*://}"
  query=""
  case "$s" in *\?*) query="${s#*\?}"; s="${s%%\?*}" ;; esac
  authority="${s%%/*}"
  path=""
  case "$s" in */*) path="${s#*/}" ;; esac
  path="${path%/}"
  hostport="${authority##*@}"
  userinfo=""
  case "$authority" in *@*) userinfo="${authority%@*}" ;; esac
  case "$hostport" in
    \[*) echo "host IPv6 dalam kurung belum didukung" >&2; return 1 ;;
    *:*) PGPORT="${hostport##*:}"; PGHOST="${hostport%%:*}" ;;
    *) PGHOST="$hostport" ;;
  esac
  [ -n "$PGHOST" ] || { echo "URI tanpa host" >&2; return 1; }
  if [ -n "$userinfo" ]; then
    PGUSER="$(url_decode "${userinfo%%:*}")"
    case "$userinfo" in *:*) PGPASSWORD="$(url_decode "${userinfo#*:}")" ;; esac
  fi
  [ -n "$path" ] && PGDATABASE="$(url_decode "$path")"
  local IFS='&'
  for pair in $query; do
    k="${pair%%=*}"; v="$(url_decode "${pair#*=}")"
    case "$k" in
      sslmode) PGSSLMODE="$v" ;;
      channel_binding) PGCHANNELBINDING="$v" ;;
      connect_timeout) PGCONNECT_TIMEOUT="$v" ;;
      options) PGOPTIONS="$v" ;;
      application_name) PGAPPNAME="$v" ;;
      "") ;;
      *) echo "parameter URI tidak didukung: $k" >&2; return 1 ;;
    esac
  done
  IFS=$' \t\n'
  PG_DOCKER_ENV=()
  local n
  for n in PGHOST PGPORT PGUSER PGPASSWORD PGDATABASE PGSSLMODE PGCHANNELBINDING PGCONNECT_TIMEOUT PGOPTIONS PGAPPNAME; do
    if [ -n "${!n:-}" ]; then export "${n?}"; PG_DOCKER_ENV+=(-e "$n"); fi
  done
}
