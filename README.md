# Presently

Attendance for Nigerian lecture halls that is hard to fake. Lecturers open a session, students check in from their phone, and the server decides whether each check-in looks genuine.

Live at [getpresently.com.ng](https://getpresently.com.ng). API at `api.getpresently.com.ng`.

## What it does

- **Lecturers** create a session for a course and venue, share a QR code or check-in link, watch check-ins arrive, and review anything flagged.
- **Students** scan the QR code or open the link, and the app collects location samples and device signals before submitting.
- **Class reps** can mark attendance manually for their own courses.
- **Admins** manage institutions, colleges, departments, venues, courses, users and staff permissions.
- **Reports** export recorded attendance as PDF, Excel or CSV. **Exam clearance** is calculated from recorded attendance against the configured threshold (`EXAM_CLEARANCE_THRESHOLD`), with lecturer/admin approve and reject overrides and a CSV report. Stored/scheduled reports, session/student/department reports and clearance certificates return `501 Not Implemented` (see [`TECHNICAL_DEBT.md`](TECHNICAL_DEBT.md), item C1).

### What verification does, and does not, guarantee

Each check-in is scored from location accuracy, distance from the venue, sample stability, movement, device and network signals. Low-confidence check-ins are flagged for the lecturer instead of being silently accepted.

This raises the cost of proxy attendance (a friend scanning for you, checking in from the hostel). It does **not** stop a determined attacker with a rooted or modified device, because several signals come from the client. Treat flagged and accepted results as strong evidence, not proof. Server-side hardening (rotating QR tokens, app attestation) is tracked in [`AUDIT_AND_REMEDIATION_PLAN.md`](AUDIT_AND_REMEDIATION_PLAN.md).

## Repository layout

```
backend/     Django REST API (JWT auth, Celery tasks, Paystack billing)
frontend/    React + Vite web app and PWA
mobile/      Expo (React Native) app for students and lecturers
docs/        Design, deployment and SEO notes
```

Backend apps: `institutions` (users, courses, sessions, check-in), `attendance` (GPS-scored submissions), `analytics`, `reports`, `exam_clearance`, `notifications`, `billing`, `blog`, `system`, `accounts` (device security).

## Quick start

### Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # set SECRET_KEY, and DEBUG=True for local work
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver  # http://localhost:8000
```

`SECRET_KEY` is required whenever `DEBUG` is not `True`; the server refuses to start without it.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local  # VITE_API_URL=http://localhost:8000/api
npm run dev                 # http://localhost:3000
```

### Mobile

```bash
cd mobile
bun install                 # or npm install
bunx expo start
```

Builds use EAS. Public build variables live in `mobile/eas.json` and must also be created on EAS with `eas env:create`.

## Configuration notes

- **Hosts:** production allows `getpresently.com.ng`, `www.`, `api.` and the legacy Render hostnames. Override with `ALLOWED_HOSTS`.
- **Proxy:** `TRUSTED_PROXY_COUNT` (default `1`) is how many reverse proxies append to `X-Forwarded-For`. It controls which client IP rate limits and logs trust.
- **API docs:** Swagger and ReDoc are hidden in production. Set `ENABLE_API_DOCS=True` to expose them.
- **AI assistant:** the Gemini key is server-side only (`GEMINI_API_KEY`); the web app calls `/api/system/ai/*`.
- **Rate limiting** relies on a shared cache. Set `REDIS_URL` in production; without it limits are per process.

## Testing

Backend tests need `DEBUG=True` locally (otherwise the HTTPS redirect returns 301):

```bash
cd backend
DEBUG=True SECRET_KEY=local python manage.py test attendance billing utils analytics notifications system \
  institutions.test_auth_rate_limit institutions.test_session_notifications \
  institutions.test_staff_invites institutions.test_onboarding institutions.tests_onboarding \
  institutions.test_spatial institutions.test_stability institutions.tests \
  institutions.test_comprehensive institutions.test_tenancy institutions.test_privilege_escalation \
  institutions.test_security_hardening institutions.test_emails exam_clearance reports presently
```

That list is what CI runs (`.github/workflows/backend-tests.yml`, including the security regression suites).

```bash
cd frontend && npm test          # Vitest unit tests
cd frontend && npm run test:e2e  # Playwright, API mocked
cd mobile && npx jest            # Jest
```

## Deployment

- **Backend:** Render (`backend/render.yaml`) with PostgreSQL, Redis and a Celery worker. The container image is `backend/Dockerfile`.
- **Frontend:** Vercel (`frontend/vercel.json`) or Cloudflare Workers (`wrangler.jsonc`).
- **Mobile:** EAS Build and Submit.

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for step-by-step notes.

## Security and maintenance

- [`SECURITY.md`](SECURITY.md): security model, reporting, contributor rules.
- [`TECHNICAL_DEBT.md`](TECHNICAL_DEBT.md): known gaps with evidence and next steps.
- Production CORS/CSRF trust only the production origins and `FRONTEND_URL`; add more with `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` (comma-separated, https).

## Roles

`ADMIN`, `LECTURER`, `STUDENT`, `CLASS_REP`. Staff access beyond these roles is granted through RBAC permissions and invitations.

## License

Proprietary. See [LICENSE](LICENSE).
