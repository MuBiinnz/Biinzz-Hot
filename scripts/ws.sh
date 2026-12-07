#!/usr/bin/env bash
# Pembuat entri workspace + generator INDEX.md. Lihat docs/STRUKTUR.md.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TODAY="$(date +%F)"
cd "$ROOT"

usage() {
  cat <<EOF
Pakai: scripts/ws.sh <perintah> [nama]
  hari                 buat catatan harian hari ini
  workstream <nama>    buat workstream baru dari template
  keputusan <topik>    buat catatan keputusan
  arsip <nama>         pindahkan workstream ke 04-arsip/
  index                tulis ulang INDEX.md
EOF
  exit 1
}

slug() { echo "$1" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+|-+$//g'; }

fill() { # fill <template> <tujuan> <nama>
  sed -e "s/{{TANGGAL}}/$TODAY/g" -e "s/{{NAMA}}/$3/g" "$1" > "$2"
}

index() {
  {
    echo "# Index Workspace"
    echo
    echo "_Dibuat otomatis oleh \`scripts/ws.sh index\`. Jangan edit manual._"
    echo
    echo "- Aturan paten: [AGENTS.md](AGENTS.md)"
    echo "- Master plan: [docs/MASTER-PLAN.md](docs/MASTER-PLAN.md)"
    echo "- Struktur: [docs/STRUKTUR.md](docs/STRUKTUR.md)"
    echo
    echo "## Workstream aktif"
    echo
    found=0
    for d in 02-workstreams/*/; do
      [ -d "$d" ] || continue
      n="$(basename "$d")"
      status="$(grep -m1 '^\- \*\*Status:\*\*' "$d/README.md" 2>/dev/null | sed 's/.*\*\* //')"
      echo "- [$n]($d) — ${status:-?}"
      found=1
    done
    [ $found = 1 ] || echo "_Belum ada._"
    echo
    echo "## Catatan harian terbaru"
    echo
    files="$(find 01-harian -name '*.md' 2>/dev/null | sort -r | head -7)"
    if [ -n "$files" ]; then
      while read -r f; do echo "- [$(basename "$f" .md)]($f)"; done <<< "$files"
    else
      echo "_Belum ada._"
    fi
    echo
    echo "## Arsip"
    echo
    found=0
    for d in 04-arsip/*/; do
      [ -d "$d" ] || continue
      echo "- [$(basename "$d")]($d)"
      found=1
    done
    [ $found = 1 ] || echo "_Kosong._"
  } > INDEX.md
  echo "INDEX.md diperbarui"
}

cmd="${1:-}"
case "$cmd" in
  hari)
    dir="01-harian/${TODAY:0:4}/${TODAY:5:2}"
    f="$dir/$TODAY.md"
    mkdir -p "$dir"
    if [ -e "$f" ]; then echo "Sudah ada: $f"; else fill templates/harian.md "$f" ""; echo "Dibuat: $f"; fi
    ;;
  workstream)
    [ -n "${2:-}" ] || usage
    n="$(slug "$2")"; d="02-workstreams/$n"
    [ -e "$d" ] && { echo "Sudah ada: $d"; exit 1; }
    mkdir -p "$d/catatan" "$d/hasil"
    touch "$d/catatan/.gitkeep" "$d/hasil/.gitkeep"
    fill templates/workstream/README.md "$d/README.md" "$n"
    fill templates/workstream/LOG.md "$d/LOG.md" "$n"
    echo "Dibuat: $d"
    ;;
  keputusan)
    [ -n "${2:-}" ] || usage
    n="$(slug "$2")"; f="03-pengetahuan/keputusan/$TODAY-$n.md"
    [ -e "$f" ] && { echo "Sudah ada: $f"; exit 1; }
    fill templates/keputusan.md "$f" "$n"
    echo "Dibuat: $f"
    ;;
  arsip)
    [ -n "${2:-}" ] || usage
    n="$(slug "$2")"
    [ -d "02-workstreams/$n" ] || { echo "Tidak ditemukan: 02-workstreams/$n"; exit 1; }
    git mv "02-workstreams/$n" "04-arsip/$n" 2>/dev/null || mv "02-workstreams/$n" "04-arsip/$n"
    echo "Diarsipkan: 04-arsip/$n"
    ;;
  index) ;;
  *) usage ;;
esac

index
