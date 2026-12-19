# Technical debt register

Update this file in the same PR that adds, fixes or discovers debt. Each item states the evidence and the smallest sensible next step. Last reviewed: 2026-12-19.

## Security backlog

| # | Item | Evidence | Next step |
|---|------|----------|-----------|
| S1 | Staff invite acceptance converts an **existing** user with that email into an ADMIN and resets their password (`institutions/staff_views.py`). Deactivated accounts are now refused, but a live student/lecturer account is still promoted. | `staff_accept_invite_view` uses `get_or_create` then overwrites `role`, password and verification flags. | Decide policy: reject when the email already belongs to a non-staff account, or require the existing password. Add a test for the chosen rule. |
| S2 | No DRF default throttling. Public `GET /api/check-in/<code>/` and other anonymous endpoints are only limited where `auth_rate_limited` is applied. | `REST_FRAMEWORK` in `settings.py` has no `DEFAULT_THROTTLE_*`. | Add generous anon/user throttle classes after measuring normal polling rates. |
| S3 | Rate limits and OTP lockouts fail open if Redis is unreachable. | `IGNORE_EXCEPTIONS: True` in the Redis cache options. | Alert on cache errors; consider failing closed for OTP verification. |
| S4 | `PATCH /api/system/config/` echoes arbitrary JSON back to any authenticated user (no persistence except the staff-only flag). | `system/views.py` `SystemConfigView.patch`. | Return only validated, known keys. |
| S5 | Git history was not scanned for leaked secrets. A Firebase **web** API key is committed in `frontend/public/firebase-messaging-sw.js` (public by design; restrict it by HTTP referrer in the Firebase console). | Manual pattern scan of the working tree only. | Run `gitleaks`/`trufflehog` over full history; rotate anything found. |
| S6 | Attendance signals are client-reported (see README). | `AUDIT_AND_REMEDIATION_PLAN.md`. | Rotating QR tokens and app attestation, tracked in that plan. |

## Correctness and product gaps

| # | Item | Evidence | Next step |
|---|------|----------|-----------|
| C1 | **Exam clearance and most `/api/reports/*` endpoints are stubs** that return placeholder JSON (`exam_clearance/views.py`, `reports/views.py` except the attendance exports). The README describes exam clearance as a feature. | Views return `{'clearances': []}` / `'Report detail'`. The frontend calls `/reports/`, `/reports/generate/*`. | Implement or remove from README and UI; do not ship fake success responses. |
| C2 | `institutions.test_emails.EmailTests.test_new_device_alert_email` fails on `main` and is not run by CI. | Reproduced on a clean `main` worktree: `mock_dispatch.call_args` is `None`. | Fix the test or the login-alert dispatch; then add the module to CI. |
| C3 | Frontend `PATCH /notifications/<id>/` (`toggleReadStatus`) is not implemented by the backend and silently falls back to a mock response. | `notifications/views.py` exposes only `GET`/`DELETE` on the detail route; `POST <id>/read/` exists. | Use `POST /notifications/<id>/read/` and drop the mock fallback. |
| C4 | Frontend has 34 TypeScript errors (`npx tsc --noEmit`), down from 41; the build does not type-check so they do not fail CI. | Mostly `Onboarding.tsx`, `AttendanceCheckIn.tsx`, `StudentDashboard.tsx`. | Fix by file, then add `tsc --noEmit` to `frontend-tests.yml`. |

## Maintainability

| # | Item | Evidence | Next step |
|---|------|----------|-----------|
| M1 | God modules: `backend/institutions/views.py` (~2.9k lines), `models.py` (~1.4k), `serializers.py` (~1k). | `wc -l`. | Split by domain (auth, courses, sessions, venues) behind unchanged URL names; move one slice per PR with the existing tests as the safety net. |
| M2 | `backend/staticfiles/` (1,000+ generated files) is committed. Render's `buildCommand` did not run `collectstatic`, so production may depend on these files. `render.yaml` now runs it; confirm the Render service uses the blueprint value, then `git rm` the directory and ignore it. | `git ls-files backend/staticfiles`. | Verify on staging, then remove. |
| M3 | Three frontend lockfiles (`package-lock.json`, `pnpm-lock.yaml`, `bun.lock`) because Vercel, Cloudflare (`wrangler.jsonc`) and CI each use a different one. | See `SECURITY.md` rule 5. | Standardise on one package manager across all three targets. |
| M4 | `brag-output/` holds ~35 MB of marketing media and build assets in git. | `du -sh brag-output`. | Move to release assets/object storage. |
| M5 | Production runs Python 3.12 (Dockerfile, CI, render.yaml); the baseline and upgrade verification here ran on 3.13. | Local interpreter. | CI covers 3.12; keep it as the gate. |
| M6 | Root-level audit documents (`ATTENDANCE_PIPELINE_AUDIT.md`, `AUDIT_AND_REMEDIATION_PLAN.md`, `GEOSPATIAL_MODEL_PROPOSAL.md`, `tasks.md`) overlap and drift from the code. | Manual read. | Fold still-true findings into this file, archive the rest under `docs/`. |
