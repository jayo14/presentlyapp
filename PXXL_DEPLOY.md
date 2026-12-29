# Presently backend → Pxxl

## Why the first deploy failed
Pxxl deployed the repo root and detected Hono (Node) from root files. Presently backend is Django in `backend/`. Deploy **only /backend** as its own project.

## Dashboard steps
1. Deploy → GitHub → presentlyapp → tick **/backend only** (not frontend/mobile).
2. Framework: Django/Python (not Hono). Port 8000 / auto-detect.
3. Build: `pip install -r requirements.txt && python manage.py collectstatic --noinput`
4. Start: `sh entrypoint.sh gunicorn presently.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --threads 4 --worker-class gthread --timeout 30 --graceful-timeout 20 --max-requests 1000 --max-requests-jitter 200 --worker-tmp-dir /dev/shm --keep-alive 5`
   (entrypoint runs collectstatic + migrate, then execs gunicorn)
5. Health check: HTTP `/health`
6. Python 3.12.

## Env fixes before deploy
- `ALLOWED_HOSTS` add `presentlyapp.pxxl.pro` (keep getpresently.com.ng etc.)
- `CSRF_TRUSTED_ORIGINS` add `https://presentlyapp.pxxl.pro`
- `DEBUG=False`
- Do NOT copy `PORT=10000` from Render.
- `FIREBASE_SERVICE_ACCOUNT_JSON` must be ONE variable with the whole JSON on one line (escaped \n in private_key). The import split it into ~40 junk variables — delete those fragments, re-add as single-line JSON, or base64-encode.
- DATABASE_URL / REDIS_URL: point at Pxxl Postgres/Redis or keep external; migrate data with pg_dump/pg_restore if moving DB.
- Celery worker: add as second service (worker, no public route) start `celery -A presently worker --loglevel=info` if needed.

## After deploy
Test https://presentlyapp.pxxl.pro/health then switch DNS/api domain. Keep Render running until verified.

Health check path: /health
