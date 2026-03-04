---
sidebar_position: 2
sidebar_label: OS
description: Handy Linux OS commands for system info, disk, processes, networking, and user management.
tags: [snippets, os]
last_update:
  date: 2026-03-04
  author: Stafloker
---

# OS Snippets

Handy one-liners and commands for general Linux OS administration.

## System Info

```bash
# Show OS release info
cat /etc/os-release

# Show kernel version
uname -r

# Show uptime
uptime -p
```

## Disk & Storage

```bash
# Show disk usage human-readable
df -h

# Show disk usage for a directory
du -sh /var/*

# List block devices
lsblk -o NAME,SIZE,TYPE,MOUNTPOINT
```

## Processes

```bash
# Show top CPU-consuming processes
ps aux --sort=-%cpu | head -10

# Kill process by name
pkill -f process_name
```

## Networking

```bash
# Show open ports
ss -tlnp

# Test connectivity
ping -c 4 1.1.1.1

# Show routing table
ip route show
```

## Users & Permissions

```bash
# Add user to group
usermod -aG groupname username

# Show current user groups
groups

# Change file ownership recursively
chown -R user:group /path/to/dir
```
