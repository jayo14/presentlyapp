# Technical debt register

Update this file in the same PR that adds, fixes or discovers debt. Each item states the evidence and the smallest sensible next step. Last reviewed: 2026-12-19.

## Security backlog

| # | Item | Evidence | Next step |
|---|------|----------|-----------|
| S5 | A Novu secret key is permanently readable in git history (`PRODUCTION_SETUP.md`, `backend/.env.example`). Not rewritten: history is shared. | gitleaks full-history scan, see `SECURITY.md`. | **Revoke the key in Novu.** Optionally purge history with `git filter-repo` in coordination with all clones. |
| S4 | `PATCH /api/system/config/` echoes arbitrary JSON back to any authenticated user (no persistence except the staff-only flag). | `system/views.py` `SystemConfigView.patch`. | Return only validated, known keys. |
| S6 | Attendance signals are client-reported (see README). | `AUDIT_AND_REMEDIATION_PLAN.md`. | Rotating QR tokens and app attestation, tracked in that plan. |

## Correctness and product gaps

| # | Item | Evidence | Next step |
|---|------|----------|-----------|
| C1 | Stored/scheduled reports, session/student/department/exam-clearance reports and clearance certificates return `501` (exam clearance itself is implemented). The frontend `useReports` hooks still call them. | `reports/views.py`, `exam_clearance/views.py`. | Build them or remove the UI entry points. |
| C3 | Frontend `PATCH /notifications/<id>/` (`toggleReadStatus`) is not implemented by the backend and silently falls back to a mock response. | `notifications/views.py` exposes only `GET`/`DELETE` on the detail route; `POST <id>/read/` exists. | Use `POST /notifications/<id>/read/` and drop the mock fallback. |
| C4 | Frontend has 34 TypeScript errors (`npx tsc --noEmit`), down from 41; the build does not type-check so they do not fail CI. | Mostly `Onboarding.tsx`, `AttendanceCheckIn.tsx`, `StudentDashboard.tsx`. | Fix by file, then add `tsc --noEmit` to `frontend-tests.yml`. |

## Maintainability

| # | Item | Evidence | Next step |
|---|------|----------|-----------|
| M1 | God modules: `backend/institutions/views.py` (~2.9k lines), `models.py` (~1.4k), `serializers.py` (~1k). | `wc -l`. | Split by domain (auth, courses, sessions, venues) behind unchanged URL names; move one slice per PR with the existing tests as the safety net. |
| M3 | Three frontend lockfiles (`package-lock.json`, `pnpm-lock.yaml`, `bun.lock`) because Vercel, Cloudflare (`wrangler.jsonc`) and CI each use a different one. | See `SECURITY.md` rule 5. | Standardise on one package manager across all three targets. |
| M5 | Production runs Python 3.12 (Dockerfile, CI, render.yaml); the baseline and upgrade verification here ran on 3.13. | Local interpreter. | CI covers 3.12; keep it as the gate. |
| M6 | Root-level audit documents (`ATTENDANCE_PIPELINE_AUDIT.md`, `AUDIT_AND_REMEDIATION_PLAN.md`, `GEOSPATIAL_MODEL_PROPOSAL.md`, `tasks.md`) overlap and drift from the code. | Manual read. | Fold still-true findings into this file, archive the rest under `docs/`. |
