#!/usr/bin/env bash
# Batasi akses web (port 80/443) ke kontainer Docker hanya dari IP Cloudflare.
# Aturan ditaruh di rantai DOCKER-USER karena ufw tidak mengatur port yang dipublikasikan Docker.
# Dipasang sebagai /usr/local/sbin/biinzz-cf-firewall.sh dan dijalankan systemd tiap boot/docker restart.
# Lihat RUNBOOK bagian 12.
set -euo pipefail

IFACE="${IFACE:-$(ip -o route show default | awk '{print $5; exit}')}"
[ -n "$IFACE" ] || { echo "antarmuka jaringan publik tidak ditemukan" >&2; exit 1; }

V4="$(curl -fsS --max-time 20 https://www.cloudflare.com/ips-v4)"
[ -n "$V4" ] || { echo "daftar IP Cloudflare kosong" >&2; exit 1; }

# Ruleset disusun dulu dalam satu berkas, lalu dipasang sekaligus dengan iptables-restore --noflush
# (atomik untuk tabel filter). Gagal ambil daftar IP di atas berarti skrip berhenti SEBELUM
# menyentuh iptables, jadi rantai tidak pernah dikosongkan setengah jalan.
ATURAN="$(mktemp)"
trap 'rm -f "$ATURAN"' EXIT
{
  echo "*filter"
  echo ":DOCKER-USER - [0:0]"
  echo "-F DOCKER-USER"
  echo "-A DOCKER-USER -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN"
  for port in 80 443; do
    for net in $V4; do
      case "$net" in */*) ;; *) echo "bukan CIDR: $net" >&2; exit 1 ;; esac
      echo "-A DOCKER-USER -i $IFACE -s $net -p tcp -m conntrack --ctorigdstport $port -j RETURN"
    done
    echo "-A DOCKER-USER -i $IFACE -p tcp -m conntrack --ctorigdstport $port -j DROP"
  done
  echo "-A DOCKER-USER -i $IFACE -p udp -m conntrack --ctorigdstport 443 -j DROP"
  echo "-A DOCKER-USER -j RETURN"
  echo "COMMIT"
} > "$ATURAN"
iptables -N DOCKER-USER 2>/dev/null || true
iptables-restore --noflush < "$ATURAN"
echo "DOCKER-USER diatur: 80/443 hanya dari Cloudflare lewat $IFACE"
