#!/usr/bin/env bash
# Sauvegarde PostgreSQL au format custom, 14 jours conservés.
# Testée dans l'environnement de démonstration (dump + restauration dans une base vide).
# Planification suggérée (non exécutée ici) : crontab -> 30 2 * * * /srv/demandespro/deploy/backup.sh
set -euo pipefail
set -a; . /srv/demandespro/.env.prod; set +a
DEST=/srv/backups
mkdir -p "$DEST"
F="$DEST/demandespro_$(date +%Y%m%d_%H%M).dump"
pg_dump --format=custom --file="$F" "$DATABASE_URL"
find "$DEST" -name 'demandespro_*.dump' -mtime +14 -delete
echo "Sauvegarde : $F"
