# Security

## Reporting a vulnerability

Email **contact@getpresently.com.ng** with a description and reproduction steps. Please do not open a public issue for security reports. Expect an acknowledgement within a few working days.

## Security model in brief

- **Authentication:** JWT access tokens (1 h) and rotating, blacklisted refresh tokens (7 d). Web clients opt into an HttpOnly, `SameSite=Lax` refresh cookie scoped to `/api/auth/` via the `X-Token-Delivery: cookie` header; mobile receives the refresh token in the response body.
- **Authorization:** every API view defaults to `IsAuthenticated`. Admin and staff actions go through RBAC (`institutions/rbac.py`) and tenant scoping (`utils/tenancy.py`: `scope_courses`, `scope_for_admin`). New endpoints that list or fetch objects **must** be scoped through these helpers; add a case to `institutions/test_tenancy.py` or `institutions/test_privilege_escalation.py`.
- **Abuse controls:** unauthenticated auth endpoints (login, register, OTP, password reset, reset-token verification, staff invite acceptance) use `auth_rate_limited` (per IP, per email, per IP+email). OTP verification locks after 5 wrong guesses. Rate limits need a shared cache: set `REDIS_URL` in production.
- **Default throttling:** every DRF view is throttled per client IP (anonymous, `THROTTLE_RATE_ANON`, default 600/min) and per user (`THROTTLE_RATE_USER`, default 1200/min). The limits are deliberately generous because a lecture hall can share one NAT address. Throttling is off when `DEBUG=True` unless `API_THROTTLING_ENABLED=True`.
- **Fail-closed brute-force controls:** OTP attempt counters live in a dedicated `security` cache that raises on Redis errors, so OTP verification returns 503 instead of allowing unlimited guesses. django-ratelimit treats an unreadable counter as limited (`RATELIMIT_FAIL_OPEN=False`). The general default cache and DRF throttles still fail open so a Redis outage does not take down the whole API.
- **Staff invitations:** an invitation can only create a new admin account or attach staff access to an existing admin. It never promotes or resets the password of an existing student, lecturer or class rep, and never reactivates a deactivated account.
- **Webhooks:** Paystack webhooks are authenticated with HMAC-SHA512 over the raw body (`billing/paystack.py`).
- **Transport and cookies:** `DEBUG=False` enables HTTPS redirect, HSTS (1 year, preload), secure cookies and `X-Forwarded-Proto` trust. Set `TRUSTED_PROXY_COUNT` to the real number of proxies in front of the app.
- **Browser origins:** CORS and CSRF trust only the production origins plus `FRONTEND_URL`. Localhost and Codespaces origins are trusted only when `DEBUG=True`. Extra origins go in `CORS_ALLOWED_ORIGINS` / `CSRF_TRUSTED_ORIGINS` (https only).
- **API docs:** Swagger/ReDoc are exposed only in `DEBUG` or when `ENABLE_API_DOCS=True`.
- **Attendance integrity:** check-ins are unique per (session, student), written inside transactions and scored server-side. Several signals are client-reported, so a rooted or modified device can defeat them; see `README.md`.

## Rules for contributors

1. Never commit secrets. `.env*` files are ignored; use `*.example` files with placeholders only. EAS public variables live in `mobile/eas.json`; real secrets use `eas env:create --visibility secret`.
2. Do not set `CORS_ALLOW_ALL_ORIGINS=True` in production (credentials are enabled; settings emits a warning).
3. Every bug fix in an auth, permission or tenancy path ships with a regression test.
4. Dependencies: CI runs `pip-audit` and `npm audit` (non-blocking, read the output). Upgrade within the current major version first; test before taking a major bump.
5. Keep `frontend/package-lock.json`, `pnpm-lock.yaml` and `bun.lock` in step. Vercel (bun), Cloudflare (`wrangler.jsonc` runs pnpm) and CI (npm) each read a different lockfile. Regenerate the other two after changing `package.json`.

## Secret scanning

CI runs gitleaks over the full history (`.github/workflows/secret-scan.yml`); reviewed false positives are fingerprinted in `.gitleaksignore`. The 2026-12-19 history scan (1,128 commits) found one real exposure: a **Novu secret key** committed in `PRODUCTION_SETUP.md` and `backend/.env.example` (the integration has since been removed from the code). **Revoke that key in the Novu dashboard**; it remains readable in git history. Everything else was test passwords, template IDs, a public Firebase web key, placeholder tokens or vendored minified JS.

## Known gaps

See [`TECHNICAL_DEBT.md`](TECHNICAL_DEBT.md) (section "Security backlog") and `AUDIT_AND_REMEDIATION_PLAN.md`.
