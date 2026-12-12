# Deployment

## Topology

| Piece | Where | Notes |
|---|---|---|
| Web app | Vercel (`frontend/vercel.json`) or Cloudflare Workers (`wrangler.jsonc`) | `https://getpresently.com.ng` |
| API | Render web service (`backend/render.yaml`) | `https://api.getpresently.com.ng` (legacy `*.onrender.com` still allowed) |
| Worker | Render worker running Celery | Sends notifications and emails, scores attendance submissions |
| Database / cache | Render PostgreSQL and Redis | Redis is required for shared rate limits and idempotency locks |
| Mobile | EAS Build and Submit | Env vars in `mobile/eas.json` and on EAS (`eas env:create`) |

## Backend environment variables

Required in production:

- `SECRET_KEY` — the server refuses to start without it when `DEBUG` is not `True`.
- `DATABASE_URL`, `REDIS_URL`
- `FRONTEND_URL` (`https://getpresently.com.ng`), `BACKEND_URL`

Recommended:

- `ALLOWED_HOSTS` — defaults to the getpresently domains plus `RENDER_EXTERNAL_HOSTNAME`.
- `TRUSTED_PROXY_COUNT` — number of proxies in front of the app (default `1`). Set it to match your CDN/proxy chain or rate limits will see the wrong client IP.
- `ADMIN_URL` — change from `django-admin/`.
- `ENABLE_API_DOCS` — leave unset in production.

Integrations (feature is disabled or degraded when unset):

- Email: `RESEND_API_KEY`, `DEFAULT_FROM_EMAIL`, and optional fallback provider credentials (`SENDPULSE_*`, `MAILJET_*`, `MAILTRAP_API_TOKEN`, `AHASEND_*`, `GMAIL_*`)
- Push: `FIREBASE_SERVICE_ACCOUNT_JSON` or `FIREBASE_SERVICE_ACCOUNT_PATH`, `FCM_SERVER_KEY`
- Billing: `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY` (webhooks are rejected without the secret)
- Images: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- AI assistant: `GEMINI_API_KEY` (server-side only)
- Google sign-in: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- Maps: `GOOGLE_MAPS_API_KEY`

See `backend/.env.example` for the full list.

## Release checklist

1. `python manage.py check --deploy` against the production settings.
2. CI green (`.github/workflows/backend-tests.yml`).
3. Migrations: `entrypoint.sh` runs `migrate` on start. With more than one instance, run migrations as a separate release step to avoid races.
4. Confirm `/health/` returns 200 and an unauthenticated `GET /api/blog/posts/` works while `GET /api/sessions/` returns 401.
5. For mobile releases that change native modules, build a new binary; OTA updates are not enough.

## Custom domain

Point `api.getpresently.com.ng` at the Render service (CNAME) and add it as a custom domain in Render so a certificate is issued. Once it serves HTTPS, update `mobile/eas.json`, `frontend/vercel.json`, `frontend/.env.example` and the `BACKEND_URL` default, then retire the `*.onrender.com` entries in `PRODUCTION_HOSTS`.
