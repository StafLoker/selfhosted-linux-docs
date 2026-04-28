---
sidebar_position: 9
sidebar_label: Authentication
description: Self-hosted authentication with Kanidm — setup, TLS, nginx stream proxy, and user/group management.
tags: [auth]
last_update:
  date: 2026-03-05
  author: Stafloker
---

# Authentication

[Kanidm](https://kanidm.com/) is a modern, self-hosted identity provider. It offers LDAP, OAuth2, and WebAuthn support out of the box.

:::note
Kanidm requires TLS — it cannot run behind a plain HTTP reverse proxy. The solution is an nginx **stream** proxy that forwards TLS connections directly to the container.
:::

## 1. Install

```bash
sudo mkdir -p /opt/kanidm
sudo mkdir -p /var/lib/kanidm
```

```bash
sudo vim /opt/kanidm/docker-compose.yml
```

```yaml title="/opt/kanidm/docker-compose.yml"
services:
  kanidm-server:
    image: kanidm/server:latest
    container_name: kanidm-server
    restart: unless-stopped
    ports:
      - "7710:8443"
      - "636:3636"
    volumes:
      - /var/lib/kanidm:/data
```

## 2. Configure

```bash
sudo vim /var/lib/kanidm/server.toml
```

```toml title="/var/lib/kanidm/server.toml"
version = "2"

bindaddress = "0.0.0.0:8443"
ldapbindaddress = "0.0.0.0:3636"

db_path = "/data/kanidm.db"

tls_chain = "/data/chain.pem"
tls_key = "/data/key.pem"

# Must match your public DNS name exactly
domain = "auth.domain.tld"
origin = "https://auth.domain.tld/"

[online_backup]
path = "/data/kanidm/backups/"
schedule = "00 22 * * *"
```

:::warning
The `domain` and `origin` values are security-critical. Changing them after setup **will break** registered WebAuthn credentials and OAuth tokens. Set them correctly from the start.
:::

## 3. TLS certificate

Copy your Let's Encrypt certificate into the Kanidm data directory:

```bash
sudo cp /etc/letsencrypt/live/auth.domain.tld/fullchain.pem /var/lib/kanidm/chain.pem
sudo cp /etc/letsencrypt/live/auth.domain.tld/privkey.pem /var/lib/kanidm/key.pem
```

## 4. nginx stream proxy

Since Kanidm handles TLS itself, nginx must pass through the TLS connection rather than terminate it. Use the `stream` module with SNI-based routing:

```nginx title="/etc/nginx/stream.conf"
map $ssl_preread_server_name $sni_name {
    hostnames;
    auth.domain.tld    kanidm-server;
    default            www;
}

upstream www {
    server 127.0.0.1:8443;
}

upstream kanidm-server {
    server 127.0.0.1:7710;
}

server {
    listen      443;
    proxy_pass  $sni_name;
    ssl_preread on;
}
```

:::tip
Include this file from your main `nginx.conf` with `include /etc/nginx/stream.conf;` inside a `stream { }` block.
:::

## 5. Start

```bash
cd /opt/kanidm
sudo docker compose up -d
sudo docker compose logs
```

## 6. Initial setup (from your personal machine)

Install the Kanidm CLI:

```bash
# macOS
brew install kanidm
```

Configure the client:

```bash
vim ~/.config/kanidm
```

```toml title="~/.config/kanidm"
uri = "https://auth.domain.tld"
verify_ca = true
```

Login and create your admin user:

```bash
kanidm login --name idm_admin

kanidm person create <username> "Display Name"
kanidm person credential create-reset-token <username>
```

## 9. Password policy

```bash
kanidm group account-policy password-minimum-length idm_all_persons 12
kanidm group account-policy credential-type-minimum idm_all_persons any
kanidm group account-policy allow-primary-cred-fallback idm_all_persons true

kanidm group remove-members idm_people_self_name_write idm_all_persons
```

## 10. Group

```bash
# Create group
kanidm group create family --name idm_admin

# Add members
kanidm group add-members family <username> --name idm_admin
```
