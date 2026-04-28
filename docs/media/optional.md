---
sidebar_position: 3
sidebar_label: Optional
description: Optional media stack extensions — Jellyfin LDAP, themes, jfmo, Maintainerr, and Bazarr.
tags: [media]
last_update:
  date: 2026-04-28
  author: Stafloker
---

# Optional

## 10. Jellyfin — Kanidm LDAP

Integrate Jellyfin with your Kanidm identity provider so users log in with their centralised credentials instead of local accounts.

Install the official **LDAP Authentication** plugin from the Jellyfin plugin catalogue, then configure it:

| Field                          | Value                                                                                        |
| ------------------------------ | -------------------------------------------------------------------------------------------- |
| LDAP Server                    | `127.0.0.1`                                                                                  |
| LDAP Port                      | `636`                                                                                        |
| Secure LDAP                    | ✓                                                                                            |
| Skip SSL/TLS Verification      | ✓                                                                                            |
| Password Reset URL             | `https://auth.domain.tld/ui/update_credentials`                                              |
| LDAP Bind User                 | `dn=token`                                                                                   |
| LDAP Bind User Password        | `<service account API token>`                                                                |
| LDAP Base DN                   | `dc=auth,dc=domain,dc=tld`                                                                   |
| LDAP Search Filter             | `(&(objectClass=person)(memberOf='spn=media@auth.domain.tld,dc=auth,dc=domain,dc=tld'))`     |
| LDAP Search Attributes         | `name`                                                                                       |
| LDAP Uid Attribute             | `uid`                                                                                        |
| LDAP Username Attribute        | `name`                                                                                       |
| LDAP Admin Filter              | `(&(objectClass=person)(memberOf='spn=sysadmins@auth.domain.tld,dc=auth,dc=domain,dc=tld'))` |
| Enable User Creation           | ✓                                                                                            |
| Enable access to all libraries | ✓                                                                                            |

## 11. Jellyfin theme

Apply a custom CSS theme to give Jellyfin a polished look and add a login hint for Kanidm users.

In Jellyfin dashboard → **Custom CSS**, add:

```css
@import url("https://cdn.jsdelivr.net/gh/lscambo13/ElegantFin@main/Theme/ElegantFin-jellyfin-theme-build-latest-minified.css");
```

In **Login disclaimer**, add a note directing users to log in with their centralised identity:

```
Use your Kanidm ID to login
```

## 12. jfmo

**jfmo** (Jellyfin Format Media Organizer) automatically renames and moves downloaded files into the correct folder structure that Jellyfin expects, keeping your libraries clean without manual intervention.

See the [jfmo repository](https://github.com/StafLoker/jellyfin-format-media-organizer) for installation and configuration instructions.

## 13. Maintainerr

**Maintainerr** automatically removes media from your libraries based on rules you define — for example, delete movies that have been watched and untouched for 15 days, or purge content that was never played after 90 days. This keeps your storage from growing unbounded.

```bash
sudo mkdir -p /opt/maintainerr
sudo mkdir /var/lib/maintainerr
sudo chown 1000:1000 /var/lib/maintainerr
```

```bash
sudo vim /opt/maintainerr/docker-compose.yaml
```

```yaml title="/opt/maintainerr/docker-compose.yaml"
services:
    maintainerr:
        image: ghcr.io/maintainerr/maintainerr:latest
        container_name: maintainerr
        user: 1000:1000
        volumes:
          - /var/lib/maintainerr:/opt/data
        environment:
          - TZ=Europe/Madrid
        ports:
          - 7726:6246
        restart: unless-stopped
        networks:
          - maintainerr

networks:
  maintainerr:
    driver: bridge
    ipam:
      config:
        - subnet: 172.22.0.0/24
          gateway: 172.22.0.1
```

Configure the Jellyfin, Radarr, and Sonarr connections and notifications as needed.

### Rules

Define three rule categories per media type (Movie / TV):

#### Requested and not watched

Movie

```yaml
mediaType: MOVIES
rules:
  - "0":
      - operator: AND
        firstValue: Seerr.isRequested
        action: EQUALS
        customValue:
          type: boolean
          value: "true"
      - operator: AND
        firstValue: Seerr.mediaAddedAt
        action: BEFORE
        customValue:
          type: custom_days
          value: "30"
      - operator: AND
        firstValue: Jellyfin.viewCount
        action: EQUALS
        customValue:
          type: number
          value: 0
      - operator: AND
        firstValue: Jellyfin.favoritedBy
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
```

TV

```yaml
mediaType: SEASONS
rules:
  - "0":
      - operator: AND
        firstValue: Seerr.isRequested
        action: EQUALS
        customValue:
          type: boolean
          value: "true"
      - operator: AND
        firstValue: Seerr.mediaAddedAt
        action: BEFORE
        customValue:
          type: custom_days
          value: "30"
      - operator: AND
        firstValue: Jellyfin.sw_favoritedBy_including_parent
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
      - operator: AND
        firstValue: Jellyfin.sw_allEpisodesSeenBy
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
```

#### Watched media

Movie

```yaml
mediaType: MOVIES
rules:
  - "0":
      - firstValue: Jellyfin.viewCount
        action: BIGGER
        customValue:
          type: number
          value: 0
      - operator: AND
        firstValue: Jellyfin.lastViewedAt
        action: EQUALS
        customValue:
          type: custom_days
          value: "15"
      - operator: AND
        firstValue: Jellyfin.favoritedBy
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
  - "1":
      - operator: OR
        firstValue: Radarr.diskspace_remaining_gb
        action: SMALLER
        customValue:
          type: number
          value: 125
        arrDiskPath: /data
      - operator: AND
        firstValue: Jellyfin.viewCount
        action: BIGGER
        customValue:
          type: number
          value: 0
      - operator: AND
        firstValue: Jellyfin.favoritedBy
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
```

TV

```yaml
mediaType: SEASONS
rules:
  - "0":
      - firstValue: Jellyfin.sw_allEpisodesSeenBy
        action: COUNT_BIGGER
        customValue:
          type: number
          value: 0
      - operator: AND
        firstValue: Jellyfin.lastViewedAt
        action: BEFORE
        customValue:
          type: custom_days
          value: "15"
      - operator: AND
        firstValue: Jellyfin.sw_favoritedBy_including_parent
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
  - "1":
      - operator: OR
        firstValue: Sonarr.diskspace_remaining_gb
        action: SMALLER
        customValue:
          type: number
          value: 125
        arrDiskPath: /data
      - operator: AND
        firstValue: Jellyfin.sw_allEpisodesSeenBy
        action: COUNT_BIGGER
        customValue:
          type: number
          value: 0
      - operator: AND
        firstValue: Jellyfin.sw_favoritedBy_including_parent
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
```

#### Not watched media

Movie

```yaml
mediaType: MOVIES
rules:
  - "0":
      - firstValue: Jellyfin.viewCount
        action: EQUALS
        customValue:
          type: number
          value: 0
      - operator: AND
        firstValue: Jellyfin.addDate
        action: BEFORE
        customValue:
          type: custom_days
          value: "90"
      - operator: AND
        firstValue: Jellyfin.favoritedBy
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
  - "1":
      - operator: OR
        firstValue: Jellyfin.viewCount
        action: EQUALS
        customValue:
          type: number
          value: 0
      - operator: AND
        firstValue: Radarr.addDate
        action: BEFORE
        customValue:
          type: custom_days
          value: "90"
      - operator: AND
        firstValue: Radarr.diskspace_remaining_gb
        action: SMALLER
        customValue:
          type: number
          value: 75
        arrDiskPath: /data
      - operator: AND
        firstValue: Jellyfin.favoritedBy
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
```

TV

```yaml
mediaType: SEASONS
rules:
  - "0":
      - firstValue: Jellyfin.addDate
        action: BEFORE
        customValue:
          type: custom_days
          value: "90"
      - operator: AND
        firstValue: Jellyfin.sw_allEpisodesSeenBy
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
      - operator: AND
        firstValue: Jellyfin.sw_favoritedBy_including_parent
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
  - "1":
      - operator: OR
        firstValue: Jellyfin.addDate
        action: BEFORE
        customValue:
          type: custom_days
          value: "90"
      - operator: AND
        firstValue: Jellyfin.sw_allEpisodesSeenBy
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
      - operator: AND
        firstValue: Sonarr.diskspace_remaining_gb
        action: SMALLER
        customValue:
          type: number
          value: 75
        arrDiskPath: /data
      - operator: AND
        firstValue: Jellyfin.sw_favoritedBy_including_parent
        action: COUNT_EQUALS
        customValue:
          type: number
          value: 0
```

#### (Optional) Recommendation collection

Movie

```yaml
mediaType: MOVIES
rules:
  - "0":
      - firstValue: Jellyfin.favoritedBy
        action: COUNT_BIGGER
        customValue:
          type: number
          value: 0
      - operator: AND
        firstValue: Jellyfin.rating_audience
        action: BIGGER
        customValue:
          type: number
          value: 7
```

TV

```yaml
mediaType: SHOWS
rules:
  - "0":
      - firstValue: Jellyfin.sw_favoritedBy
        action: COUNT_BIGGER
        customValue:
          type: number
          value: 0
      - operator: AND
        firstValue: Jellyfin.rating_audience
        action: BIGGER
        customValue:
          type: number
          value: 7
```

## 14. Bazarr

**Bazarr** automatically downloads and synchronises subtitles for your movies and TV shows from providers like OpenSubtitles, integrated with Radarr and Sonarr.

```bash
sudo mkdir -p /var/lib/bazarr/config
sudo chown 1000:1000 /var/lib/bazarr/config
```

```bash
sudo mkdir -p /opt/bazarr
sudo vim /opt/bazarr/docker-compose.yaml
```

```yaml title="/opt/bazarr/docker-compose.yaml"
services:
  bazarr:
    image: lscr.io/linuxserver/bazarr:latest
    container_name: bazarr
    environment:
      - PUID=1000
      - PGID=1000
      - TZ=Europe/Madrid
    volumes:
      - /var/lib/bazarr/config:/config
    ports:
      - 7727:6767
    restart: unless-stopped
    networks:
      - bazarr

networks:
  bazarr:
    driver: bridge
    ipam:
      config:
        - subnet: 172.23.0.0/24
          gateway: 172.23.0.1
```
