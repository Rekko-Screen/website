# Shared by the live site and the preview. "expires" is used instead of add_header
# inside locations, so the headers of the server block stay in place.
index index.html;
error_page 404 /404.html;
etag on;
expires -1;
gzip on; gzip_vary on; gzip_min_length 1024;
gzip_types text/css application/javascript text/javascript application/json image/svg+xml application/xml text/plain;
add_header X-Content-Type-Options nosniff always;
add_header X-Frame-Options SAMEORIGIN always;
add_header Referrer-Policy strict-origin-when-cross-origin always;
location / { try_files $uri $uri/index.html =404; }
location /assets/ { expires 1y; try_files $uri =404; }
location ~ ^/(captures|film|logo)/ { expires 1h; try_files $uri =404; }
location = /data/releases.json { alias /var/lib/rekko-site/data/releases.json; }
