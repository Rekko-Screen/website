#!/bin/bash
# Runs nginx with the real settings, a throwaway certificate and two tiny sites. Run as root, in CI.
set -euo pipefail
cd "$(dirname "$0")/.."
root=/var/lib/rekko-site
for v in live preview; do
  mkdir -p "$root/current/$v/download" "$root/current/$v/assets" "$root/data"
  echo "$v home" > "$root/current/$v/index.html"
  echo "$v download" > "$root/current/$v/download/index.html"
  echo "not here" > "$root/current/$v/404.html"
  echo "1" > "$root/current/$v/assets/a.js"
done
echo '[]' > "$root/data/releases.json"
for name in rekkoscreen-com staging-rekkoscreen-com; do
  mkdir -p "/etc/letsencrypt/live/$name"
  openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=test \
    -keyout "/etc/letsencrypt/live/$name/privkey.pem" -out "/etc/letsencrypt/live/$name/fullchain.pem" 2>/dev/null
done
rm -f /etc/nginx/sites-enabled/default
cp server/nginx/rekko-site.inc /etc/nginx/
cp server/nginx/{http,live,preview}.conf /etc/nginx/conf.d/
nginx -t
systemctl restart nginx

fail=0
# check <address> <expected status> [expected text in the headers or the page]
check() {
  local host=${1#*://} out
  host=${host%%/*}
  out=$(curl -sk -i --resolve "$host:443:127.0.0.1" --resolve "$host:80:127.0.0.1" "$1")
  if grep -qE "^HTTP/[0-9.]+ $2" <<< "$out" && grep -qiF -- "${3:-}" <<< "$out"; then echo "ok   $1 $2 ${3:-}"
  else echo "FAIL $1, expected $2 ${3:-}"; head -12 <<< "$out"; fail=1; fi
}
check https://rekkoscreen.com/ 200 "live home"
check https://rekkoscreen.com/download 200 "live download"
check https://rekkoscreen.com/ 200 "strict-transport-security"
check https://rekkoscreen.com/ 200 "cache-control: no-cache"
check https://rekkoscreen.com/assets/a.js 200 "max-age=31536000"
check https://rekkoscreen.com/assets/a.js 200 "x-content-type-options: nosniff"
check https://rekkoscreen.com/data/releases.json 200 "application/json"
check https://rekkoscreen.com/nope 404 "not here"
check https://rekkoscreen.com/admin 404
check https://www.rekkoscreen.com/help 301 "location: https://rekkoscreen.com/help"
check http://rekkoscreen.com/help 301 "location: https://rekkoscreen.com/help"
check https://staging.rekkoscreen.com/ 200 "preview home"
check https://staging.rekkoscreen.com/ 200 "x-robots-tag: noindex"
check https://staging.rekkoscreen.com/admin 502 # sent to the service, which does not run here
exit $fail
