# Deployment

The platform ships as **one Docker image**: the API also serves the built web app, so the web app
and `/api` share one origin and the session cookie (`SameSite=Lax`, `Secure` in production) works
without CORS. The supported setup is **one server with Docker Compose** (`deploy/`):

| Service | Image | Role |
|---|---|---|
| `caddy` | `caddy:2` | The only public service (ports 80/443). Gets and renews the HTTPS certificate, redirects HTTP to HTTPS, proxies to the app. |
| `app` | built from `Dockerfile` | On start: applies migrations, imports `content/`, serves the API and the web app. |
| `db` | `postgres:17` | Data in the `db-data` volume; not reachable from outside the server. |
| `backup` | `postgres:17` | A `pg_dump` every night into `deploy/backups/`, kept 14 days. |

CI rehearses exactly this stack on every push (job "Production stack rehearsal"): build, start, HTTPS,
HTTP redirect, security headers, closed database and app ports, sign-up and sign-in over HTTPS, a
backup and its restore into an empty database.

Requirements and limits:

- HTTPS is mandatory: in production the session cookie is `Secure`, so sign-in does not work over plain HTTP.
- **One app instance.** Rate limits are kept in memory per process; a shared store is needed before scaling out.
- Password reset by e-mail needs an SMTP account (step 5); without it, an admin helps users who are locked out.

## 1. Server and domain

- A VPS with **Ubuntu 24.04 LTS, at least 2 GB RAM and 20 GB disk** (the image is built on the server;
  1 vCPU is enough for a few hundred users).
- A domain or subdomain, e.g. `learn.example.org`. At the DNS provider, add an **A record** (and an
  AAAA record if the server has IPv6) pointing to the server's address. Wait until
  `dig +short learn.example.org` returns that address: Caddy needs it to obtain the certificate.

## 2. Prepare the server

Sign in with SSH as a user with `sudo` (SSH keys, password login disabled), then:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y unattended-upgrades git
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw enable
```

Install Docker Engine with the Compose plugin following the official guide:
<https://docs.docker.com/engine/install/ubuntu/>, then let your user run Docker:
`sudo usermod -aG docker $USER` and sign in again.

Docker-published ports bypass `ufw`; in this stack only Caddy publishes ports (80/443), the app and
the database stay on the internal network.

## 3. Configure and start

```bash
git clone <repository-url> frc-learn
cd frc-learn/deploy
cp .env.example .env
chmod 600 .env
```

Edit `deploy/.env`: set `DOMAIN` to your domain and `POSTGRES_PASSWORD` to the output of
`openssl rand -hex 24`. This file holds the only secret; it is ignored by git and never copied into
the image. Then:

```bash
docker compose up -d --build
docker compose ps
curl https://learn.example.org/api/health
```

The first build takes several minutes. `/api/health` answers `{"status":"ok"}` only when the database
is reachable (otherwise 503).

## 4. First admin

Register your own account in the browser, then:

```bash
docker compose exec app node src/scripts/admin.ts grant <username>
```

Further admins can be appointed in the admin area (Users).

## 5. Password reset e-mails (optional)

Users can reset a forgotten password with a one-time link (valid for 30 minutes) sent by e-mail.
The feature is off until SMTP is configured; the sign-in page then tells users to ask an admin.

1. Create an account with an e-mail provider that offers SMTP (e.g. Brevo, Resend, Mailgun, or your
   domain's mail host) and verify your domain there (SPF/DKIM DNS records, as the provider explains),
   so the e-mails are not marked as spam.
2. Fill `SMTP_HOST`, `SMTP_PORT` (587 with STARTTLS or 465 with TLS), `SMTP_USER`, `SMTP_PASSWORD`
   and `SMTP_FROM` (e.g. `FRC Learn <no-reply@learn.example.org>`) in `deploy/.env`.
3. `docker compose up -d` and try "Forgot password?" on the sign-in page with your own account.
   Failed sends are logged (`docker compose logs app | grep "password reset"`).

## 6. Monitoring

- Containers restart automatically (`restart: unless-stopped`), also after a server reboot. The app
  has a Docker health check (`docker compose ps` shows `healthy`).
- Add an external uptime monitor (e.g. UptimeRobot, Better Stack or Healthchecks.io, free tiers) for
  `https://<domain>/api/health` every 5 minutes with e-mail alerts. It catches the app, database,
  certificate and server being down.
- Logs: `docker compose logs -f app` (JSON lines; rotated at 5 × 10 MB per service).
- Disk space: `df -h` and `docker system df` now and then; `docker image prune` removes old images after updates.

## 7. Backups

The `backup` service writes `deploy/backups/frc-<date>.dump` every night at 03:00 (`TZ`, default
Europe/Istanbul) and deletes dumps older than 14 days (`BACKUP_HOUR`, `BACKUP_KEEP_DAYS`).

- **Copy the backups off the server**: a backup on the same disk does not survive losing the server.
  For example, from another computer, daily: `rsync -a <user>@<server>:frc-learn/deploy/backups/ ~/frc-backups/`.
- Take one now: `docker compose exec backup sh /usr/local/bin/backup.sh once`.
- Backups contain personal data (e-mail addresses, password hashes): store copies encrypted or in a private place.

### Restore

```bash
cd frc-learn/deploy
docker compose stop app
docker compose exec -T db dropdb -U frc frc
docker compose exec -T db createdb -U frc frc
docker compose exec -T db pg_restore -U frc --no-owner -d frc < backups/frc-2026-12-16-0300.dump
docker compose start app
```

Test a restore occasionally (CI does it on every push, but your own copies deserve a check too).

## 8. Updates

```bash
cd frc-learn
sh deploy/update.sh
```

The script backs up the database, pulls the latest commit, rebuilds and restarts the app (migrations
and content import run on start) and waits until it is healthy. Content changes are released the
same way. Migrations only go forward: to roll back, check out the previous commit, restore the backup
taken by the update, and run `docker compose up -d --build`.

## Environment variables (reference)

| Variable | Required | Default in the image | Purpose |
|---|---|---|---|
| `DATABASE_URL` | yes | – | `postgresql://user:password@host:5432/db`. Keep it in the platform's secret store, never in the repository. |
| `WEB_ORIGIN` | yes | – | Public URL, e.g. `https://learn.example.org`. State-changing requests from other origins are rejected. |
| `TRUST_PROXY` | behind a proxy | `loopback` | Which proxies may set `X-Forwarded-For` (used for per-IP rate limits). Use the proxy's address or CIDR, e.g. `10.0.0.0/8`, or `1` for one hop. Wrong values let clients forge their IP or put everyone behind one IP. |
| `LOG_LEVEL` | no | `info` | `fatal` … `trace`, or `silent`. Logs are JSON on stdout. |
| `SESSION_TTL_DAYS` | no | `30` | Session lifetime. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | for password reset | port `587` | SMTP server for password reset e-mails. Off while `SMTP_HOST` is unset (in development the e-mail is written to the log instead). `SMTP_FROM` is required with `SMTP_HOST`. |
| `NODE_ENV`, `API_HOST`, `API_PORT`, `WEB_DIST_DIR` | no | `production`, `0.0.0.0`, `3000`, built web app | Set by the image; normally left alone. |

In the Compose stack these are set by `deploy/compose.yaml`; only `deploy/.env` needs editing.
`TRUST_PROXY` is Caddy's fixed internal address, so per-IP rate limits see the real client address.

## Other hosts

The image also runs on platforms that deploy Dockerfiles (Railway, Render, Fly.io) with managed
PostgreSQL: set the variables above, put HTTPS in front, run one instance and enable the platform's
database backups. The first admin is appointed with `node src/scripts/admin.ts grant <username>` in
the container's shell.

## Security notes

- Every response carries a strict Content Security Policy (scripts, styles, images and fonts only from
  the app's own origin), `X-Content-Type-Options`, `X-Frame-Options: DENY`, a referrer policy, and in
  production HSTS (one year, without `includeSubDomains`). API responses are `Cache-Control: no-store`.
- Rate limits: sign-up, sign-in and password checks have strict limits; every API request also counts
  against a per-IP (1200/min) and per-session (300/min) budget.
- Secrets come only from environment variables; `.env` files are never committed or copied into the image.
