# Presently — Audit & Remediation Plan

Scope: backend (Django/DRF), frontend (React/Vite PWA), mobile (Expo), infra/deploy, docs, product positioning.

**Method and limits.** This is a static review. I read settings, URL wiring, the whole auth flow, the attendance pipeline, billing webhooks, permissions on the main viewsets, the frontend API client, mobile config and storage, and the repo layout. I did **not** run the backend or frontend test suites or the apps, and I did not read every file (the repo is about 212k lines of JS/TS/Python). Findings marked **[verified]** were confirmed by reading the exact code; **[likely]** means the pattern is clearly present but I did not trace every caller. Treat this as a prioritised map, not a complete census. Part B lists areas I did not cover.

---

## Part A — Findings

### P0 — Fix before any further release

| # | Finding | Where | Evidence / impact |
|---|---|---|---|
| A1 | **Attendance check-in is probably broken: `score_submission_task` is never imported in the view.** [verified] | `backend/attendance/views.py:362` | The name is used inside `transaction.on_commit(lambda: score_submission_task.delay(...))`. No import of `.tasks` exists in the file (only `tests.py` imports it). When the lambda runs it raises `NameError` after the DB commit. The submission row is saved as PENDING and is never scored, and the client probably gets a 500. Tests may pass because they call the task directly. This is the core product action. |
| A2 | **Email-verification OTP can be brute-forced, and success issues full JWTs.** [verified] | `institutions/views.py` `verify_email_otp_view`, `send_verification_otp_view` | Both are `AllowAny` with no `@ratelimit` and no failed-attempt counter. The OTP is a 6-digit code, so there are 10^6 possibilities. It is stored in plaintext. A correct guess returns access and refresh tokens. Anyone who knows an unverified user's email can take over the account. The send endpoint also allows email-bombing and user enumeration (404 "User not found"). |
| A3 | **Login has no rate limiting.** [verified] | `institutions/views.py` `login_view` | The view checks `getattr(request, 'limited', False)`, but no `@ratelimit` decorator is applied, so the flag is never set. Credential stuffing and brute force are unthrottled. The `google_auth_view` does have the decorator, which shows the intent. |
| A4 | **Google sign-in: account takeover risk, and a security check that does nothing.** [verified] | `institutions/views.py` `google_auth_view` | (a) Users are matched by email with `get_or_create`, and `email_verified` from the token is never checked. (b) The secondary `GOOGLE_CLIENT_ID` verification catches its exception and only logs it, so a failure does not block login. (c) Existing password accounts are silently converted (`signup_method='google'`). (d) `str(e)` from Firebase is returned to the client. |
| A5 | **Insecure fallbacks for production secrets.** [verified] | `presently/settings.py` | `SECRET_KEY` falls back to a hardcoded `django-insecure-...` value. `ALLOWED_HOSTS` defaults to `*`, and `render.yaml` sets it to `*`. Missing config therefore results in a running, forgeable-JWT server instead of a crash. |
| A6 | **Default DRF permission is `AllowAny`.** [verified] | `settings.py` `REST_FRAMEWORK` | Every new view is public unless someone remembers to lock it. Combined with a 2,800-line `views.py`, this is a standing risk. Swagger and ReDoc are also public in production. |
| A7 | **The anti-cheat model trusts the client.** [verified] | `attendance/scoring.py`, `SubmitAttendanceView`, `mobile/hooks/useAttendanceSession.ts` | `mock_gps_flag`, `suspiciously_still`, `behavioral_flags`, `sample_count`, `coordinates`, `confidence_score` and `device_fingerprint` are all client-supplied. The server only recomputes a score from those same claims. A modified client sends `mock_gps_flag: false`, enough samples and in-range coordinates, and is ACCEPTED. The README's "GPS verification" claim is not backed by anything a motivated student can't bypass. The mock-location check on mobile reads `(loc as any).mocked`, which the OS only sets on some Android builds. |
| A8 | **Client IP is spoofable.** [verified] | `attendance/views.py::_get_client_ip`, `login_view` | Both use the first `X-Forwarded-For` value, which the client controls. Any IP-based signal (travel-speed anomalies, attempt logs, new-device alerts) can be forged. Take the proxy-appended (right-most trusted) hop instead. |

### P1 — High

| # | Finding | Where |
|---|---|---|
| B1 | **Password reset leaks and under-protects.** [verified] No rate limit. Returns 404 for unknown emails (enumeration). Reset does not blacklist outstanding refresh tokens, so a stolen session survives a password change. Token lifetime is Django's default (3 days) while the email says 30 minutes. The email's "location" field is just the IP, which is also the spoofable one. `change_password_view` probably has the same session issue [likely]. |
| B2 | **Client-supplied session validity: stale cache.** [verified] `_get_session_cached` caches the session for 300 s and never invalidates on `end`. `getattr(session,'is_active',True)` is always true because the cached dict has no `is_active`. After a lecturer ends a session, check-ins pass the synchronous checks for up to 5 minutes. The later locked lookup `.get(pk=..., is_active=True)` then raises `DoesNotExist` and returns a 500 instead of a clean 400. |
| B3 | **Two parallel attendance systems.** [verified] `institutions.Attendance` (with `perform_attendance_check_in`, QR/magic link path) and `attendance.AttendanceSubmission/AttendanceRecord` (GPS-scored path) coexist. Analytics, reports and exam clearance must each choose one. Any divergence gives wrong attendance percentages and wrong exam clearance, which are high-stakes outputs. `ATTENDANCE_PIPELINE_AUDIT.md` already hints at this. |
| B4 | **Duplicated and shadowed logic.** [verified] `_haversine_metres`, `_server_recompute_score`, `_determine_verdict` are defined in `attendance/views.py` and also imported from `.scoring`. The imports sit at the top, so the later local `def`s win and `scoring.py` is dead for the view path while the task uses `scoring.py`. The view's rules and the task's rules can therefore drift apart. Same file duplicates `UserLoginSerializer(...)` assignment in `login_view`. |
| B5 | **Synchronous fan-out in the request path.** [verified] `AttendanceSessionViewSet.perform_create` loops over every enrolled student and, per student, creates a notification, sends push and sends email inline. On a 300-student course this is 900+ blocking calls inside a gunicorn worker with `--timeout 30`. Failure is swallowed. It should be a Celery task with `bulk_create`. |
| B6 | **Authorization inconsistencies.** [verified] `UserViewSet` uses DRF's `permissions.IsAdminUser` (needs `is_staff`), while the rest of the app uses the custom role-based `IsAdminUser`. ADMIN-role users who are not staff are locked out of user management, or staff flags are being used as an accidental second role system. `AttendanceSessionViewSet.get_permissions` has a redundant branch and relies on `get_queryset` for scoping. ADMIN users see every institution's sessions and users, so there is no tenant isolation if an institution admin is meant to be scoped [needs a product decision]. |
| B7 | **Billing hardening.** [verified] Paystack HTTP calls have no `timeout`, so a hung Paystack stalls workers. [likely] Webhook events are enqueued with no event-id dedupe table (the tasks have an idempotency wrapper, but replayed events with new payload IDs are not de-duplicated at the DB level). `verify_webhook_signature` signs with `PAYSTACK_SECRET_KEY` and defaults it to `''`. If unset, the HMAC key is empty. Fail closed when the key is missing. |
| B8 | **Public unauthenticated session lookup.** [verified] `public_check_in_view` GET returns the full `AttendanceSessionSerializer` for anyone holding a code. Check which fields it exposes (lecturer coordinates, venue, course), and return a minimal public shape. |
| B9 | **Gemini API key shipped in the browser bundle.** [verified] `VITE_GEMINI_API_KEY` and `vite.config.ts` `define: 'process.env.GEMINI_API_KEY'` inline the key into client JS. Anyone can extract it and spend your quota. The AI assistant and timetable-image analysis must be proxied through the backend. |
| B10 | **Tokens in `localStorage` (web) and `AsyncStorage` (mobile).** [verified] On web, any XSS exfiltrates a 7-day refresh token. On mobile, AsyncStorage is unencrypted. Use `expo-secure-store` on mobile. On web, prefer a short-lived access token in memory plus an HttpOnly, `SameSite` refresh cookie. At minimum, add a strict CSP. |
| B11 | **Production Docker/deploy mismatches.** [verified] `SECURE_SSL_REDIRECT=True` with a `/health` check on Render and `SECURE_PROXY_SSL_HEADER` is fine, but the Dockerfile runs gunicorn with default 1 sync worker and no `--timeout`. The `Procfile`, `render.yaml` and Dockerfile each start the app differently. Migrations run on every container start in `entrypoint.sh`, which races when several instances boot. `docker-compose.yml` is `version: '3.8'` (obsolete key), runs `DEBUG` default `True`, and mounts source over the image. A GitHub Action pings the service every 10 minutes to defeat free-tier sleep; this is a workaround, not a deployment strategy, and it hides cold-start UX problems. |
| B12 | **Unnecessary and misleading mobile permissions and config.** [verified] `RECORD_AUDIO` is requested but nothing uses it. `locationAlwaysPermission` text promises background use that the app doesn't need (stores reject or flag this). `EXPO_PUBLIC_ENABLE_LOGGING=true` is set in the **production** EAS profile. `router.origin: "https://rork.com/"` and `start` scripts still reference the Rork generator. `AGENTS.md` requires env vars in both `eas.json` and EAS servers. I can't verify the server-side half from here. |

### P2 — Medium

| # | Finding |
|---|---|
| C1 | **Giant files.** `institutions/views.py` (2,812 lines: auth, 12 viewsets, helpers), `institutions/models.py` (1,439), `serializers.py` (942), mobile `dashboard.tsx` (1,287), `create-course.tsx` (906), `useApi.tsx` (677). Split by domain: `auth/`, `courses/`, `sessions/`, `venues/`. |
| C2 | **Repo hygiene.** Committed: `*.backup` files, `Login_FIXED.tsx`, `index.css.original`, `eslint-output.json` (0 bytes), `hooks-output.txt`, `frontend/supabase/.temp/*`, `backend/all_migrations_out.txt`, `templates_output.json`, `staticfiles/`, ad-hoc scripts (`safe_dump.py`, `one_off_sync.py`, `fix_sequences.py`, `get_db_info_v3.py`, `test_final.py`, `test_pure.py` at backend root, `tools/*.py`), a stray root file named `public`, both `package-lock.json` and `pnpm-lock.yaml` in `frontend/`, `bun.lock` in `mobile/`, and marketing output (`brag-output/` with a video). 20+ markdown status/summary docs in `docs/` and root (`FINAL_SUMMARY_OLD`, `IMPLEMENTATION_SUMMARY_COMPLETE`, `PR_SUMMARY`...). |
| C3 | **Legacy Supabase remnants** in a Django project: `frontend/supabase/` migrations and schema, `.env.example` comments about Supabase. Two sources of truth for the schema. |
| C4 | **Duplicate frontend trees.** `frontend/components` (59 top-level entries) vs `frontend/src/components`, `frontend/types.ts` vs `types/` vs `src/types/`, two `ServerWarmupBanner.tsx`, two `LandingFooter.tsx`, two `SearchExpand`-style header systems. Hosting config is also duplicated: `vercel.json`, `worker.mjs`/`wrangler.jsonc` (Cloudflare), Koyeb docs, Render. Pick one. |
| C5 | **Inconsistent API error contract.** Some views return `{success, error}`, others `{error}`, others DRF `{detail}`, others raw serializer errors. `login_view` builds `error_message = f"{field}: {detail}"`. Clients need a single envelope. Also many `except Exception` blocks that return `str(e)` or swallow errors (`logout_view` returns success with `error` text). |
| C6 | **Email infrastructure is over-built and fragile.** `presently/email_failover.py` (696 lines) rotates across Resend, SendPulse, Mailjet, Mailtrap, AhaSend and Gmail with hand-rolled daily budgets (100/400/200/150/33/500) held in a cache that may be `locmem` or Redis with `IGNORE_EXCEPTIONS=True`. Budgets reset incorrectly if Redis blips. Verification emails are *the* login path; a transactional provider with a proper plan is simpler. Hosted template IDs are hardcoded as defaults in settings. |
| C7 | **Cache misconfiguration.** `django_redis` with `IGNORE_EXCEPTIONS=True` makes rate limiting fail open silently when Redis is down. Falling back to `LocMemCache` per process means rate limits under gunicorn `--workers 2` are per-worker. |
| C8 | **Dependency hygiene.** `requirements.txt` includes tooling that is not runtime (`nox`, `virtualenv`, `argcomplete`, `render-cli`, `rich 12.6`, `distlib`), `pandas`/`numpy` for exports (heavy for a 512 MB free tier), both `google-cloud-firestore` and `google-cloud-storage` with no obvious use, `django-compression-middleware` and `django.middleware.gzip` (the latter is what's used), and no lock file. `drf-yasg` is in maintenance mode. Frontend carries both `leaflet` and `maplibre-gl` and `mapbox-gl-draw`, two icon libraries plus `lucide`, `@google/genai` in the client, and Capacitor packages although the mobile app is Expo. |
| C9 | **Test gaps.** Mobile has one test file (`locationMath.test.ts`). Frontend has 8 unit tests plus Playwright specs that need a live backend. Backend has substantial tests, but the bug in A1 shows they bypass the HTTP→task path. No CI workflow runs tests or lint (the only workflow is the keep-alive ping). |
| C10 | **Observability.** `print()` calls at settings import time (`print('INFO: Using multi-provider...')`), 34 `console.log` calls in app code, `Debug logs removed for security purposes` comments left in place. No structured logging config, no Sentry or equivalent. The Cloudflare worker returns an opaque 500. |
| C11 | **`RemoveWWWMiddleware` runs before `SecurityMiddleware` and calls `get_host()`** on every request, which raises `DisallowedHost` for unknown hosts with `ALLOWED_HOSTS=*` being the only thing masking it. It also redirects API calls (POST becomes GET on a 301). |
| C12 | **Admin config.** `ADMIN_URL` defaults to `django-admin/`. The Unfold `environment_callback` always shows "Development". `EXTENSIONS.modeltranslation` flags are config for a package that isn't installed. |
| C13 | **Models.** `EmailVerificationOTP.__str__` prints the OTP (leaks into admin and logs). Mixed `uuid`/integer pks (`session.uuid` vs `session.id`, and `AttendanceSessionViewSet.get_object` tries UUID then falls back). |

### UI / UX flow findings

Based on reading flows, not on screenshots or running the apps.

| # | Finding |
|---|---|
| U1 | **Unverified-login dead end.** Login for an unverified user returns HTTP 200 with `success: true` but no tokens and sends a fresh OTP on every attempt. Clients must read `requires_email_verification` to avoid treating it as logged in. Combined with A2 and email provider budgets (e.g. AhaSend at 33/day), a few login attempts can exhaust the quota for everyone. |
| U2 | **`otp_send_failed` paths return `success: true`.** The user sees "Verification code generated" and no email arrives. Expose a clear retry state with a cooldown timer. |
| U3 | **Free-tier cold starts leak into UX.** The app ships a warm-up banner, warm-up docs, a keep-alive cron and a 45 s axios timeout. A student at the lecture-hall door waiting 30+ s to check in is the worst case for this product. Fix with a paid always-on instance, not more banners. |
| U4 | **Offline/slow-network check-in.** The mobile app queues attendance in AsyncStorage (`ATTENDANCE_QUEUE`). The server rejects submissions after `end_time`, so a queued submission replayed later will fail. Show the student that it is pending and may be rejected; show lecturers a late-sync queue. |
| U5 | **Verdict communication.** `FLAGGED` shows "flagged for manual review" to the student with no explanation or appeal path. Students need to know whether they are marked present. |
| U6 | **Role/navigation churn.** Recent commits restructure student nav to three tabs plus a separate check-in button. Class rep is a role with manual attendance rights in the web dashboard; confirm the mobile app has parity. |
| U7 | **Accessibility.** The repo has `ACCESSIBILITY.md` and a modal accessibility hook, but 59 hand-built components plus two design systems (`components/*`, `src/components/ui/*`, and `tools/refactor_design_system.py` scripts that rewrite styles by regex) suggest inconsistent focus, contrast and touch target handling. Needs an automated pass (axe on key flows). |
| U8 | **Copy/UX for permission prompts.** Camera, location and motion-sensor prompts need pre-permission explanation, especially "motion sensors for behavioral signals", which reads as surveillance. |

### Documentation and product positioning

| # | Finding |
|---|---|
| D1 | **README makes claims the code doesn't back.** "Build: passing" badge is static (there is no CI). "Version 2.0.0" while `package.json` says `0.0.0`. "Secure Authentication", "GPS verification", "predictive analytics", "elevation support" are marketing for features that are partial (see A7). The structure section lists `presently-2/` and omits `mobile/`. Quick start says Node 18 and Python 3.10 while Dockerfile uses 3.12 and Django 6 needs 3.12+. |
| D2 | **Too many overlapping docs, many stale.** 20+ summary/status files, 3 deployment targets documented (Render, Koyeb, Vercel/Cloudflare), 11 SEO documents for a product with a few pages, and `tasks.md` checklists that say "A feature must ONLY be checked if fully functional end-to-end" but "Attendance record creation" is ticked while the scoring hand-off in the submit path looks broken (A1), so the checklist can't be relied on as a status source. Consolidate to: `README`, `docs/architecture.md`, `docs/deploy.md`, `docs/security.md`, `docs/api.md` (generated from OpenAPI). Delete or archive the rest. |
| D3 | **Positioning is diffuse.** The product pitches itself as a "comprehensive" attendance platform for universities with analytics, exam clearance, billing, blog, AI assistant and a Notion-like feature list. The sharp value proposition (stop proxy attendance in Nigerian lecture halls, per the blog post slug) is buried. The README/landing should lead with one pain, one buyer (HOD/department, which is also how billing is modelled) and one proof point, and be honest about what verification does and doesn't guarantee. |
| D4 | **Privacy and legal text vs behaviour.** The app collects precise location, device fingerprints, IPs, motion-sensor signals and behavioural flags from students. Ensure the Privacy Policy states retention periods, purposes and the lawful basis under the Nigeria Data Protection Act (NDPA), and that a retention/purge job exists. I did not read the policy text. |
| D5 | **Naming drift.** `presently-app-new` slug, `expo-app` package name, `presently-2` in README, `presentlyapp-alpha.onrender.com` and `presently.koyeb.app` hardcoded in several defaults, `getpresently.com.ng` canonical. |

---

## Part B — What I did not cover (needs a second pass)

- Running anything: backend tests, frontend tests/build, `npm audit`, `pip-audit`, `bandit`, `eslint`/`tsc`. These will surface more.
- `institutions/models.py`, `analytics`, `reports`, `exam_clearance`, `blog`, `system`, `notifications` views beyond grep-level checks: IDOR and queryset scoping are unreviewed there.
- `staff_views.py` / `rbac.py` (staff invites, permission model), report export injection (CSV/Excel formula injection), file-upload validation (`upload_avatar_view`, `upload_signature_view`).
- Frontend component-level review (XSS in blog/MDX rendering, route guards beyond `ProtectedRoute`), service worker caching of authenticated responses, Firebase config exposure.
- Whether EAS server-side env vars match `eas.json`.
- Real UI behaviour (no screenshots taken).

---

## Part C — Remediation plan

Sequenced so each phase is independently shippable. Estimates assume one engineer.

### Phase 0 — Stop the bleeding (1–2 days)

1. **A1:** import `score_submission_task` in `attendance/views.py`. Add an integration test that POSTs to `/api/attendance/submit/` with `CELERY_TASK_ALWAYS_EAGER=True` and asserts the record is scored. This test would have caught it.
2. **A5/A6:** remove the `SECRET_KEY` default (raise `ImproperlyConfigured` when `DEBUG` is off), set `ALLOWED_HOSTS` to explicit hosts, change the DRF default permission to `IsAuthenticated`, and put `AllowAny` on public views explicitly. Gate Swagger/ReDoc behind admin in production.
3. **A2/A3/B1:** add `@ratelimit` (per IP and per email) to login, register, send/verify OTP and password reset. Add an attempt counter on OTP (invalidate after 5 failures). Return a generic response on reset and OTP-send so existence isn't revealed. Hash OTPs. Remove the OTP from `__str__`.
4. **A4:** require `decoded_token['email_verified']`, make the `GOOGLE_CLIENT_ID` check mandatory when configured, stop auto-converting existing password accounts (require explicit linking), and stop returning raw exception text.
5. **B9:** remove the Gemini key from the client; add a backend proxy endpoint with auth and rate limit; rotate the exposed key.
6. **A8:** introduce one `get_client_ip()` that trusts only the platform's proxy hop count; use it everywhere.
7. **B12:** turn off logging in the production EAS profile; drop `RECORD_AUDIO` and the always-on location string.

### Phase 1 — Make verification honest (1–2 weeks)

1. Decide the threat model. For example: "stops casual proxy attendance (a friend scanning for someone else, someone outside the building); does not stop a determined attacker with a rooted device."
2. Server-side signals that a client can't forge: IP and network geolocation versus claimed coordinates, one-device-per-student-per-session, session-bound rotating QR (short-lived signed token the lecturer's device refreshes every 15–30 s), GPS accuracy and sample-spread checks, impossible-velocity checks between sessions, Play Integrity / App Attest to attest that the genuine app is running.
3. Remove the duplicate scoring code in `views.py` and keep one `scoring.py` (B4). Collapse the two attendance models into one pipeline (B3), with a migration and a reconciliation report comparing old and new percentages before cutover.
4. Fix session-state handling: don't cache `is_active`/`end_time`; invalidate on `end`; return 400 not 500 (B2).
5. Move session-start fan-out to a Celery task with `bulk_create` (B5).
6. Show students a clear result and an appeal path for FLAGGED (U5).

### Phase 2 — Auth and data protection (1 week)

1. Mobile: `expo-secure-store` for tokens (B10). Web: access token in memory, refresh in HttpOnly cookie, plus strict CSP header via `vercel.json`/Cloudflare.
2. Blacklist all refresh tokens on password change/reset; shorten reset token lifetime to match the email (`PASSWORD_RESET_TIMEOUT=1800`).
3. Uniform tenant scoping: define whether ADMIN is platform-wide or institution-scoped, and enforce it in a shared mixin used by every viewset. Add tests that attempt cross-institution reads/writes for each endpoint (IDOR suite).
4. Billing: add `timeout=10` to every Paystack call, fail closed on empty secret, persist processed event IDs (B7).
5. Upload validation (type, size, image re-encode) and CSV/Excel formula-injection escaping in exports.
6. Privacy: retention job for location/IP/fingerprint data, policy text aligned to NDPA (D4).

### Phase 3 — Structure and tooling (2–3 weeks, can overlap)

1. **CI** (GitHub Actions): backend `manage.py test` + `ruff` + `pip-audit`; frontend `tsc --noEmit` + `eslint` + `vitest` + build; mobile `tsc` + `jest` + `expo lint`. Remove the fake "build passing" badge or wire it to this workflow. Replace the keep-alive cron by moving off the free tier.
2. Split `institutions/views.py` and `models.py` by domain (C1). Mechanical, covered by existing tests first.
3. One error envelope and a DRF exception handler (C5). Generate the OpenAPI schema and TypeScript client from it; use it in web and mobile.
4. Delete clutter (C2, C3, C4): backups, `_FIXED`, outputs, one-off scripts, Supabase remnants, extra lockfiles, stray root files, `brag-output/`, duplicate component trees. One hosting target per tier, documented once.
5. Trim dependencies (C8). Pin with a lock file (`uv`/`pip-tools`).
6. Replace the multi-provider email failover with one transactional provider plus, at most, one fallback, and keep budgets out of ad-hoc cache keys (C6). Make rate-limit and cache failures fail closed on auth endpoints (C7).
7. Logging/monitoring: structured logging, Sentry (or Expo Observe + backend equivalent), remove `print`/`console.log` (C10).

### Phase 4 — UX and product (ongoing)

1. Fix unverified-login flow semantics (non-200 or explicit state), OTP resend cooldowns, and clear offline/queued states (U1, U2, U4).
2. Pre-permission explainers for camera/location/motion (U8). Run axe and manual screen-reader checks on login, check-in and the lecturer session screen (U7).
3. Mobile test coverage for auth, check-in queue and location verification; add Detox/Maestro smoke test for check-in.
4. Reposition (D1–D3, D5): rewrite README and landing around one pain, one buyer and one proof point; list honest limits of verification; consolidate docs to five files; align names, versions and URLs.

### Suggested ordering of "definition of done"

- Phase 0 done = a new student can register, verify, log in and check in end-to-end against a staging instance; brute-force attempts on login and OTP get 429; no secret or key in client bundles or defaults.
- Phase 1 done = a spoofed-GPS or replayed-QR submission is rejected or flagged in an automated test.
- Phase 2/3 done = CI green and required on `main`; IDOR suite passes; no file over ~600 lines in `institutions/`.

---

## Appendix — Quick fix for the top bug

```python
# backend/attendance/views.py (imports)
from .tasks import score_submission_task
```

Also delete the local `_haversine_metres`, `_server_recompute_score`, `_determine_verdict` definitions in that file once the import of `.scoring` is the only source (B4).
