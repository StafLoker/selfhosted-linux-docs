---
sidebar_position: 7
sidebar_label: Infrastructure
description: Shared infrastructure services for your homelab — nginx reverse proxy, PostgreSQL, and Redis.
tags: [os]
last_update:
  date: 2026-03-05
  author: Stafloker
---

# Infrastructure

Infrastructure services are shared components that other deployed services depend on — a reverse proxy, a database, a cache. Install these once and reuse them across all your applications.

## nginx

### Install

```bash
sudo apt install nginx -y
```

### Clean up defaults

```bash
sudo rm /etc/nginx/sites-available/default
sudo rm /etc/nginx/sites-enabled/default
sudo rm /etc/nginx/snippets/fastcgi-php.conf
sudo rm /etc/nginx/snippets/snakeoil.conf
sudo rm /etc/nginx/proxy_params
sudo rm /etc/nginx/scgi_params
sudo rm /etc/nginx/uwsgi_params
sudo rm /etc/nginx/fastcgi*
```

Install snippets and a site template from [StafLoker/linux-utils — nginx](https://github.com/StafLoker/linux-utils/tree/main/nginx).

### Automation script

Managing nginx configs manually is repetitive. I maintain [`nginxh.sh`](https://github.com/StafLoker/linux-utils/tree/main/scripts), a script that automates reverse proxy setup. It handles HTTPS via Certbot and installs required dependencies automatically.

### DNS challenge (local HTTPS)

If you want HTTPS for a subdomain that exists only in your local DNS (not publicly registered), browsers will reject a self-signed certificate. The solution is a **DNS challenge** — Certbot verifies domain ownership via a DNS TXT record instead of an HTTP request.

Install the Porkbun DNS plugin:

```bash
sudo pip3 install certbot-dns-porkbun --break-system-packages
```

Create the credentials file:

```bash
sudo vim /etc/letsencrypt/porkbun.ini
```

```ini title="/etc/letsencrypt/porkbun.ini"
dns_porkbun_key=<your-porkbun-api-key>
dns_porkbun_secret=<your-porkbun-api-secret>
```

```bash
sudo chmod 600 /etc/letsencrypt/porkbun.ini
```

This allows you to get a valid certificate for a subdomain that is only resolvable on your local network.

### Open firewall ports

```bash
# IPv4
sudo iptables -A INPUT -p tcp --dport 80 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 443 -j ACCEPT

# IPv6
sudo ip6tables -A INPUT -p tcp --dport 80 -j ACCEPT
sudo ip6tables -A INPUT -p tcp --dport 443 -j ACCEPT

# Persist
sudo iptables-save > /etc/iptables/rules.v4
sudo ip6tables-save > /etc/iptables/rules.v6
```

## PostgreSQL

Install from the [official PostgreSQL APT repository](https://www.postgresql.org/download/linux/debian/):

```bash
sudo apt install curl ca-certificates -y
sudo install -d /usr/share/postgresql-common/pgdg
sudo curl -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc --fail \
  https://www.postgresql.org/media/keys/ACCC4CF8.asc

. /etc/os-release
sudo sh -c "echo 'deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] \
  https://apt.postgresql.org/pub/repos/apt $VERSION_CODENAME-pgdg main' \
  > /etc/apt/sources.list.d/pgdg.list"

sudo apt update
sudo apt install postgresql -y
```

### Configure

```bash
sudo vim /etc/postgresql/$(ls /etc/postgresql)/main/postgresql.conf
```

Set the listen address (use `*` for broader compatibility with Docker networks):

```conf
listen_addresses = '*'
```

Allow connections from your Docker bridge network (in this case one network). If you run other Docker containers that create a new network with the next free network, for example `172.19.0.0/16`:

```bash
sudo vim /etc/postgresql/$(ls /etc/postgresql)/main/pg_hba.conf
```

```conf title="/etc/postgresql/.../pg_hba.conf"
# Docker bridge network
host    all    all    172.18.0.0/16    md5
```

```bash
sudo systemctl restart postgresql
```

### Create admin user

```bash
sudo -u postgres psql
```

```sql
CREATE USER admin WITH PASSWORD 'your_password'
  SUPERUSER CREATEDB CREATEROLE LOGIN;
```

## Redis

### Install

```bash
sudo apt-get install lsb-release curl gpg -y
curl -fsSL https://packages.redis.io/gpg | sudo gpg --dearmor -o /usr/share/keyrings/redis-archive-keyring.gpg
sudo chmod 644 /usr/share/keyrings/redis-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/redis-archive-keyring.gpg] https://packages.redis.io/deb $(lsb_release -cs) main" \
  | sudo tee /etc/apt/sources.list.d/redis.list
sudo apt-get update
sudo apt-get install redis -y
```

### Configure

```bash
sudo vim /etc/redis/redis.conf
```

```conf title="/etc/redis/redis.conf"
bind 0.0.0.0

protected-mode no
port 6379
```

```bash
sudo systemctl restart redis
```

