# Presently backend → Pxxl

Deploy **only `backend/`** — never the repo root (Pxxl detects Hono/Node there
and the build fails). The stack is declared as a blueprint in
`backend/pxxl.toml`: web service (`presentlyapp`, root `backend`), private
Celery worker (`presentlyapp-worker`), PostgreSQL 17 and Redis.

## Deploy

```bash
pxxl blueprint plan    # preview, changes nothing
pxxl blueprint apply   # creates services + databases, starts first deploy
```

The Pxxl GitHub App must have access to `jayo14/presentlyapp`. Services deploy
from `main`; pushes to `main` redeploy automatically.

## Environment

Set in the blueprint: `DEBUG=False`, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`,
`CORS_ALLOW_ALL_ORIGINS=False`, `FRONTEND_URL`, `BACKEND_URL`, `ADMIN_URL`,
plus `DATABASE_URL` / `REDIS_URL` wired from the blueprint databases.

Set in Pxxl only, never in git: `SECRET_KEY` (required — Django refuses to
boot in production without it) and the optional integration keys
(`RESEND_API_KEY`, `FIREBASE_SERVICE_ACCOUNT_JSON` as one single-line or
base64 value, `PAYSTACK_SECRET_KEY`, `CLOUDINARY_*`, `GEMINI_API_KEY`,
`GOOGLE_CLIENT_ID/SECRET`, `GOOGLE_MAPS_API_KEY`). Do not copy `PORT` from
Render; Pxxl injects it (web port 8000).

## Verify

Health check path: `/health`

```bash
curl https://presentlyapp.pxxl.pro/health
curl https://presentlyapp.pxxl.pro/api/health/
curl https://presentlyapp.pxxl.pro/api/warmup/
curl https://presentlyapp.pxxl.pro/api/blog/posts/
curl https://presentlyapp.pxxl.pro/api/institutions/
```

Auth-guarded routes (e.g. `/api/auth/me/`) should return 401 without a token,
not 500. The entrypoint runs collectstatic + migrate before gunicorn starts,
so a fresh database is migrated on first boot. To carry production data over,
restore a `pg_dump` into the Pxxl Postgres and redeploy.
