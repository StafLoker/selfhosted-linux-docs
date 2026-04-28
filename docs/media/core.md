---
sidebar_position: 2
sidebar_label: Core
description: Self-hosted media stack — Jellyfin, qBittorrent, Jackett, Radarr, Sonarr, Seerr, and jfmo, etc...
tags: [media]
last_update:
  date: 2026-03-05
  author: Stafloker
---

## 1. Media directory

Shared directory structure and group permissions so every service in the stack can read and write each other's files.

```bash
sudo mkdir -p /data/media/{download/incomplete,download/manual,movies,tv}
sudo groupadd --system media
```

Set ownership and permissions. Each service runs as its own system user in the `media` group. The `g+s` flag ensures new files inherit the group, so all services can read each other's files:

```bash
sudo chown -R :media /data/media
sudo chmod -R 775 /data/media
sudo chmod g+s /data/media
sudo chmod g+s /data/media/download
sudo chmod g+s /data/media/download/manual
sudo chmod g+s /data/media/download/incomplete
sudo chmod g+s /data/media/movies
sudo chmod g+s /data/media/tv
```

## 2. Jellyfin

**Jellyfin** is the media server — it streams your movies and TV shows to any device. Everything else in the stack feeds content into it.

```bash
curl https://repo.jellyfin.org/install-debuntu.sh | sudo bash
```

Add Jellyfin to the `media` group so it can read files created by other services:

```bash
sudo usermod -a -G media jellyfin
```

Edit the Jellyfin systemd unit to run with the `media` group:

```bash
sudo vim /usr/lib/systemd/system/jellyfin.service
```

```ini title="/usr/lib/systemd/system/jellyfin.service (Service section)"
[Service]
User=jellyfin
Group=media
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now jellyfin.service
sudo systemctl status jellyfin.service
```

## 3. qBittorrent

**qBittorrent** is the download client. Radarr and Sonarr send torrent jobs here, and it saves completed files to `/data/media/download`.

```bash
sudo apt install qbittorrent-nox -y
sudo adduser --system --group --home /var/lib/qbittorrent qbittorrent
sudo usermod -a -G media qbittorrent
sudo systemctl enable --now qbittorrent-nox@qbittorrent
sudo journalctl -u qbittorrent-nox@qbittorrent -n 50 | grep -i "temporary password"
```

Set the umask so downloaded files are group-writable:

```bash
sudo systemctl edit qbittorrent-nox@qbittorrent
```

```ini title="override.conf"
[Service]
UMask=0002
```

```bash
sudo systemctl daemon-reload
sudo systemctl restart qbittorrent-nox@qbittorrent
```

## 4. Jackett

**Jackett** acts as a proxy between Radarr/Sonarr and torrent trackers, translating tracker-specific search APIs into a standard format both *arr apps understand.

```bash
cd /opt
f=Jackett.Binaries.LinuxAMDx64.tar.gz
sudo wget -Nc https://github.com/Jackett/Jackett/releases/latest/download/"$f"
sudo tar -xzf "$f"
sudo rm -f "$f"
cd Jackett*

sudo useradd -r -s /bin/false -d /opt/Jackett jackett
sudo chown -R jackett:jackett /opt/Jackett
sudo ./install_service_systemd.sh
```

Edit the service file to run as the `jackett` user:

```bash
sudo vim /etc/systemd/system/jackett.service
```

```ini title="/etc/systemd/system/jackett.service"
[Unit]
Description=Jackett Daemon
After=network.target

[Service]
SyslogIdentifier=jackett
Restart=always
RestartSec=5
Type=simple
User=jackett
Group=jackett
WorkingDirectory=/opt/Jackett
Environment="DOTNET_EnableDiagnostics=0"
ExecStart=/bin/sh "/opt/Jackett/jackett_launcher.sh"
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now jackett
sudo systemctl status jackett
```

## 5. Radarr

**Radarr** manages your movie library — it monitors for wanted movies, searches Jackett for torrents, sends them to qBittorrent, and organises the downloaded files.

```bash
sudo apt install curl sqlite3 -y
cd /opt
sudo wget --content-disposition 'http://radarr.servarr.com/v1/update/master/updatefile?os=linux&runtime=netcore&arch=x64'
sudo tar -xvzf Radarr*.linux*.tar.gz
sudo rm Radarr*.linux*.tar.gz

sudo useradd -r -s /bin/false radarr
sudo usermod -a -G media radarr
sudo chown -R radarr:radarr /opt/Radarr
sudo mkdir -p /var/lib/radarr
sudo chown -R radarr:radarr /var/lib/radarr
```

```bash
sudo vim /etc/systemd/system/radarr.service
```

```ini title="/etc/systemd/system/radarr.service"
[Unit]
Description=Radarr Daemon
After=syslog.target network.target

[Service]
User=radarr
Group=media
Type=simple
ExecStart=/opt/Radarr/Radarr -nobrowser -data=/var/lib/radarr/
TimeoutStopSec=20
KillMode=process
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now radarr
sudo systemctl status radarr
```

## 6. Sonarr

**Sonarr** does the same as Radarr but for TV series — it tracks episodes, downloads them automatically, and keeps your TV library up to date.

```bash
curl -o- https://raw.githubusercontent.com/Sonarr/Sonarr/develop/distribution/debian/install.sh | sudo bash
```

The installer creates the `sonarr` user automatically. Add it to the `media` group and fix ownership:

```bash
sudo usermod -aG media sonarr
sudo chown -R sonarr:sonarr /opt/Sonarr
sudo chown -R sonarr:sonarr /var/lib/sonarr
```

Edit the service file so Sonarr runs with `Group=media`:

```bash
sudo vim /etc/systemd/system/sonarr.service
```

```ini title="/etc/systemd/system/sonarr.service (Service section)"
[Service]
User=sonarr
Group=media
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now sonarr
sudo systemctl status sonarr
```

## 7. Seerr

**Seerr** is the user-facing request portal — users browse and request movies or shows, and Seerr forwards those requests to Radarr or Sonarr automatically.

```bash
sudo mkdir -p /opt/seerr
sudo mkdir -p /var/lib/seerr/config
sudo chown -R 1000:1000 /var/lib/seerr
```

```bash
sudo vim /opt/seerr/docker-compose.yaml
```

```yaml title="/opt/seerr/docker-compose.yaml"
services:
  seerr:
    image: ghcr.io/seerr-team/seerr:latest
    init: true
    container_name: seerr
    environment:
      - LOG_LEVEL=debug
      - TZ=Europe/Madrid
      - PORT=5055
    env_file:
      - .env
    networks:
      - seerr-network
    ports:
      - "7721:5055"
    volumes:
      - /var/lib/seerr/config:/app/config
    healthcheck:
      test: wget --no-verbose --tries=1 --spider http://localhost:5055/api/v1/status || exit 1
      start_period: 20s
      timeout: 3s
      interval: 15s
      retries: 3
    restart: unless-stopped

networks:
  seerr-network:
    driver: bridge
    ipam:
      config:
        - subnet: 172.23.0.0/16
          gateway: 172.23.0.1
```

Create the database:

```bash
sudo -u postgres psql
```

```sql
CREATE USER seerr WITH PASSWORD '<password>' LOGIN;
CREATE DATABASE seerr OWNER seerr;
GRANT ALL PRIVILEGES ON DATABASE seerr TO seerr;
```

Allow the Seerr Docker network to reach PostgreSQL:

```bash
sudo vim /etc/postgresql/$(ls /etc/postgresql)/main/pg_hba.conf
```

```conf
# Seerr Docker network
host    all    all    172.23.0.0/16    md5
```

```bash
sudo systemctl restart postgresql
sudo iptables -A INPUT -s 172.23.0.0/16 -p tcp --dport 5432 -j ACCEPT
sudo iptables-save > /etc/iptables/rules.v4
```

```bash
sudo docker compose -f /opt/seerr/docker-compose.yaml up -d
```

## 9. Configuration order

With all services installed, wire them together in the correct order so each one can discover the next.

Once all services are running, configure them in this order:

1. **qBittorrent** — set the download path to `/data/media/download/incomplete` and the completed path to `/data/media/download`
2. **Jackett** — add your torrent trackers and set an admin password
3. **Radarr** — set root folder to `/data/media/movies`, configure quality profiles, add qBittorrent as download client, add Jackett as indexer
4. **Sonarr** — same as Radarr but with root folder `/data/media/tv`
5. **Seerr** — connect to Jellyfin, then configure Radarr and Sonarr instances (API keys found in their settings)
6. **Jellyfin** — create two libraries: Movies (`/data/media/movies`) and TV Shows (`/data/media/tv`)

:::tip
For Radarr and Sonarr quality profiles and naming conventions, follow [TRaSH Guides](https://trash-guides.info/) — they are the best reference for getting consistent results.
:::

