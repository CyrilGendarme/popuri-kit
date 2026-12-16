#!/bin/bash
# ci/server/setup-web-apps.sh: run once, as root, on the web server (the Popuri VPS).
#
# Creates the user `popuri-apps` whose SSH key (GitHub secret WEB_DEPLOY_SSH_KEY of each app
# repository) can only rsync into /var/www/popuri-apps (rrsync, write-only), and the nginx site
# that serves each app at https://<app-id>.popuri.fm/ from /var/www/popuri-apps/<app-id>/, then
# gets the certificates with certbot (when installed).
#
# DNS first: an A record per app (or one wildcard *.popuri.fm) pointing to this server.
#
# Usage: sudo bash setup-web-apps.sh "ssh-ed25519 AAAA... popuri-apps-ci"
#   (make the key pair with: ssh-keygen -t ed25519 -N "" -C popuri-apps-ci -f popuri-apps-ci)

set -euo pipefail
PUBKEY="${1:?give the public key of the CI deploy key}"
ROOT=/var/www/popuri-apps
USER_NAME=popuri-apps

command -v rsync >/dev/null || apt-get install -y rsync
RRSYNC=$(command -v rrsync || true)
if [ -z "$RRSYNC" ] && [ -f /usr/share/doc/rsync/scripts/rrsync.gz ]; then
  gunzip -c /usr/share/doc/rsync/scripts/rrsync.gz > /usr/local/bin/rrsync && chmod 755 /usr/local/bin/rrsync
  RRSYNC=/usr/local/bin/rrsync
fi
[ -n "$RRSYNC" ] || { echo "rrsync not found (needs rsync >= 3.2.4, or its scripts/rrsync)"; exit 1; }

id "$USER_NAME" >/dev/null 2>&1 || useradd --system --create-home --shell /bin/bash "$USER_NAME"
install -d -o "$USER_NAME" -g "$USER_NAME" -m 755 "$ROOT"
install -d -o "$USER_NAME" -g "$USER_NAME" -m 700 "/home/$USER_NAME/.ssh"
# -wo: write only (no download of the server's files); restrict: no shell, no forwarding
printf 'command="%s -wo %s",restrict %s\n' "$RRSYNC" "$ROOT" "$PUBKEY" > "/home/$USER_NAME/.ssh/authorized_keys"
chown "$USER_NAME:$USER_NAME" "/home/$USER_NAME/.ssh/authorized_keys"
chmod 600 "/home/$USER_NAME/.ssh/authorized_keys"

# Static web apps (the ids of popuri-kit/apps.json that have a web build)
APPS="${APPS:-live-voice-enhancer voice-to-midi beatmatched easy-45-to-33}"
DOMAIN="${DOMAIN:-popuri.fm}"
names=""; for a in $APPS; do names="$names $a.$DOMAIN"; install -d -o "$USER_NAME" -g "$USER_NAME" -m 755 "$ROOT/$a"; done

SITE=/etc/nginx/sites-available/popuri-apps
cat > "$SITE" <<NGINX
# Popuri web apps: <app-id>.$DOMAIN -> $ROOT/<app-id>/, copied by GitHub Actions (popuri-kit/ci)

# Rate limiting per client IP, as in flask-react-template (infra/nginx/default.conf.template).
# Static files only (all the apps compute in the browser): a page load is a few dozen requests,
# far below these; a flood gets 429. Zone names unique to this site (http context, shared).
limit_req_zone \$binary_remote_addr zone=popuri_apps_req:10m rate=30r/s;
limit_conn_zone \$binary_remote_addr zone=popuri_apps_conn:10m;

server {
    listen 80;
    listen [::]:80;
    server_name$names;
    # The first label of the host name is the folder
    set \$app "";
    if (\$host ~* ^([a-z0-9-]+)\.) { set \$app \$1; }
    root $ROOT/\$app;
    index index.html;

    limit_req zone=popuri_apps_req burst=100 nodelay;
    limit_conn popuri_apps_conn 30;
    limit_req_status 429;
    limit_conn_status 429;
    # Slow clients (slowloris) and oversized requests: static GETs need neither
    client_header_timeout 10s;
    client_body_timeout 10s;
    send_timeout 10s;
    client_max_body_size 1k;
    server_tokens off;
    # Read only: no other method reaches the files
    if (\$request_method !~ ^(GET|HEAD)\$) { return 405; }
    location / { try_files \$uri \$uri/ =404; }
    # Built files carry a hash in their name: cached for a year; index.html always revalidated
    location /assets/ { expires 1y; add_header Cache-Control "public, immutable"; try_files \$uri =404; }
    location = /index.html { add_header Cache-Control "no-cache"; }
    # .wasm (the MP3 encoder) must be served as application/wasm: nginx >= 1.21 mime.types has it
}
NGINX
ln -sf "$SITE" /etc/nginx/sites-enabled/popuri-apps
nginx -t && systemctl reload nginx

if command -v certbot >/dev/null; then
  # Adds the HTTPS server and the HTTP -> HTTPS redirect to the site above
  certbot --nginx --non-interactive --agree-tos --register-unsafely-without-email --redirect --expand $(for n in $names; do printf -- '-d %s ' "$n"; done)
else
  echo "certbot not installed: install it (apt install certbot python3-certbot-nginx), then run:"
  echo "  certbot --nginx --redirect$(for n in $names; do printf ' -d %s' "$n"; done)"
fi
echo "Done:$names"
