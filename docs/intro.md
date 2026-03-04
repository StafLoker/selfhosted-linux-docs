---
sidebar_position: 1
sidebar_label: Introduction
description: Overview of the Selfhosted Linux Docs guides for homelab and self-hosted environments.
last_update:
  date: 2026-03-04
  author: Stafloker
---

# Introduction

Practical Linux administration guides for self-hosted and homelab environments.

This documentation covers everything you need to mount your homelab.

## Setup roadmap

Follow these steps in order to correctly configure a Linux server from scratch:

```mermaid
flowchart TD
    A([Start]) --> B

    B["🌐 Network
    Choose subnet · Configure DHCP
    Reserve static IPs · Set up IPv6"]

    B --> C["💿 OS Installation
    Flash ISO · Partition disk
    Select software · Set FQDN"]

    C --> D["🔧 OS Configuration
    Static IP · Update system
    Install base tools"]

    D --> E["🔒 Auth
    SSH key auth · Disable password login
    Fail2Ban · 2FA"]

    E --> F{"Additional\ndisks?"}

    F -->|Yes| G["💾 Disks
    Partition · Format · Mount
    Configure fstab with nofail"]

    F -->|No| H

    G --> H["🧱 Firewall
    iptables rules IPv4 + IPv6
    Persist rules on reboot"]

    H --> I["📦 Backups
    Restic · rsync
    Off-site with rclone"]

    I --> J["🎬 Media *(optional)*
    Jellyfin · Plex
    Reverse proxy"]

    J --> K([Done])

    style A fill:#2e8555,color:#fff,stroke:none
    style K fill:#2e8555,color:#fff,stroke:none
    style F fill:#e6a817,color:#fff,stroke:none
```
