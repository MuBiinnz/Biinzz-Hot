#!/usr/bin/env bash
# Uji lokal backup.sh dan restore.sh terhadap Postgres docker (kode-db-1, port 54329).
# Memakai database sementara; semuanya dihapus di akhir. Data dev (biinzz) tidak disentuh.
# Jalankan:  bash deploy/backup/uji-lokal.sh
set -uo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PGHOST_URI="${PGHOST_URI:-postgresql://postgres:postgres@127.0.0.1:54329}"
PG_IMAGE="${PG_IMAGE:-postgres:17}"
SUF="$$"
SRC="uji_src_$SUF"
DST="uji_dst_$SUF"
KERJA="$(mktemp -d)"
GAGAL=0

psql_q() { docker run --rm --network host "$PG_IMAGE" psql -X -qtAc "$2" "$PGHOST_URI/$1"; }
ok() { printf '  OK   %s\n' "$*"; }
bad() { printf '  GAGAL %s\n' "$*"; GAGAL=1; }
cek() { local nama="$1"; shift; if "$@"; then ok "$nama"; else bad "$nama"; fi; }

# shellcheck disable=SC2329  # dipanggil lewat trap
bersih() {
  psql_q postgres "DROP DATABASE IF EXISTS $SRC" >/dev/null 2>&1
  psql_q postgres "DROP DATABASE IF EXISTS $DST" >/dev/null 2>&1
  rm -rf "$KERJA"
}
trap bersih EXIT

echo "== Persiapan: database sumber $SRC"
psql_q postgres "CREATE DATABASE $SRC" >/dev/null || { echo "tidak bisa membuat DB"; exit 1; }
psql_q "$SRC" "CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE produk (id serial PRIMARY KEY, nama text, emb vector(3));
CREATE TABLE artikel (id serial PRIMARY KEY, judul text);
INSERT INTO produk (nama, emb) SELECT 'p' || g, '[1,2,3]' FROM generate_series(1,7) g;
INSERT INTO artikel (judul) SELECT 'a' || g FROM generate_series(1,12) g;" >/dev/null || { echo "seed gagal"; exit 1; }
export DATABASE_URI="$PGHOST_URI/$SRC"
unset R2_BUCKET R2_ENDPOINT R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY

echo "== Uji 1: backup lalu restore, jumlah baris sama"
export BACKUP_LOCAL_DIR="$KERJA/bk1"
cek "backup lokal exit 0" bash "$DIR/backup.sh"
BERKAS="$(find "$BACKUP_LOCAL_DIR" -name 'biinzz-*.dump' | head -n1)"
cek "berkas dump ada" test -s "$BERKAS"
cek "tidak ada berkas sementara tersisa" test -z "$(find "$BACKUP_LOCAL_DIR" -name '.*.tmp')"
psql_q postgres "CREATE DATABASE $DST" >/dev/null
cek "restore ke DB baru exit 0" bash "$DIR/restore.sh" "$BERKAS" "$PGHOST_URI/$DST"
for t in produk artikel; do
  a="$(psql_q "$SRC" "SELECT count(*) FROM $t")"; b="$(psql_q "$DST" "SELECT count(*) FROM $t")"
  cek "baris $t sama ($a = $b)" test "$a" = "$b" -a "$a" -gt 0
done

echo "== Uji 2: kegagalan tidak merusak backup lama"
echo "  a) R2 palsu (endpoint tak terjangkau)"
out="$(R2_BUCKET=bucket-palsu R2_ENDPOINT=http://127.0.0.1:9 R2_ACCESS_KEY_ID=palsu R2_SECRET_ACCESS_KEY=palsu \
  BACKUP_LOCAL_DIR="$KERJA/tidak-dipakai" bash "$DIR/backup.sh" 2>&1)"; kode=$?
cek "exit != 0 (kode $kode)" test "$kode" -ne 0
cek "tidak ada penghapusan backup" bash -c '! grep -q "hapus backup lama" <<<"$1"' _ "$out"
cek "tidak ada folder lokal terbentuk" test ! -e "$KERJA/tidak-dipakai"
echo "  b) dump gagal (DB tidak ada) dengan backup lama di folder"
mkdir -p "$KERJA/bk2"
for n in biinzz-20200101-0200.dump biinzz-20200102-0200.dump; do echo lama > "$KERJA/bk2/$n"; done
BACKUP_LOCAL_DIR="$KERJA/bk2" DATABASE_URI="$PGHOST_URI/tidak_ada_$SUF" bash "$DIR/backup.sh" >/dev/null 2>&1; kode=$?
cek "exit != 0 (kode $kode)" test "$kode" -ne 0
cek "backup lama utuh (2 berkas)" test "$(find "$KERJA/bk2" -type f | wc -l)" -eq 2
echo "  c) R2 tidak lengkap (bucket tanpa kunci)"
R2_BUCKET=x bash "$DIR/backup.sh" >/dev/null 2>&1; kode=$?
cek "exit != 0 (kode $kode)" test "$kode" -ne 0

echo "== Uji 3: rotasi 14 harian + 8 mingguan"
R="$KERJA/rot"; mkdir -p "$R"
for i in $(seq 1 120); do
  d="$(date -d "-$i days" +%Y%m%d)"
  echo x > "$R/biinzz-$d-0200.dump"
  [ $((i % 9)) -eq 0 ] && echo x > "$R/biinzz-$d-1130.dump"
done
echo x > "$R/catatan-saya.txt"
BACKUP_LOCAL_DIR="$R" bash "$DIR/backup.sh" >/dev/null 2>&1; kode=$?
cek "backup + rotasi exit 0" test "$kode" -eq 0
(cd "$R" && ls biinzz-*.dump) | sort > "$KERJA/sisa.txt"
(cd "$R" && ls biinzz-*.dump) >/dev/null
# harapan dihitung terpisah dengan python dari daftar nama awal + berkas baru
python3 - "$KERJA" "$R" <<'PY' > "$KERJA/harap.txt"
import sys, os, datetime, re
kerja, r = sys.argv[1], sys.argv[2]
names = open(os.path.join(kerja, "sisa.txt")).read().split()
# rekonstruksi daftar awal: nama yang ada sekarang + tidak bisa; jadi hitung ulang dari generator
today = datetime.date.today()
awal = []
for i in range(1, 121):
    d = (today - datetime.timedelta(days=i)).strftime("%Y%m%d")
    awal.append(f"biinzz-{d}-0200.dump")
    if i % 9 == 0: awal.append(f"biinzz-{d}-1130.dump")
baru = [n for n in names if n.startswith("biinzz-" + today.strftime("%Y%m%d"))]
awal += baru
awal = sorted(set(awal), reverse=True)
hari, minggu, simpan = [], [], set()
for n in awal:
    t = n[7:15]
    tgl = datetime.datetime.strptime(t, "%Y%m%d").date()
    if t not in hari:
        hari.append(t)
        if len(hari) <= 14: simpan.add(n)
    w = tgl.isocalendar()[:2]
    if w not in minggu:
        minggu.append(w)
        if len(minggu) <= 8: simpan.add(n)
print("\n".join(sorted(simpan)))
PY
cek "berkas sisa = harapan independen ($(wc -l < "$KERJA/harap.txt") berkas)" diff -q "$KERJA/sisa.txt" "$KERJA/harap.txt"
cek "berkas non-backup tidak disentuh" test -f "$R/catatan-saya.txt"
n_harian="$(grep -c "biinzz-$(date -d '-13 days' +%Y%m%d)\|biinzz-$(date +%Y%m%d)" "$KERJA/sisa.txt")"
cek "harian terlama (13 hari lalu) dan hari ini ada" test "$n_harian" -ge 2
cek "berkas 120 hari lalu sudah dibuang" test ! -e "$R/biinzz-$(date -d '-120 days' +%Y%m%d)-0200.dump"

echo "== Uji 4: restore menolak produksi tanpa --yakin"
printf 'DATABASE_URI="%s/%s?sslmode=disable"\n' "$PGHOST_URI" "$DST" > "$KERJA/env.prod"
ENV_PROD="$KERJA/env.prod" bash "$DIR/restore.sh" "$BERKAS" "$PGHOST_URI/$DST" >/dev/null 2>&1; kode=$?
cek "sama dengan .env.prod ditolak (kode $kode)" test "$kode" -ne 0
DATABASE_URI="$PGHOST_URI/$DST" ENV_PROD=/tidak/ada bash "$DIR/restore.sh" "$BERKAS" "$PGHOST_URI/$DST" >/dev/null 2>&1; kode=$?
cek "sama dengan env DATABASE_URI ditolak (kode $kode)" test "$kode" -ne 0
ENV_PROD=/tidak/ada bash "$DIR/restore.sh" "$BERKAS" "postgresql://u:p@ep-abc-123.ap-southeast-1.aws.neon.tech/neondb?sslmode=require" >/dev/null 2>&1; kode=$?
cek "host neon.tech ditolak tanpa --yakin (kode $kode)" test "$kode" -ne 0
out="$(ENV_PROD="$KERJA/env.prod" bash "$DIR/restore.sh" "$BERKAS" "$PGHOST_URI/$DST" 2>&1)"
cek "pesan menyebut --yakin" grep -q -- '--yakin' <<<"$out"
ENV_PROD="$KERJA/env.prod" bash "$DIR/restore.sh" --yakin --timpa "$BERKAS" "$PGHOST_URI/$DST" >/dev/null 2>&1; kode=$?
cek "dengan --yakin --timpa lolos (kode $kode)" test "$kode" -eq 0
a="$(psql_q "$DST" "SELECT count(*) FROM produk")"
cek "data tetap utuh setelah timpa ($a baris)" test "$a" -eq 7
bash "$DIR/restore.sh" "$BERKAS" >/dev/null 2>&1; kode=$?
cek "tanpa URI tujuan ditolak (kode $kode)" test "$kode" -ne 0

echo "== Uji 5: shellcheck"
if command -v shellcheck >/dev/null; then SC=(shellcheck -x); else SC=(docker run --rm -v "$DIR:/mnt" koalaman/shellcheck:stable -x); P=/mnt/; fi
cek "backup.sh bersih" "${SC[@]}" "${P:-$DIR/}backup.sh"
cek "restore.sh bersih" "${SC[@]}" "${P:-$DIR/}restore.sh"
cek "uji-lokal.sh bersih" "${SC[@]}" "${P:-$DIR/}uji-lokal.sh"

echo
if [ "$GAGAL" -eq 0 ]; then echo "SEMUA UJI LULUS"; else echo "ADA UJI GAGAL"; fi
exit "$GAGAL"
