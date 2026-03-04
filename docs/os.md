---
sidebar_position: 2
last_update:
  date: 2026-03-04
  author: Stafloker
---

# OS Installation

Guide for installing a Linux distribution on your homelab server.

## Choosing a Distribution

For self-hosted environments, common choices are:

- **Debian** – Stable, minimal, great for servers
- **Ubuntu Server** – Wide community support
- **Arch Linux** – Rolling release, full control

## Installation Steps

1. Download the ISO from the official site
2. Flash to USB with a tool like `dd` or Balena Etcher
3. Boot from USB and follow the installer
4. Configure disk partitions (recommended: separate `/`, `/home`, `/var`)
5. Set hostname, user, and SSH access

## Post-Install Essentials

```bash
# Update the system
apt update && apt upgrade -y

# Install basic tools
apt install -y curl wget git vim htop

# Enable and start SSH
systemctl enable --now ssh
```
