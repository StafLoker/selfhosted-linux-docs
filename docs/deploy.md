---
sidebar_position: 6
sidebar_label: Deploy
description: How to deploy services on your homelab server — pre-built binaries vs Docker, systemd setup, and reverse proxy.
tags: [os]
last_update:
  date: 2026-03-05
  author: Stafloker
---

# Deploy

There are two ways to deploy a service:

- **Pre-built binary** — download and run a compiled package
- **Docker container** — run the service in an isolated container

Since homelab hardware is often modest, avoid unnecessary overhead. If a pre-built binary or package is available, prefer it over Docker — no build step, no extra layer of virtualization, and fewer moving parts. Use Docker when there is no documented way to deploy without it, or when isolation is specifically beneficial.

## Pre-built binary

The process is the same for most services:

```bash
# 1. Create config directory
sudo mkdir -p /etc/<service>

# 2. Create data directory
sudo mkdir -p /var/lib/<service>

# 3. Create binary directory (skip if installing to /usr/local/bin)
sudo mkdir -p /opt/<service>

# 4. Create a dedicated system user
sudo useradd --system --no-create-home --shell=/sbin/nologin <service>

# 5. Set ownership
sudo chown -R <service>:<service> /etc/<service> /var/lib/<service> /opt/<service>
```

6. Install the binary into `/opt/<service>`
7. Configure the service following its documentation
8. If the service requires a database, create a dedicated user and database:

```sql
-- PostgreSQL
CREATE USER <service> WITH PASSWORD 'your_password' LOGIN;
CREATE DATABASE <service> OWNER <service>;
```

:::note
Redis — no user creation needed, just reference the host/port in the service config
:::

9. Create a systemd unit file (see below)

```bash
# 10. Enable and start
sudo systemctl daemon-reload && sudo systemctl enable --now <service> && sudo systemctl status <service>
```

11. Create a DNS record — public or local depending on whether the service needs to be reachable from the internet. If not, keep it local and connect via VPN.
12. Add a reverse proxy entry in nginx pointing to the service's port.

```bash
# 13. Apply nginx config
sudo nginx -t && sudo systemctl restart nginx
```

The service is now available at `https://sub.domain.tld`.

## Docker

Similar process, but using a Compose file instead of a binary:

```bash
# 1. Create config directory
sudo mkdir -p /etc/<service>

# 2. Create data directory
sudo mkdir -p /var/lib/<service>

# 3. Create app directory
sudo mkdir -p /opt/<service>
```

4. Create `docker-compose.yaml` in `/opt/<service>`
5. Configure the service following its documentation
6. If the service requires a database, create a dedicated user and database:

```sql
-- PostgreSQL
CREATE USER <service> WITH PASSWORD 'your_password' LOGIN;
CREATE DATABASE <service> OWNER <service>;
```

:::note
Redis — no user creation needed, just reference the host/port in the service config
:::

7. If the service connects to PostgreSQL or Redis running on the host, allow the Docker bridge network through the firewall:

```bash
# PostgreSQL
sudo iptables -A INPUT -s 172.18.0.0/16 -p tcp --dport 5432 -j ACCEPT

# Redis
sudo iptables -A INPUT -s 172.18.0.0/16 -p tcp --dport 6379 -j ACCEPT

# Persist
sudo iptables-save > /etc/iptables/rules.v4
```

Also ensure `pg_hba.conf` allows connections from the Docker bridge (see [Infrastructure → PostgreSQL](../infraestructura)).

```bash
# 8. Start
sudo docker compose up -d
```

9. Create a DNS record — public or local, or connect via VPN if access should be restricted.
10. Add a reverse proxy entry in nginx pointing to the service's port.

```bash
# 11. Apply nginx config
sudo nginx -t && sudo systemctl restart nginx
```

The service is now available at `https://sub.domain.tld`.

## Utils

For local DNS server, I recommend my personal manage script [`dnsr`](https://github.com/StafLoker/linux-utils/tree/main/scripts).

For nginx sites configuration, I recommend my personal manage script [`nginxh`](https://github.com/StafLoker/linux-utils/tree/main/scripts)
  