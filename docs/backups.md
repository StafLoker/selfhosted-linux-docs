---
sidebar_position: 5
tags: [backups]
last_update:
  date: 2026-03-04
  author: Stafloker
---

# Backups

Backup strategies for your self-hosted homelab.

## Restic

Restic is a fast, secure, and efficient backup tool.

```bash
# Install
apt install -y restic

# Initialize a repository
restic init --repo /path/to/backup/repo

# Create a backup
restic -r /path/to/backup/repo backup /home /etc

# List snapshots
restic -r /path/to/backup/repo snapshots

# Restore a snapshot
restic -r /path/to/backup/repo restore latest --target /restore/path
```

## Rsync

Simple file synchronization for local or remote backups.

```bash
# Local backup
rsync -av --delete /source/ /backup/

# Remote backup over SSH
rsync -avz --delete /source/ user@remote:/backup/
```

## Automating with Cron

```bash
# Edit crontab
crontab -e

# Daily backup at 2am
0 2 * * * restic -r /backup/repo backup /home /etc --password-file /etc/restic-password
```

## Off-site Backup with Rclone

```bash
# Install rclone
curl https://rclone.org/install.sh | bash

# Configure a remote (e.g., S3, Backblaze)
rclone config

# Sync to remote
rclone sync /backup/ remote:bucket-name
```
