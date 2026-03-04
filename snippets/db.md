---
sidebar_position: 3
sidebar_label: Databases
description: Quick commands for PostgreSQL, MySQL/MariaDB, and SQLite in a self-hosted environment.
tags: [snippets]
last_update:
  date: 2026-03-04
  author: Stafloker
---

# Database Snippets

Quick commands for working with common databases in a self-hosted environment.

## PostgreSQL

```bash
# Connect to a database
psql -U username -d dbname

# List all databases
psql -U postgres -c "\l"

# Dump a database
pg_dump -U username dbname > backup.sql

# Restore a database
psql -U username dbname < backup.sql
```

## MySQL / MariaDB

```bash
# Connect to MySQL
mysql -u root -p

# Show all databases
SHOW DATABASES;

# Dump a database
mysqldump -u root -p dbname > backup.sql

# Restore a database
mysql -u root -p dbname < backup.sql
```

## SQLite

```bash
# Open a database file
sqlite3 /path/to/db.sqlite

# Show tables
.tables

# Export to SQL
sqlite3 db.sqlite .dump > backup.sql
```
