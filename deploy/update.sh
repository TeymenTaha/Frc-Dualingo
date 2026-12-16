#!/bin/sh
# Release an update on the server: back up, pull, rebuild, restart, check health.
# Run from the repository: sh deploy/update.sh
set -eu
cd "$(dirname "$0")"

echo '1/4 Backing up the database'
docker compose exec -T backup sh /usr/local/bin/backup.sh once

echo '2/4 Pulling the latest code'
git -C .. pull --ff-only

echo '3/4 Building and restarting (migrations and content import run on start)'
docker compose up -d --build

echo '4/4 Waiting for the app to become healthy'
for attempt in $(seq 1 60); do
  status=$(docker inspect --format '{{.State.Health.Status}}' "$(docker compose ps -q app)")
  if [ "$status" = healthy ]; then
    echo 'Update complete.'
    exit 0
  fi
  sleep 3
done
echo 'The app did not become healthy. Logs: docker compose logs app' >&2
exit 1
