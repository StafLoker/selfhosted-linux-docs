---
sidebar_position: 4
tags: [auth]
last_update:
  date: 2026-03-04
  author: Stafloker
---

# Authentication

Setting up authentication for self-hosted services.

## SSH Key Authentication

```bash
# Generate an SSH key pair
ssh-keygen -t ed25519 -C "your_email@example.com"

# Copy public key to server
ssh-copy-id user@server

# Or manually append to authorized_keys
cat ~/.ssh/id_ed25519.pub >> ~/.ssh/authorized_keys
```

## Fail2Ban

Protects against brute-force attacks by banning IPs after failed attempts.

```bash
# Install
apt install -y fail2ban

# Create local config
cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local
```

Edit `/etc/fail2ban/jail.local`:

```ini
[sshd]
enabled = true
port = ssh
maxretry = 5
bantime = 1h
```

```bash
systemctl enable --now fail2ban
```

## Two-Factor Authentication (TOTP)

```bash
# Install Google Authenticator PAM module
apt install -y libpam-google-authenticator

# Configure for a user
google-authenticator
```

Edit `/etc/pam.d/sshd` to require TOTP:

```
auth required pam_google_authenticator.so
```
