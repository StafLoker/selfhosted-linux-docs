---
sidebar_position: 8
sidebar_label: Backups
description: Self-hosted backup setup — disk preparation, ZeroByte with Restic, Databasus for databases, and scheduled disk spin-up.
tags: [backups]
last_update:
  date: 2026-03-05
  author: Stafloker
---

# Backups

A backup strategy for a homelab typically involves:

- **File and config backups** — using [ZeroByte](https://github.com/nicotsx/zerobyte) (Restic frontend) to back up `/etc`, `/opt`, and `/var/lib` to local disks
- **Database backups** — using [Databasus](https://github.com/nicotsx/databasus) to dump and store PostgreSQL databases

## 1. Prepare backup disks

### Partition

```bash
# Check disk names
lsblk -f

sudo apt install parted -y
sudo parted /dev/sdd
```

In the parted prompt:

```
mklabel gpt
mkpart primary ext4 0% 100%
quit
```

### Format

```bash
sudo mkfs.ext4 -L backup_1 /dev/sdd1
sudo mkfs.ext4 -L backup_2 /dev/sde1
```

### Mount points

```bash
sudo mkdir -p /mnt/backup/disk_1
sudo mkdir -p /mnt/backup/disk_2
```

:::note
Do not add backup disks to `/etc/fstab` with auto-mount. They are mounted on a schedule (see below) to keep them spun down the rest of the time.
:::

## 2. ZeroByte (file backups)

[ZeroByte](https://github.com/nicotsx/zerobyte) is a web UI for [Restic](https://restic.net/), a fast and encrypted backup tool.

```bash
sudo mkdir -p /opt/zerobyte
sudo mkdir -p /var/lib/zerobyte
sudo vim /opt/zerobyte/docker-compose.yml
```

```yaml title="/opt/zerobyte/docker-compose.yml"
services:
  zerobyte:
    image: ghcr.io/nicotsx/zerobyte:v0.22
    container_name: zerobyte
    restart: unless-stopped
    ports:
      - "7800:4096"
    environment:
      - TZ=Europe/Madrid
    volumes:
      - /etc/localtime:/etc/localtime:ro
      - /var/lib/zerobyte:/var/lib/zerobyte

      # Sources to back up
      - /etc:/source/etc
      - /opt:/source/opt
      - /var/lib:/source/var/lib

      # Backup destinations (local disks)
      - /mnt/backup/disk_1:/repo/disk_1
      - /mnt/backup/disk_2:/repo/disk_2
```

```bash
sudo docker compose -f /opt/zerobyte/docker-compose.yml up -d
```

## 3. Databasus (database backups)

[Databasus](https://github.com/nicotsx/databasus) dumps PostgreSQL databases on a schedule and stores them locally.

```bash
sudo mkdir -p /opt/databasus
sudo mkdir -p /var/lib/databasus
sudo vim /opt/databasus/docker-compose.yml
```

```yaml title="/opt/databasus/docker-compose.yml"
services:
  databasus:
    container_name: databasus
    image: databasus/databasus:latest
    restart: unless-stopped
    ports:
      - "7801:4005"
    volumes:
      - /var/lib/databasus:/databasus-data
    networks:
      - databasus-network

networks:
  databasus-network:
    driver: bridge
    ipam:
      config:
        - subnet: 172.20.0.0/16
          gateway: 172.20.0.1
```

Allow the Databasus network to reach PostgreSQL:

```bash
sudo vim /etc/postgresql/$(ls /etc/postgresql)/main/pg_hba.conf
```

```conf
# Databasus Docker network
host    all    all    172.20.0.0/16    md5
```

```bash
sudo systemctl restart postgresql

sudo iptables -A INPUT -s 172.20.0.0/16 -p tcp --dport 5432 -j ACCEPT
sudo iptables-save > /etc/iptables/rules.v4
```

```bash
sudo docker compose -f /opt/databasus/docker-compose.yml up -d
```

## 4. Scheduled disk spin-up

If your backup disks are HDDs, keeping them spinning 24/7 adds noise and wear. Mount them only during the backup window, then unmount and spin them down.

### Install hdparm

```bash
sudo apt install hdparm -y
```

### Mount script

```bash
sudo vim /usr/local/bin/backup-disks-up.sh
```

```bash title="/usr/local/bin/backup-disks-up.sh"
#!/bin/bash
set -e

# Wake up disks and disable standby during backup
hdparm -B 255 -S 0 /dev/disk/by-label/backup_1
hdparm -B 255 -S 0 /dev/disk/by-label/backup_2

sleep 5

mountpoint -q /mnt/backup/disk_1 || mount -L backup_1 /mnt/backup/disk_1
mountpoint -q /mnt/backup/disk_2 || mount -L backup_2 /mnt/backup/disk_2

docker compose -f /opt/zerobyte/docker-compose.yml restart
```

```bash
sudo chmod +x /usr/local/bin/backup-disks-up.sh
```

### Unmount script

```bash
sudo vim /usr/local/bin/backup-disks-down.sh
```

```bash title="/usr/local/bin/backup-disks-down.sh"
#!/bin/bash
set -e

umount /mnt/backup/disk_1 || true
umount /mnt/backup/disk_2 || true

# Re-enable power management and auto-standby
hdparm -B 128 -S 60 /dev/disk/by-label/backup_1
hdparm -B 128 -S 60 /dev/disk/by-label/backup_2

docker compose -f /opt/zerobyte/docker-compose.yml restart
```

```bash
sudo chmod +x /usr/local/bin/backup-disks-down.sh
```

### Schedule with cron

```bash
sudo crontab -e
```

```cron
# Mount backup disks at 03:00, unmount at 05:00
0 3 * * * /usr/local/bin/backup-disks-up.sh
0 5 * * * /usr/local/bin/backup-disks-down.sh
```

ZeroByte should be configured to run its backup job at 04:00, within the mount window.
