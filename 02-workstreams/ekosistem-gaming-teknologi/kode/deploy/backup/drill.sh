#!/usr/bin/env bash
# Restore drill (QA-02, TDD §11.5): backup → hapus semua data → restore ke DB kosong → cocokkan.
# HANYA untuk staging (menghapus volume staging!). Butuh: staging sudah dideploy, Caddy berjalan.
#
#   ./backup/drill.sh            # memakai .env.edge untuk alamat staging
#
# Membuat akun admin uji bila DB masih kosong, mengunggah satu gambar, lalu memverifikasi bahwa
# setelah restore: jumlah baris tabel utama sama, login akun uji berhasil, gambar sama persis.
set -uo pipefail
DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DEPLOY_DIR"
set -a; . ./.env.edge; set +a
HOST="$STAGING_DOMAIN"
PORT="${HTTPS_PORT:-443}"
URL="https://$HOST:$PORT"
CURL=(curl -fsS --resolve "$HOST:$PORT:127.0.0.1" -k)
export BACKUP_LOCAL_DIR="${BACKUP_LOCAL_DIR:-$DEPLOY_DIR/backup-drill}"
unset R2_BACKUP_BUCKET
GAGAL=0
ok() { printf '  OK    %s\n' "$*"; }
bad() { printf '  GAGAL %s\n' "$*"; GAGAL=1; }
cek() { local n="$1"; shift; if "$@"; then ok "$n"; else bad "$n"; fi; }
sql() { ./dc.sh staging exec -T db psql -U biinzz -d biinzzhot -tAc "$1"; }
TABEL="users articles media categories tags audit_logs payload_migrations"
hitung() { for t in $TABEL; do printf '%s=%s ' "$t" "$(sql "select count(*) from $t" 2>/dev/null)"; done; }

KERJA="$(mktemp -d)"
trap 'rm -rf "$KERJA"' EXIT
EMAIL="drill@biinzzhot.test"
SANDI="$(od -An -N12 -tx1 /dev/urandom | tr -d ' \n')"

echo "== 1. Data penanda di staging"
"${CURL[@]}" "$URL/api/sehat" >/dev/null || { echo "staging tidak sehat di $URL"; exit 1; }
"${CURL[@]}" -X POST "$URL/api/users/first-register" -H 'content-type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$SANDI\",\"name\":\"Drill\"}" >/dev/null ||
  { echo "DB staging sudah berisi user; drill butuh staging kosong (deploy baru)"; exit 1; }
TOKEN="$("${CURL[@]}" -X POST "$URL/api/users/login" -H 'content-type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$SANDI\"}" | sed -E 's/.*"token":"([^"]+)".*/\1/')"
python3 -c "
import struct,zlib,sys
w=h=16
raw=b''.join(b'\x00'+b''.join(bytes([x*16,y*16,128]) for x in range(w)) for y in range(h))
c=lambda t,d: struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
open(sys.argv[1],'wb').write(b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+c(b'IDAT',zlib.compress(raw))+c(b'IEND',b''))
" "$KERJA/drill.png"
MEDIA="$("${CURL[@]}" -X POST "$URL/api/media" -H "Authorization: JWT $TOKEN" \
  -F "file=@$KERJA/drill.png" -F '_payload={"alt":"drill"}' | sed -E 's/.*"url":"([^"]+)".*/\1/')"
"${CURL[@]}" -X POST "$URL/api/categories" -H "Authorization: JWT $TOKEN" -H 'content-type: application/json' \
  -d '{"name":"Kategori drill"}' >/dev/null
SEBELUM="$(hitung)"
HASH_SEBELUM="$("${CURL[@]}" "$URL$MEDIA" | sha256sum | cut -d' ' -f1)"
echo "  data: $SEBELUM"

echo "== 2. Backup"
NAMA="$(./backup/backup.sh staging)"
cek "backup dibuat ($NAMA)" test -s "$BACKUP_LOCAL_DIR/$NAMA.dump" -a -s "$BACKUP_LOCAL_DIR/$NAMA.media.tar.gz"

echo "== 3. Hapus semua data staging (volume DB + media)"
./dc.sh staging down -v >/dev/null 2>&1
./dc.sh staging up -d --wait db >/dev/null 2>&1
cek "DB baru benar-benar kosong" test "$(sql "select count(*) from information_schema.tables where table_schema='public'")" = 0

echo "== 4. Restore ke DB kosong"
MULAI=$(date +%s)
cek "restore exit 0" ./backup/restore.sh staging "$NAMA"
echo "  durasi restore: $(($(date +%s) - MULAI)) detik"

echo "== 5. Cocokkan"
SESUDAH="$(hitung)"
cek "jumlah baris sama ($SESUDAH)" test "$SEBELUM" = "$SESUDAH"
cek "health check hijau" "${CURL[@]}" -o /dev/null "$URL/api/sehat"
cek "login akun uji berhasil" "${CURL[@]}" -o /dev/null -X POST "$URL/api/users/login" \
  -H 'content-type: application/json' -d "{\"email\":\"$EMAIL\",\"password\":\"$SANDI\"}"
cek "gambar sama persis" test "$("${CURL[@]}" "$URL$MEDIA" | sha256sum | cut -d' ' -f1)" = "$HASH_SEBELUM"

echo "== 6. Pengaman"
cek "restore production tanpa --yakin ditolak" bash -c '! ./backup/restore.sh production "$1" 2>/dev/null' _ "${NAMA/staging/production}"
cek "nama backup tidak valid ditolak" bash -c '! ./backup/restore.sh staging "../../etc/passwd" 2>/dev/null'
cek "backup lain tidak tersentuh oleh restore" test -s "$BACKUP_LOCAL_DIR/$NAMA.dump"

echo
if [ "$GAGAL" -eq 0 ]; then echo "DRILL LULUS"; else echo "DRILL GAGAL"; fi
exit "$GAGAL"
