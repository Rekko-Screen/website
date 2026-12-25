#!/bin/bash
# Installs or updates the service. Run as root on the server, from a copy of this folder.
# The first run needs /etc/rekko-site.env with ADMIN_PASSWORD_HASH and SESSION_SECRET.
set -euo pipefail
cd "$(dirname "$0")"
test -s /etc/rekko-site.env || { echo "Create /etc/rekko-site.env first (see README.md)"; exit 1; }
id rekko-site >/dev/null 2>&1 || useradd --system --home-dir /var/lib/rekko-site --shell /usr/sbin/nologin rekko-site
mkdir -p /opt/rekko-site /var/www/letsencrypt
for d in admin nginx; do rm -rf "/opt/rekko-site/$d"; cp -r "$d" /opt/rekko-site/; done
install -m 644 index.mjs deploy.mjs /opt/rekko-site/
install -m 755 enable-preview.sh /opt/rekko-site/
chown -R root:root /opt/rekko-site
install -m 644 rekko-site.service rekko-preview-cert.service rekko-preview-cert.timer /etc/systemd/system/

install -m 644 nginx/rekko-site.inc /etc/nginx/rekko-site.inc
install -m 644 nginx/http.conf /etc/nginx/conf.d/rekko-http.conf
nginx -t && systemctl reload nginx
if [ ! -e /etc/letsencrypt/live/rekkoscreen-com ]; then
  certbot certonly --webroot -w /var/www/letsencrypt -n --cert-name rekkoscreen-com -d rekkoscreen.com -d www.rekkoscreen.com
fi
install -m 644 nginx/live.conf /etc/nginx/conf.d/rekko-live.conf
if [ -e /etc/nginx/conf.d/rekko-preview.conf ]; then install -m 644 nginx/preview.conf /etc/nginx/conf.d/rekko-preview.conf; fi
nginx -t && systemctl reload nginx

systemctl daemon-reload
systemctl enable rekko-site.service
systemctl restart rekko-site.service
if [ ! -e /etc/nginx/conf.d/rekko-preview.conf ]; then systemctl enable --now rekko-preview-cert.timer; fi
