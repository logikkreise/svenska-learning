#!/usr/bin/env bash
# Einmalige Einrichtung der Konten auf dem Server.
# Aufruf: sudo bash setup-konten.sh NAME1 NAME2
# Erzeugt für jedes Konto einen zufälligen Zugangscode und gibt ihn aus.
# Erneut aufrufen, um Konten hinzuzufügen oder Codes zu erneuern (bestehende Codes anderer Konten bleiben).
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Bitte mit sudo ausführen."; exit 1; }
[ $# -ge 1 ] || { echo "Aufruf: sudo bash $0 NAME1 [NAME2 ...]"; exit 1; }
nginx -V 2>&1 | grep -q http_dav_module || { echo "nginx ohne http_dav_module – bitte melden."; exit 1; }

CONF=/etc/nginx/conf.d/svenska-konten.conf
CODES=/root/svenska-zugangscodes.txt
touch "$CODES"; chmod 600 "$CODES"

for u in "$@"; do
  [[ "$u" =~ ^[a-z0-9_-]+$ ]] || { echo "Ungültiger Name: $u (erlaubt: a-z 0-9 - _)"; exit 1; }
  code=$(head -c 18 /dev/urandom | base64 | tr '+/' 'kq' | tr -d '=' | cut -c1-24)
  # alten Code dieses Kontos ersetzen
  sed -i "/ $u\$/d" "$CODES"
  echo "$code $u" >> "$CODES"
done

{
  echo "# Automatisch erzeugt von setup-konten.sh – Zugangscode → Konto"
  echo "map \$http_x_svenska_code \$svenska_konto {"
  echo "    default \"\";"
  while read -r code u; do [ -n "$code" ] && echo "    \"$code\" $u;"; done < "$CODES"
  echo "}"
  echo "limit_req_zone \$binary_remote_addr zone=svenska_sync:1m rate=30r/m;"
} > "$CONF"
chmod 640 "$CONF"; chown root:root "$CONF"

install -d -o www-data -g www-data -m 750 /var/lib/svenska /var/lib/svenska/sync

echo
echo "Zugangscodes (auch gespeichert in $CODES, nur für root lesbar):"
for u in "$@"; do grep " $u\$" "$CODES" | awk '{print "  " $2 ": " $1}'; done
echo
echo "Nächster Schritt: Inhalt von deploy/nginx-konten.conf in den 443-server-Block einfügen, dann:"
echo "  sudo nginx -t && sudo systemctl reload nginx"
