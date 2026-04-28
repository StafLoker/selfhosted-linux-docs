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
flowchart LR
    A([Start]) --> B[Network] --> C[OS Install] --> D[First Boot] --> E[Access]
    E --> F[Deploy] --> G[Infrastructure] --> H[Auth] --> I[Backups]

    subgraph Services
        J[Media] --> K[Git]
    end

    I --> J

    style A fill:#2e8555,color:#fff,stroke:none
```
