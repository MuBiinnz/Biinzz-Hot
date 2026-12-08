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
unset R2_BACKUP_BUCKET R2_BACKUP_ENDPOINT R2_BACKUP_ACCESS_KEY_ID R2_BACKUP_SECRET_ACCESS_KEY

echo "== Uji 1: backup lalu restore, jumlah baris sama"
export BACKUP_LOCAL_DIR="$KERJA/bk1"
cek "backup lokal exit 0" bash "$DIR/backup.sh"
BERKAS="$(find "$BACKUP_LOCAL_DIR" -name 'biinzz-*.dump' | head -n1)"
cek "berkas dump ada" test -s "$BERKAS"
cek "nama dump memuat akhiran acak 8 hex" bash -c '[[ "$(basename "$1")" =~ ^biinzz-[0-9]{8}-[0-9]{4}-[0-9a-f]{8}\.dump$ ]]' _ "$BERKAS"
cek "tidak ada berkas sementara tersisa" test -z "$(find "$BACKUP_LOCAL_DIR" -name '.*.tmp')"
psql_q postgres "CREATE DATABASE $DST" >/dev/null
cek "restore ke DB baru exit 0" env TUJUAN_URI="$PGHOST_URI/$DST" bash "$DIR/restore.sh" "$BERKAS"
for t in produk artikel; do
  a="$(psql_q "$SRC" "SELECT count(*) FROM $t")"; b="$(psql_q "$DST" "SELECT count(*) FROM $t")"
  cek "baris $t sama ($a = $b)" test "$a" = "$b" -a "$a" -gt 0
done

echo "== Uji 2: kegagalan tidak merusak backup lama"
echo "  a) R2 palsu (endpoint tak terjangkau)"
out="$(R2_BACKUP_BUCKET=bucket-palsu R2_BACKUP_ENDPOINT=http://127.0.0.1:9 R2_BACKUP_ACCESS_KEY_ID=palsu R2_BACKUP_SECRET_ACCESS_KEY=palsu \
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
R2_BACKUP_BUCKET=x bash "$DIR/backup.sh" >/dev/null 2>&1; kode=$?
cek "exit != 0 (kode $kode)" test "$kode" -ne 0

echo "== Uji 3: rotasi 14 harian + 8 mingguan"
R="$KERJA/rot"; mkdir -p "$R"
for i in $(seq 1 120); do
  d="$(date -d "-$i days" +%Y%m%d)"
  echo x > "$R/biinzz-$d-0200.dump"
  [ $((i % 9)) -eq 0 ] && echo x > "$R/biinzz-$d-1130-a1b2c3d4.dump"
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
    if i % 9 == 0: awal.append(f"biinzz-{d}-1130-a1b2c3d4.dump")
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
TUJUAN_URI="$PGHOST_URI/$DST" ENV_PROD="$KERJA/env.prod" bash "$DIR/restore.sh" "$BERKAS" >/dev/null 2>&1; kode=$?
cek "sama dengan .env.prod ditolak (kode $kode)" test "$kode" -ne 0
DATABASE_URI="$PGHOST_URI/$DST" TUJUAN_URI="$PGHOST_URI/$DST" ENV_PROD=/tidak/ada bash "$DIR/restore.sh" "$BERKAS" >/dev/null 2>&1; kode=$?
cek "sama dengan env DATABASE_URI ditolak (kode $kode)" test "$kode" -ne 0
TUJUAN_URI="postgresql://u:p@ep-abc-123.ap-southeast-1.aws.neon.tech/neondb?sslmode=require" ENV_PROD=/tidak/ada bash "$DIR/restore.sh" "$BERKAS" >/dev/null 2>&1; kode=$?
cek "host neon.tech ditolak tanpa --yakin (kode $kode)" test "$kode" -ne 0
out="$(TUJUAN_URI="$PGHOST_URI/$DST" ENV_PROD="$KERJA/env.prod" bash "$DIR/restore.sh" "$BERKAS" 2>&1)"
cek "pesan menyebut --yakin" grep -q -- '--yakin' <<<"$out"
TUJUAN_URI="$PGHOST_URI/$DST" ENV_PROD="$KERJA/env.prod" bash "$DIR/restore.sh" --yakin --timpa "$BERKAS" >/dev/null 2>&1; kode=$?
cek "dengan --yakin --timpa lolos (kode $kode)" test "$kode" -eq 0
a="$(psql_q "$DST" "SELECT count(*) FROM produk")"
cek "data tetap utuh setelah timpa ($a baris)" test "$a" -eq 7
env -u TUJUAN_URI bash "$DIR/restore.sh" "$BERKAS" </dev/null >/dev/null 2>&1; kode=$?
cek "tanpa URI tujuan ditolak (kode $kode)" test "$kode" -ne 0

# garis miring di akhir URI dan query tidak boleh mengelabui deteksi
TUJUAN_URI="$PGHOST_URI/$DST/?sslmode=disable" ENV_PROD="$KERJA/env.prod" bash "$DIR/restore.sh" "$BERKAS" >/dev/null 2>&1; kode=$?
cek "URI dengan '/' di akhir tetap terdeteksi produksi (kode $kode)" test "$kode" -ne 0
printf 'DATABASE_URI=%s/%s/\n' "$PGHOST_URI" "$DST" > "$KERJA/env.prod2"
TUJUAN_URI="$PGHOST_URI/$DST" ENV_PROD="$KERJA/env.prod2" bash "$DIR/restore.sh" "$BERKAS" >/dev/null 2>&1; kode=$?
cek ".env.prod dengan '/' di akhir tetap terdeteksi (kode $kode)" test "$kode" -ne 0

echo "== Uji 4b: URI/kata sandi tidak pernah ada di argumen perintah"
# shim `docker`: mencatat seluruh argv ke log, lalu menahan 1,5 detik agar proses pasti hidup
# saat `ps` diperiksa, lalu meneruskan ke docker asli.
DOCKER_ASLI="$(command -v docker)"
mkdir -p "$KERJA/shim"
cat > "$KERJA/shim/docker" <<SHIM
#!/usr/bin/env bash
printf '%s\n' "\$*" >> "$KERJA/docker-argv.log"
sleep 1.5
exec "$DOCKER_ASLI" "\$@"
SHIM
chmod +x "$KERJA/shim/docker"
: > "$KERJA/docker-argv.log"
RAHASIA="postgres:postgres@"
pantau_ps() { # $1 = berkas hasil; memeriksa ps berkali-kali selagi shim hidup
  local bocor=0 i
  for i in $(seq 1 12); do
    # shellcheck disable=SC2009  # perlu argumen lengkap proses, pgrep tidak cocok
    ps -eo args | grep -F -e "$RAHASIA" -e "PGPASSWORD=" | grep -v -e grep -e uji-lokal >/dev/null && bocor=1
    sleep 0.2
  done
  echo "$bocor" > "$1"
}
PATH="$KERJA/shim:$PATH" TUJUAN_URI="$PGHOST_URI/$DST" bash "$DIR/restore.sh" --yakin --timpa "$BERKAS" >/dev/null 2>&1 &
pantau_ps "$KERJA/bocor1"; wait
PATH="$KERJA/shim:$PATH" BACKUP_LOCAL_DIR="$KERJA/bk-shim" bash "$DIR/backup.sh" >/dev/null 2>&1 &
pantau_ps "$KERJA/bocor2"; wait
R2_SECRET_RAHASIA="rahasia-r2-uji-$SUF"
PATH="$KERJA/shim:$PATH" R2_BACKUP_BUCKET=b R2_BACKUP_ENDPOINT=http://127.0.0.1:9 R2_BACKUP_ACCESS_KEY_ID=kunci-uji-$SUF R2_BACKUP_SECRET_ACCESS_KEY="$R2_SECRET_RAHASIA" bash "$DIR/backup.sh" >/dev/null 2>&1
cek "log docker tidak memuat password/URI" bash -c '! grep -q -e "postgres:postgres" -e "@127.0.0.1" -e "$1" -e "kunci-uji-$2" "$3"' _ "$R2_SECRET_RAHASIA" "$SUF" "$KERJA/docker-argv.log"
cek "log docker memang terisi (shim bekerja: $(wc -l < "$KERJA/docker-argv.log") panggilan)" test "$(wc -l < "$KERJA/docker-argv.log")" -ge 4
cek "log docker memuat -e PGPASSWORD tanpa nilai" grep -q -e '-e PGPASSWORD' "$KERJA/docker-argv.log"
cek "ps restore.sh bersih dari rahasia" test "$(cat "$KERJA/bocor1")" = 0
cek "ps backup.sh bersih dari rahasia" test "$(cat "$KERJA/bocor2")" = 0

echo "== Uji 4c: parser URI (uri.sh)"
# shellcheck source=uri.sh
. "$DIR/uri.sh"
pg_dari_uri 'postgresql://us%40er:p%3Aa%26s%2Fs%25w%5Cx@ep-abc.ap-southeast-1.aws.neon.tech:6543/db%20n/?sslmode=require&channel_binding=require'
cek "user didekode" test "$PGUSER" = 'us@er'
cek "password didekode (: & / % \\)" test "$PGPASSWORD" = 'p:a&s/s%w\x'
cek "host, port, db" test "$PGHOST:$PGPORT/$PGDATABASE" = 'ep-abc.ap-southeast-1.aws.neon.tech:6543/db n'
cek "sslmode + channel_binding" test "$PGSSLMODE/$PGCHANNELBINDING" = 'require/require'
pg_dari_uri 'postgresql://postgres@localhost/x'
cek "tanpa password/port: PGPASSWORD kosong" test -z "${PGPASSWORD:-}" -a -z "${PGPORT:-}"
cek "parameter tak dikenal ditolak" bash -c '. "$1"; ! pg_dari_uri "postgresql://u:p@h/d?foo=bar" 2>/dev/null' _ "$DIR/uri.sh"
cek "PG_DOCKER_ENV hanya nama, tanpa nilai" bash -c '. "$1"; pg_dari_uri "postgresql://u:rahasia@h/d"; [[ "${PG_DOCKER_ENV[*]}" != *rahasia* ]]' _ "$DIR/uri.sh"

echo "== Uji 5: shellcheck"
if command -v shellcheck >/dev/null; then SC=(shellcheck -x -P "$DIR"); else SC=(docker run --rm -v "$DIR/..:/mnt" koalaman/shellcheck:stable -x -P /mnt/backup); P=/mnt/; fi
P="${P:-$DIR/../}"
cek "backup.sh bersih" "${SC[@]}" "${P}backup/backup.sh"
cek "restore.sh bersih" "${SC[@]}" "${P}backup/restore.sh"
cek "cf-firewall.sh bersih" "${SC[@]}" "${P}cf-firewall.sh"
cek "uri.sh bersih" "${SC[@]}" "${P}backup/uri.sh"
cek "r2.sh bersih" "${SC[@]}" "${P}backup/r2.sh"
cek "uji-lokal.sh bersih" "${SC[@]}" "${P}backup/uji-lokal.sh"

echo
if [ "$GAGAL" -eq 0 ]; then echo "SEMUA UJI LULUS"; else echo "ADA UJI GAGAL"; fi
exit "$GAGAL"
