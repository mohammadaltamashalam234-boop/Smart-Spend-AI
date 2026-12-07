# Deployment guide

## Local (Docker Compose)
See README. Services: `db` (MySQL 8, healthcheck), `backend` (waits for DB, runs `alembic upgrade head`, starts uvicorn), `frontend` (nginx serving the Vite build and proxying `/api`), optional `n8n`.
Data persists in the `mysql_data` volume (`docker compose down` keeps it; `down -v` wipes it).

## Cloud (one simple option: a VM such as AWS EC2 / Azure VM / DigitalOcean droplet)
1. Create an Ubuntu 22.04+ VM, open ports 80/443 (not 3307/8000).
2. `sudo apt install docker.io docker-compose-plugin git`; clone your repo.
3. `cp .env.example .env`; set strong `SECRET_KEY`, DB passwords, `ENVIRONMENT=production`, `CORS_ORIGINS=https://your-domain`, API keys.
4. Change the frontend port mapping to `80:80` (or put Caddy/Traefik/nginx with Let's Encrypt in front for HTTPS) and remove the `db` host-port mapping.
5. `docker compose up -d --build`; check `docker compose logs backend`.
6. Back up MySQL: `docker compose exec db mysqldump -u root -p smartspend > backup.sql`.

## Managed alternatives
- Frontend: Vercel/Netlify (`npm run build`, publish `dist`, set `VITE_API_URL=https://api.yourdomain`; add that origin to backend `CORS_ORIGINS`).
- Backend: Render/Railway/Fly.io from `backend/Dockerfile`; DB: managed MySQL (PlanetScale-compatible, Aiven, RDS). Run `alembic upgrade head` on release.

## CI/CD
`.github/workflows/ci.yml` runs on push/PR: backend pytest + migration up/down/up, frontend tests + build, Docker image builds. To add continuous deployment, append a job that SSHes to the VM (`docker compose pull && up -d`) using repository secrets.

## Production hardening checklist
Strong random `SECRET_KEY`; HTTPS only; restrict CORS; rate-limit `/api/auth/*` at the proxy; rotate keys; do not expose MySQL; regular backups.
