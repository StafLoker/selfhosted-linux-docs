---
sidebar_position: 5
sidebar_label: Access
description: Configure local, WAN, and VPN access to your homelab server — DNS, port forwarding, and WireGuard.
tags: [network, vpn]
last_update:
  date: 2026-03-05
  author: Stafloker
---

# Access

Once the server is up, there are three ways to reach it:

- **Local network** — directly from devices on your LAN
- **WAN** — from the internet via port forwarding
- **VPN** — securely from anywhere via WireGuard

The example values used throughout this guide are:

|                       | Value                 |
| --------------------- | --------------------- |
| **IPv4 subnet**       | `10.32.43.0/24`       |
| **IPv6 subnet (ULA)** | `fd2f:cee2:7a09::/64` |
| **Server IPv4**       | `10.32.43.7`          |
| **Server IPv6**       | `fd2f:cee2:7a09::7`   |
| **VPN subnet**        | `10.32.83.0/24`       |
| **Network interface** | `enp1s0`              |
| **Domain**            | `domain.tld`          |

:::note
Replace these values with your own wherever they appear in this guide.
:::

## 1. Domain

Before configuring DNS or remote access, buy a domain name. It does not need to be expensive — TLDs like `.eu`, `.de`, `.top`, or `.casa` cost around €3 for the first year and €5–8 to renew annually.

:::caution
When choosing a TLD, always check the **renewal price**, not just the registration price. Some registrars offer cheap first-year registration (€5) but charge €30+ for renewal.
:::

I have been using [Porkbun](https://porkbun.com/) for over two years without issues. Their [domain price table](https://porkbun.com/products/domains) lets you sort by registration and renewal price to find the best value. All the network tools I use integrate with the Porkbun API.

## 2. Local DNS (dnsmasq)

A local DNS server lets you resolve custom domain names (e.g. `media.domain.tld`) to your server's local IP, without going through the internet.

### Install

```bash
sudo apt install dnsmasq -y
```

### Configure

```bash
sudo vim /etc/dnsmasq.d/server.conf
```

```conf title="/etc/dnsmasq.d/server.conf"
port=53

# Do not forward plain names (no dots)
domain-needed

# Do not forward non-routable addresses
bogus-priv

# Upstream DNS servers
no-resolv
server=1.1.1.1
server=8.8.8.8
server=2606:4700:4700::1111
server=2001:4860:4860::8888

# Automatically add entries from /etc/hosts
expand-hosts

# Local domain
domain=domain.tld

# Custom hosts file
addn-hosts=/etc/dnsmasq.hosts
```

Create the hosts file:

```bash
sudo touch /etc/dnsmasq.hosts
```

### Add DNS records

The hosts file uses the format `<ip> <fqdn> <short-name>`. Example:

```conf title="/etc/dnsmasq.hosts"
# IPv4
10.32.43.7 media.domain.tld media
10.32.43.7 download.domain.tld download

# IPv6
fd2f:cee2:7a09::7 media.domain.tld media
fd2f:cee2:7a09::7 download.domain.tld download
```

:::tip
Managing DNS records manually gets tedious. I maintain a script [`dnsr.sh`](https://github.com/StafLoker/linux-utils/tree/main/scripts) that wraps the hosts file with a cleaner interface.
:::

### Open firewall ports

```bash
# IPv4
sudo iptables -A INPUT -p tcp --dport 53 -s 10.32.43.0/24 -j ACCEPT
sudo iptables -A INPUT -p udp --dport 53 -s 10.32.43.0/24 -j ACCEPT

# IPv6
sudo ip6tables -A INPUT -p tcp --dport 53 -s fd2f:cee2:7a09::/64 -j ACCEPT
sudo ip6tables -A INPUT -p udp --dport 53 -s fd2f:cee2:7a09::/64 -j ACCEPT

# Persist
sudo iptables-save > /etc/iptables/rules.v4
sudo ip6tables-save > /etc/iptables/rules.v6
```

### Start

```bash
sudo systemctl enable --now dnsmasq
sudo systemctl status dnsmasq
```

### Point your network to this DNS server

In your router's DHCP settings, set both **DNS 1** and **DNS 2** to `10.32.43.7` for IPv4, and **DNS 1** to `fd2f:cee2:7a09::7` for IPv6.

:::warning
Setting both DNS 1 and DNS 2 to your server's IP is important — some devices (notably iPhones) ignore DNS 1 and fall back to DNS 2. If you only set one, those devices may bypass your local DNS entirely.

The downside: if your server goes down, DNS resolution fails for all devices on the network.
:::

## 3. WAN access (port forwarding)

### Check your public IP

Before setting up port forwarding, verify that your ISP has assigned you a **public IP address**. Many ISPs place home routers behind **CG-NAT** (Carrier-Grade NAT), which means your router's WAN IP is not actually reachable from the internet.

To check: open your router's admin panel and look for the WAN section. It will show the IPv4 and IPv6 addresses assigned to your router by the ISP.

:::warning
If your WAN IPv4 starts with `100.64.x.x` – `100.127.x.x`, you are behind CG-NAT. Port forwarding will not work. You have three options:

1. Use an external reverse proxy / tunnel service (e.g. Cloudflare Tunnel)
2. Ask your ISP to remove you from CG-NAT (sometimes free, sometimes not possible)
3. Buy a static public IP from your ISP
:::

### Dynamic DNS (DDNS)

If your public IP is dynamic (changes over time), you need DDNS to keep your domain pointing to the correct IP automatically.

If you are using Porkbun, I maintain a lightweight Bash script for this: [StafLoker/ddns-porkbun-script](https://github.com/StafLoker/ddns-porkbun-script).

:::tip
When you add a new subdomain later, the flow is:
1. Add the DNS record in Porkbun's panel
2. Add the subdomain to the DDNS script config so it stays updated automatically
:::

### Port forwarding

Since your server is behind NAT, you need to map ports from your public IP to the server's local IP in your router's port forwarding settings.

| WAN port | Protocol | LAN destination   |
| -------- | -------- | ----------------- |
| 80       | TCP      | `10.32.43.7:80`   |
| 443      | TCP      | `10.32.43.7:443`  |
| 1194     | UDP      | `10.32.43.7:1194` |

## 4. VPN (WireGuard)

WireGuard is the recommended VPN solution — fast, modern, and simple to configure. It runs over UDP.

:::tip
Use port **1194 UDP** (the OpenVPN default). Some corporate or public networks block uncommon UDP ports, but 1194 is usually allowed through firewalls.
:::

### Install

```bash
sudo apt install wireguard-tools net-tools -y
```

### WGDashboard (web UI)

Managing WireGuard from the CLI is tedious. [WGDashboard](https://github.com/WGDashboard/WGDashboard) provides a clean web interface for creating interfaces, peers, and monitoring connections.

```bash
cd /opt
sudo git clone https://github.com/donaldzou/WGDashboard.git
cd WGDashboard/src
sudo chmod +x ./wgd.sh
sudo ./wgd.sh install
```

Allow temporary access to the dashboard UI from your local network:

```bash
sudo iptables -A INPUT -p tcp --dport 10086 -s 10.32.43.0/24 -j ACCEPT
```

Start and open the UI:

```bash
sudo ./wgd.sh start
```

Navigate to `http://10.32.43.7:10086` and follow the setup wizard to create your first WireGuard interface (e.g. `wg0`).

### WireGuard interface rules

When creating the interface in WGDashboard, set the following PostUp/PostDown rules:

```bash title="PostUp"
iptables -A INPUT -p udp --dport 1194 -j ACCEPT;
iptables -A FORWARD -i %i -j ACCEPT;
iptables -A FORWARD -i enp1s0 -o %i -j ACCEPT;
iptables -t nat -A POSTROUTING -o enp1s0 -j MASQUERADE;
iptables -A INPUT -s 10.32.83.0/24 -p udp --dport 53 -j ACCEPT;
iptables -A INPUT -s 10.32.83.0/24 -p tcp --dport 53 -j ACCEPT;
iptables -A INPUT -s 10.32.83.0/24 -p tcp --dport 80 -j ACCEPT;
iptables -A INPUT -s 10.32.83.0/24 -p tcp --dport 443 -j ACCEPT;
iptables -A INPUT -s 10.32.83.0/24 -p tcp --dport 22 -j ACCEPT
```

```bash title="PostDown"
iptables -D INPUT -p udp --dport 1194 -j ACCEPT;
iptables -D FORWARD -i %i -j ACCEPT;
iptables -D FORWARD -i enp1s0 -o %i -j ACCEPT;
iptables -t nat -D POSTROUTING -o enp1s0 -j MASQUERADE;
iptables -D INPUT -s 10.32.83.0/24 -p udp --dport 53 -j ACCEPT;
iptables -D INPUT -s 10.32.83.0/24 -p tcp --dport 53 -j ACCEPT;
iptables -D INPUT -s 10.32.83.0/24 -p tcp --dport 80 -j ACCEPT;
iptables -D INPUT -s 10.32.83.0/24 -p tcp --dport 443 -j ACCEPT;
iptables -D INPUT -s 10.32.83.0/24 -p tcp --dport 22 -j ACCEPT
```

### Harden and enable as a service

Once WireGuard is working, move the dashboard behind localhost and disable direct access:

```bash
# Remove temporary firewall rule
sudo iptables -D INPUT -p tcp --dport 10086 -s 10.32.43.0/24 -j ACCEPT

sudo ./wgd.sh stop
```

```bash
sudo vim /opt/WGDashboard/src/wg-dashboard.ini
```

Set the host and port to listen only on localhost:

```ini title="/opt/WGDashboard/src/wg-dashboard.ini"
[Server]
host = 127.0.0.1
port = 9800
```

Create the systemd service:

```bash
sudo vim /opt/WGDashboard/src/wg-dashboard.service
```

```ini title="/opt/WGDashboard/src/wg-dashboard.service"
[Unit]
After=syslog.target network-online.target
Wants=wg-quick.target
ConditionPathIsDirectory=/etc/wireguard

[Service]
Type=forking
PIDFile=/opt/WGDashboard/src/gunicorn.pid
WorkingDirectory=/opt/WGDashboard/src
ExecStart=/opt/WGDashboard/src/wgd.sh start
ExecStop=/opt/WGDashboard/src/wgd.sh stop
ExecReload=/opt/WGDashboard/src/wgd.sh restart
TimeoutSec=120
PrivateTmp=yes
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
sudo cp /opt/WGDashboard/src/wg-dashboard.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now wg-dashboard
sudo systemctl status wg-dashboard
```

### Peers

Create one peer per device. This allows parallel connections and lets you revoke access per device individually.

When configuring each peer in WGDashboard, set:

- **DNS**: `10.32.43.7` (your server — so VPN clients also use your local DNS)
- **Allowed IPs**: include `10.32.43.7/32` so VPN clients can reach the server
