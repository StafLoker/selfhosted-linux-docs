---
sidebar_position: 2
sidebar_label: Documentation
description: Why and how to document your homelab infrastructure — network diagrams, subdomains, and port planning.
tags: [os]
last_update:
  date: 2026-03-05
  author: Stafloker
---

# Documentation

Before diving into configuration, one piece of advice: **document your infrastructure as you build it**.

When something breaks — and it will — you may end up reinstalling the OS from scratch. At that point, you will need to repeat every step, and you will almost certainly forget small but critical details that made your setup work the way you wanted. Save every command you run somewhere. I use [Anytype](https://anytype.io/), but Notion or any structured notes tool works fine.

## Network diagram

Document your network: static IPs you assign, your DHCP range, your private IPv4/IPv6 subnets, and your VPN subnet. The tool I recommend is [draw.io](https://draw.io) — free, browser-based, and exports to SVG or PNG.

Start by mapping out your network topology:

![Network diagram example](network.png)

## Subdomain map

Keep track of every subdomain you create. Knowing which ones are already in use helps you avoid conflicts and plan a clean hierarchy as you add services.

![Subdomain tree example](subdomains.png)

## Port planning

Choose a port range for your services from the registered range (1024–49151), then divide it into logical subgroups. For example:

| Range       | Purpose        |
| ----------- | -------------- |
| 4300–4309   | Authentication |
| 4310–4319   | Backups        |
| 4320–4329   | Media          |

For each service, document the port, protocol, and whether it is exposed publicly or only on localhost.

![Port documentation example](ports.png)

Having this reference makes deploying new services easier: you immediately know which ports are free, can debug by going straight to the right port, and never have to guess a machine's IP when you have a diagram to look at.
