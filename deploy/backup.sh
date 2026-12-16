#!/bin/sh
# Nightly PostgreSQL backups into /backups (deploy/backups on the host).
#   backup.sh        run forever: one dump every day at BACKUP_HOUR (local time, TZ)
#   backup.sh once   take one dump now and exit (before an update, or to test)
# Dumps older than BACKUP_KEEP_DAYS days are deleted. Copy deploy/backups off the server too.
set -eu

dump() {
  file="/backups/frc-$(date +%Y-%m-%d-%H%M).dump"
  pg_dump --format=custom --no-owner --file="$file.partial"
  mv "$file.partial" "$file"
  find /backups -name 'frc-*.dump' -mtime +"${BACKUP_KEEP_DAYS:-14}" -delete
  echo "backup: wrote $file ($(du -h "$file" | cut -f1))"
}

if [ "${1:-}" = once ]; then
  dump
  exit 0
fi

while true; do
  now=$(date +%s)
  next=$(date -d "today ${BACKUP_HOUR:-3}:00" +%s)
  [ "$next" -gt "$now" ] || next=$(date -d "tomorrow ${BACKUP_HOUR:-3}:00" +%s)
  echo "backup: next dump at $(date -d "@$next")"
  sleep $((next - now))
  dump || echo 'backup: FAILED' >&2
done
