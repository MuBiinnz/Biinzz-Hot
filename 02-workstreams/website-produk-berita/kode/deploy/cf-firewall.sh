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

iptables -N DOCKER-USER 2>/dev/null || true
iptables -F DOCKER-USER
iptables -A DOCKER-USER -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN
for port in 80 443; do
  for net in $V4; do
    iptables -A DOCKER-USER -i "$IFACE" -s "$net" -p tcp -m conntrack --ctorigdstport "$port" -j RETURN
  done
  iptables -A DOCKER-USER -i "$IFACE" -p tcp -m conntrack --ctorigdstport "$port" -j DROP
done
iptables -A DOCKER-USER -i "$IFACE" -p udp -m conntrack --ctorigdstport 443 -j DROP
iptables -A DOCKER-USER -j RETURN
echo "DOCKER-USER diatur: 80/443 hanya dari Cloudflare lewat $IFACE"
