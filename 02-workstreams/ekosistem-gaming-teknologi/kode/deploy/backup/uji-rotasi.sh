#!/usr/bin/env bash
# Uji rotasi dan kegagalan backup.sh (QA-02). HANYA staging; butuh staging berjalan.
# Memakai folder sementara: backup sungguhan tidak disentuh.
set -uo pipefail
DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DEPLOY_DIR"
KERJA="$(mktemp -d)"
trap 'rm -rf "$KERJA"' EXIT
GAGAL=0
ok() { printf '  OK    %s\n' "$*"; }
bad() { printf '  GAGAL %s\n' "$*"; GAGAL=1; }
cek() { local n="$1"; shift; if "$@"; then ok "$n"; else bad "$n"; fi; }
unset R2_BACKUP_BUCKET

echo "== Rotasi: 60 hari backup palsu (1 per hari) + berkas asing"
DIR="$KERJA/rotasi"
mkdir -p "$DIR"
for i in $(seq 1 60); do
  d="$(date -u -d "-$i day" +%Y%m%d)"
  for ext in dump media.tar.gz; do echo palsu >"$DIR/biinzzhot-staging-$d-0300-0000000$((i % 10)).$ext"; done
done
echo jangan-dihapus >"$DIR/catatan.txt"
echo jangan-dihapus >"$DIR/biinzzhot-production-$(date -u -d '-90 day' +%Y%m%d)-0300-00000000.dump"
BARU="$(BACKUP_LOCAL_DIR="$DIR" KEEP_DAILY=14 KEEP_WEEKLY=8 ./backup/backup.sh staging 2>/dev/null)"
cek "backup baru tetap ada" test -s "$DIR/$BARU.dump" -a -s "$DIR/$BARU.media.tar.gz"
SISA="$(find "$DIR" -name 'biinzzhot-staging-*.dump' | wc -l)"
cek "jumlah backup staging tersisa wajar ($SISA, 15..22)" test "$SISA" -ge 15 -a "$SISA" -le 22
cek "13 hari terakhir lengkap" bash -c 'for i in $(seq 1 13); do ls "$1"/biinzzhot-staging-"$(date -u -d "-$i day" +%Y%m%d)"-*.dump >/dev/null 2>&1 || exit 1; done' _ "$DIR"
cek "tidak ada yang lebih tua dari 9 minggu" bash -c '! ls "$1"/biinzzhot-staging-"$(date -u -d "-60 day" +%Y%m%d)"-* >/dev/null 2>&1' _ "$DIR"
cek "pasangan dump/media selalu lengkap" test "$SISA" = "$(find "$DIR" -name 'biinzzhot-staging-*.media.tar.gz' | wc -l)"
cek "berkas asing dan backup production tidak tersentuh" test -s "$DIR/catatan.txt" -a -n "$(ls "$DIR"/biinzzhot-production-* 2>/dev/null)"

echo "== Kegagalan tidak merusak backup lama"
SEBELUM="$(ls "$DIR" | sort)"
out="$(R2_BACKUP_BUCKET=palsu R2_BACKUP_ENDPOINT=http://127.0.0.1:9 R2_BACKUP_ACCESS_KEY_ID=palsu \
  R2_BACKUP_SECRET_ACCESS_KEY=palsu BACKUP_LOCAL_DIR="$DIR" ./backup/backup.sh staging 2>&1)"
kode=$?
cek "R2 tak terjangkau: exit != 0" test "$kode" -ne 0
cek "R2 tak terjangkau: tidak ada penghapusan" bash -c '! grep -q "hapus backup lama" <<<"$1"' _ "$out"
cek "R2 tak terjangkau: folder lokal tidak berubah" test "$SEBELUM" = "$(ls "$DIR" | sort)"
cek "lingkungan tidak valid ditolak" bash -c '! ./backup/backup.sh prod 2>/dev/null'

echo
if [ "$GAGAL" -eq 0 ]; then echo "UJI ROTASI LULUS"; else echo "UJI ROTASI GAGAL"; fi
exit "$GAGAL"
