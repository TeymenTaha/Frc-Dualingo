#!/bin/sh
# Container start: apply pending migrations, synchronise the learning content from content/,
# then start the API (which also serves the built web app from WEB_DIST_DIR).
# Run a single instance: rate limits are kept in memory (see docs/DEPLOYMENT.md).
set -eu
npx prisma migrate deploy
node src/scripts/content.ts import
exec node src/server.ts
