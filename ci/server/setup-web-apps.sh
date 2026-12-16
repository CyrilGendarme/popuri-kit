#!/bin/bash
# ci/server/setup-web-apps.sh: run once, as root, on the web server (the Popuri VPS).
#
# Creates the user `popuri-apps` whose SSH key (GitHub secret WEB_DEPLOY_SSH_KEY of each app
# repository) can only rsync into /var/www/popuri-apps (rrsync, write-only), then prints the
# nginx block that serves each app at https://popuri.fm/app/<app-id>/.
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

cat <<'NGINX'
Done. Add this inside the HTTPS server block of popuri.fm (then: nginx -t && systemctl reload nginx):

    # Popuri web apps, one folder per app id, copied by GitHub Actions (popuri-kit/ci)
    location = /app { return 301 /app/; }
    location /app/ {
        alias /var/www/popuri-apps/;
        index index.html;
        try_files $uri $uri/ =404;
        # Built files carry a hash in their name: cache them; index.html always revalidates
        location ~* /assets/ { expires 1y; add_header Cache-Control "public, immutable"; }
        location ~* index\.html$ { add_header Cache-Control "no-cache"; }
        # .wasm (the MP3 encoder) must be served as application/wasm: check that the
        # server's mime.types has it (nginx >= 1.21 does)
    }
NGINX
