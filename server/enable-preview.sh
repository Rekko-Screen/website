#!/bin/bash
# Waits for the DNS record, gets the certificate, turns the preview on, then stops its own timer.
set -euo pipefail
host=staging.rekkoscreen.com
ip=$(ip -4 route get 1.1.1.1 | grep -oP 'src \K\S+')
seen=$(dig +short +time=3 +tries=1 "$host" @1.1.1.1 | tail -1)
if [ "$seen" != "$ip" ]; then echo "$host does not point to $ip yet"; exit 0; fi
certbot certonly --webroot -w /var/www/letsencrypt -n --cert-name staging-rekkoscreen-com -d "$host"
install -m 644 /opt/rekko-site/nginx/preview.conf /etc/nginx/conf.d/rekko-preview.conf
if ! nginx -t; then rm /etc/nginx/conf.d/rekko-preview.conf; exit 1; fi
systemctl reload nginx
systemctl disable --now rekko-preview-cert.timer
echo "https://$host is on"
