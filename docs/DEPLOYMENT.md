# Deployment

The platform ships as **one Docker image**: the API also serves the built web app, so the web app
and `/api` share one origin and the session cookie (`SameSite=Lax`, `Secure` in production) works
without CORS. The image runs anywhere that runs containers; it only needs PostgreSQL and HTTPS in
front of it.

## Requirements

- A container runtime (Docker, a VPS, or a platform that deploys Dockerfiles such as Railway, Render or Fly.io).
- PostgreSQL 15 or newer (managed or self-hosted). The image does not include a database.
- HTTPS termination in front of the container (the platform's load balancer, Caddy, nginx, ...).
  In production the session cookie is `Secure`, so **sign-in does not work over plain HTTP**.
- **One instance.** Rate limits are kept in memory per process; running several replicas would
  multiply them. A shared store is needed before scaling out.

## Environment variables

| Variable | Required | Default in the image | Purpose |
|---|---|---|---|
| `DATABASE_URL` | yes | – | `postgresql://user:password@host:5432/db`. Keep it in the platform's secret store, never in the repository. |
| `WEB_ORIGIN` | yes | – | Public URL, e.g. `https://learn.example.org`. State-changing requests from other origins are rejected. |
| `TRUST_PROXY` | behind a proxy | `loopback` | Which proxies may set `X-Forwarded-For` (used for per-IP rate limits). Use the proxy's address or CIDR, e.g. `10.0.0.0/8`, or `1` for one hop. Wrong values let clients forge their IP or put everyone behind one IP. |
| `LOG_LEVEL` | no | `info` | `fatal` … `trace`, or `silent`. Logs are JSON on stdout. |
| `SESSION_TTL_DAYS` | no | `30` | Session lifetime. |
| `NODE_ENV`, `API_HOST`, `API_PORT`, `WEB_DIST_DIR` | no | `production`, `0.0.0.0`, `3000`, built web app | Set by the image; normally left alone. |

## Build and run

```bash
docker build -t frc-learn .
docker run -d --name frc-learn -p 3000:3000 \
  -e DATABASE_URL='postgresql://…' \
  -e WEB_ORIGIN='https://learn.example.org' \
  -e TRUST_PROXY='1' \
  frc-learn
```

On every start the container:

1. applies pending database migrations (`prisma migrate deploy`),
2. synchronises the learning content from `content/` (content removed from the files is archived, never deleted),
3. starts the server on port 3000. `GET /api/health` reports readiness; the image has a Docker `HEALTHCHECK`.

CI (`.github/workflows/ci.yml`) builds the image on every push and checks exactly this start-up,
the web app, the API and the security headers.

## First admin

The first admin is appointed from the command line inside the running container:

```bash
docker exec frc-learn node src/scripts/admin.ts grant <username>
```

Further admins can be appointed in the admin area (Users).

## Releasing an update

1. **Back up the database first** (below). Migrations only go forward; a rollback means restoring the backup.
2. Build and start the new image; it migrates and imports content on start.
3. Check `/api/health` and sign in once.

## Backups

Take a nightly dump and keep several days, stored away from the database server:

```bash
pg_dump --format=custom --no-owner "$DATABASE_URL" > "frc-$(date +%F).dump"
```

Restore into an empty database:

```bash
pg_restore --no-owner --dbname "$DATABASE_URL" frc-2026-12-16.dump
```

Managed PostgreSQL services usually offer automatic backups and point-in-time recovery; enable them
as well. Test a restore occasionally — an untested backup is not a backup.

## Example: a single VPS with Caddy

Caddy obtains and renews the HTTPS certificate automatically. `Caddyfile`:

```
learn.example.org {
  reverse_proxy 127.0.0.1:3000
}
```

Run the container with `-p 127.0.0.1:3000:3000` (only Caddy can reach it) and `TRUST_PROXY=127.0.0.1`.
PostgreSQL can run on the same machine (bound to localhost) or as a managed service.

## Security notes

- Every response carries a strict Content Security Policy (scripts, styles, images and fonts only from
  the app's own origin), `X-Content-Type-Options`, `X-Frame-Options: DENY`, a referrer policy, and in
  production HSTS (one year, without `includeSubDomains`). API responses are `Cache-Control: no-store`.
- Rate limits: sign-up, sign-in and password checks have strict limits; every API request also counts
  against a per-IP (1200/min) and per-session (300/min) budget.
- Secrets come only from environment variables; `.env` files are never committed or copied into the image.
