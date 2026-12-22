#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="/var/backups/safir-connect"
DATE_TAG="$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

docker exec safir-postgres pg_dump -U safir -Fc safir_connect_prod > "$BACKUP_DIR/prod_${DATE_TAG}.dump"
docker exec safir-postgres pg_dump -U safir -Fc safir_connect_preprod > "$BACKUP_DIR/preprod_${DATE_TAG}.dump"

# Conserver les 14 derniers jours de sauvegardes
find "$BACKUP_DIR" -type f -name "*.dump" -mtime +14 -delete
echo "Backup OK: $BACKUP_DIR/prod_${DATE_TAG}.dump"
