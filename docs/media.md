---
sidebar_position: 6
tags: [media]
last_update:
  date: 2026-03-04
  author: Stafloker
---

# Media

Setting up media servers for your homelab.

## Jellyfin

Free and open-source media server.

```bash
# Add Jellyfin repository (Debian/Ubuntu)
curl -fsSL https://repo.jellyfin.org/install-debuntu.sh | bash

# Start and enable
systemctl enable --now jellyfin
```

Access at `http://your-server:8096`.

## Plex

```bash
# Download and install Plex Media Server
wget https://downloads.plex.tv/plex-media-server-new/latest/debian/plexmediaserver_amd64.deb
dpkg -i plexmediaserver_amd64.deb

systemctl enable --now plexmediaserver
```

Access at `http://your-server:32400/web`.

## Storage Permissions

Ensure the media server user can read your media files:

```bash
# For Jellyfin
chown -R jellyfin:jellyfin /media/library

# Or add the service user to your media group
usermod -aG media jellyfin
```

## Reverse Proxy with Nginx

```nginx
server {
    listen 80;
    server_name media.yourdomain.com;

    location / {
        proxy_pass http://localhost:8096;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```
