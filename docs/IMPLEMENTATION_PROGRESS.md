# Prashikshan v2 — Implementation Progress

**Branch:** `refactor/prashikshan-v2` (from `main`)  
**Last Updated:** 2026-12-21

---

## Phase Status Overview

| Phase | Title | Status | Gate Outcome | Commit Ref |
| --- | --- | --- | --- | --- |
| Phase 0 | Repository Audit & Baseline Assessment | **COMPLETE** | Audit, `SPEC.md`, and `IMPLEMENTATION_PLAN.md` verified; baseline lint/build/emulator readiness documented | `1066cf2` (baseline) |
| Phase 1 | Security, Authentication & Database Integrity | **COMPLETE (Gate Passed)** | Milestones 1A–1D complete; `27/27` backend Vitest+Supertest tests in Firestore Emulator, `8/8` frontend tests, `0` lint errors, `vite build` pass, `docs/MIGRATION_REPORT.md` verified | `c360b8c` |
| Phase 2 | Visual Prototypes & Design System | **COMPLETE (Gate Passed)** | Milestones 2A–2B complete; 3 design concepts (`24` screenshots at `1440px`/`390px`, `39/39` Playwright overflow/error checks pass), `ADR-005` Civic Ledger selected, shared `components/ui/` + role shells + auth alignment, `16/16` frontend tests, `0` lint errors, `0` `modern-web-guidance@1.0.5` findings | `22a966e` |
| Phase 3 | Student Portal | **COMPLETE (Gate Passed)** | `30/30` backend Vitest tests (Firestore Emulator), `21/21` frontend Vitest tests, Playwright Student E2E (`frontend/e2e/student-portal.spec.js`), `0` ESLint errors, `0` legacy-scan findings, 5-viewport responsive check (`360px`–`1440px`) + `docs/screenshots/phase3/` | `a3a6d52` |
| Phase 4 | Industry Portal | **COMPLETE (Gate Passed)** | Opportunity lifecycle, applicant review, talent discovery, company profile; `30/30` backend emulator tests, `26/26` frontend tests, `0` ESLint errors, clean `vite build` | `3a3e400` |
| Phase 5 | Admin Portal | **COMPLETE (Gate Passed)** | Live overview & account suspension/archival, company verification queue, opportunity moderation, honest reports + formula-safe CSV export, admin provisioning & audit trail; `adminPortal.test.js` + `29/29` frontend tests | `7d0df1b` |
| Phase 6 | Learning Workspace, AI Service Layer, Assessments & Recommendations | **COMPLETE (Gate Passed)** | Provider-independent AI service with strict Zod validation & honest `503`, server-graded assessments (no answer-key leak, no `new Function()`), explainable deterministic recommendations; `learningAndAssessments.test.js` + `31/31` frontend tests | Phase 6–8 commit |
| Phase 7 | Landing Page, Preloader & UX Polish | **COMPLETE (Gate Passed)** | Editorial `LandingPage` (zero fake counts/testimonials), first-visit `WordmarkPreloader` (skips under `prefers-reduced-motion`, zero fake percentages), `33/33` frontend tests, `0` legacy-scan findings | Phase 6–8 commit |
| Phase 8 | QA, CI/CD, Documentation & Release Readiness | **COMPLETE (Gate Passed)** | `.github/workflows/ci.yml` quality gate, updated `README.md` with Mermaid architecture, full test verification (`32/32` backend, `33/33` frontend), `0` ESLint errors, `0` legacy-scan findings | Phase 6–8 commit |

---

## Phase 0 Summary (Complete)

- **Baseline Health Captured:**
  - Frontend ESLint: `13` pre-existing `no-unused-vars` errors across 8 legacy files.
  - Frontend Build (`vite build`): passed with single `799.65 kB` JS bundle warning (no code splitting).
  - Backend Syntax (`node --check`): passed across existing `backend/src/` and `backend/index.js`.
  - Automated Tests / CI: `0` tests and `0` CI workflows existed.
  - Firebase Emulator Readiness: `firebase-tools` `15.18.0` and Java `27` available locally.
- **Critical Findings Identified & Triaged:**
  - Hardcoded Gemini API key in `backend/list_models.js` and historical service account in git history (`6200891`).
  - Tracked `frontend/.env` and `frontend/.env.production`.
  - Hardcoded admin login bypass (`admin@prashikshan.com` / `admin123`), unrestricted `role: "admin"` public registration, unauthenticated `/api/seed`, missing RBAC/ownership checks, client-side `new Function()` quiz execution, and blind trust of `/api/ai/save-mastery`.
  - Hardcoded metrics (`totalApplicants: 124`, `↑ 12%`, fake reports), dead admin/student buttons, broken `IndustryProfile` field mapping, and non-responsive `ml-64` layouts.

---

## Phase 1 Summary (Complete — Gate Passed)

### Milestone 1A — Containment Cleanup, Firebase Emulator Config, Dependencies & Governance
- Deleted `backend/list_models.js`, `backend/models_clean.txt`, `backend/test_groq.js`, and unused `frontend/tailwind.config.js`.
- Untracked `frontend/.env` and removed `frontend/.env.production`; created `frontend/.env.example` and expanded `backend/.env.example` (no secrets).
- Hardened `.gitignore` for `.env*`, `backend/.storage/`, logs, Playwright reports, and test coverage artifacts.
- Created default-deny `firestore.rules`, composite `firestore.indexes.json`, and updated `firebase.json` with Firestore + Emulator configuration (`127.0.0.1:8080`).
- Rationalized `backend/package.json` and `frontend/package.json` dependencies; added `backend/eslint.config.js`, Vitest, Supertest, Testing Library, Helmet, Zod, Multer, and `express-rate-limit`. Pinned `"vite": "^7.2.4"` in `backend/package.json` `devDependencies` (consistent with `frontend/package.json`) so `vitest@^5.1.2` avoids resolving Vite 8 / `rolldown` missing Windows native binding (`@rolldown/binding-win32-x64-msvc`).
- Established governance documentation (`docs/IMPLEMENTATION_PROGRESS.md`, `docs/IMPLEMENTATION_TRACKER.md`, `docs/ADRs/ADR-001-layered-backend-architecture.md`, `docs/ADRs/ADR-002-jwt-session-revocation.md`).

### Milestone 1B — Backend Layered Refactor, Security & Migration CLI
- Refactored `backend/src/` into `config/`, `utils/`, `validation/`, `middleware/`, `repositories/`, `services/`, `controllers/`, `routes/`, and `scripts/`, keeping `import "dotenv/config"` as the first import in `backend/src/server.js` and `backend/index.js` (preserving Cloud Function `api` export).
- Implemented JWT access tokens + server-side `sessions/{sessionId}` (`sid`) revocation, SHA-256 refresh token rotation, `tokenVersion` global invalidation (`logout-all`, password reset, user suspension), and `${resetId}.${rawSecret}` single-use password reset flow (with `NODE_ENV === "test"` outbox helper).
- Enforced RBAC (`requireRole`) and ownership checks across routes, removed `/api/seed` and `/api/ai/save-mastery`, restricted `POST /api/auth/register` to `student` | `industry`, and wired `helmet`, strict `cors`, rate limiters, and `256kb` JSON payload limit.
- Added magic-byte PDF/DOCX + 5MB resume upload validation (`uploadResume.js`), private `ResumeStorageAdapter` (`local` / `firebase`), and authorized resume streaming (`GET /api/students/:id/resume`) with sanitized `Content-Disposition`.
- Implemented CLI scripts (`seedDev.js`, `provisionAdmin.js`, `migrateV1ToV2.js` with `--dry-run` and `--apply` deterministic UUIDv5 migration).

### Milestone 1C — Frontend Auth Hardening & Cleanup
- Removed hardcoded `admin@prashikshan.com`/`admin123` login bypass, `faker`/`@faker-js/faker` mock files (`fakeData.js`, `adminData.js`), and legacy auth pages.
- Implemented `frontend/src/lib/apiClient.js` with single-flight `refreshPromise` lock on concurrent `401` responses, `frontend/src/lib/authContext.jsx`, `frontend/src/app/ProtectedRoute.jsx`, `frontend/src/app/RoleRoute.jsx`, and `frontend/src/features/auth/*` (`Login`, `Register`, `ForgotPassword`, `ResetPassword`).
- Resolved all 13 pre-existing frontend ESLint errors (`0` lint errors across backend and frontend).

### Milestone 1D — Phase 1 Gate Verification
- **Backend Automated Tests (`firebase emulators:exec --only firestore`):** `27/27` Vitest + Supertest tests passing (`tests/security/authSecurity.test.js`, `tests/integration/migrationIdempotency.test.js`, `tests/unit/resumeValidation.test.js`).
- **Frontend Automated Tests:** `8/8` Vitest + Testing Library tests passing (`src/__tests__/auth.test.jsx`).
- **Lint & Build:** `npm run lint --prefix backend` (`0` errors), `npm run lint --prefix frontend` (`0` errors), `npm run build --prefix frontend` (passing).
- **Migration Verification:** `docs/MIGRATION_REPORT.md` generated from Firestore Emulator `--dry-run` (0 writes) and repeat `--apply` runs proving strict UUIDv5 idempotency, case-collision merging, legacy admin audit flagging, and zero drift.

---

## Phase 2 Summary (Complete — Gate Passed)

### Milestone 2A — 3 Visually Distinct Design Concepts, Visual Inspection & ADR-005
- Added `@playwright/test` and pinned `"scan:legacy": "npx --yes modern-web-guidance@1.0.5 legacy-scan src --json"` in `frontend/package.json`.
- Loaded `Plus Jakarta Sans` & `Inter` in `frontend/index.html` and established WCAG AA focus, `tabular-nums`, native `<dialog>` scroll-containment, `@container (width < 600px)` stacked responsive tables, and `@media (prefers-reduced-motion: no-preference|reduce)` motion rules in `frontend/src/index.css`.
- Built 3 visually distinct design concepts mounted at `/design-concepts` (`frontend/src/features/design-concepts/`): **Civic Ledger**, **Studio Monolith**, and **Warm Atelier**, covering **Landing**, **Student Workspace**, **Industry Workspace**, and **Admin Console**.
- Captured **24 desktop (`1440x900`) and mobile (`390x844`) PNGs** in `docs/design-concepts/` via `frontend/e2e/capture-concepts.mjs` and visually inspected renders (`39/39` Playwright checks passed across `1440px`, `390px`, `360px` with `0` console/page errors and `0` horizontal overflow).
- Authored `docs/ADRs/ADR-005-design-system.md` selecting **Concept 1 — Civic Ledger** as the canonical v2 design system.

### Milestone 2B — Global Civic Ledger Design System, UI Primitives & Role Shells
- Formalized Civic Ledger tokens in `frontend/src/lib/tokens.js` and shared brand SVG wordmark/emblem in `frontend/src/components/brand/PrashikshanLogo.jsx`.
- Built shared UI primitive library (`frontend/src/components/ui/`): `Button`, `Input`, `Select`, `Textarea`, `Badge`, `StatusPill`, `Card`, `Dialog`, `ConfirmDialog`, `Table`, `Tabs`, `Pagination`, `EmptyState`, `Skeleton`/`SkeletonCard`, and `ToastProvider`/`useToast` (barrel-exported via `index.js`).
- Built role-differentiated Civic Ledger shells (`frontend/src/layouts/`): `PublicLayout`, `StudentShell` (left rail + native `<dialog>` mobile drawer), `IndustryShell` (horizontal recruitment masthead, wide candidate canvas + drawer), `AdminShell` (governance header + secondary subnav + drawer), and `NavDrawer`; updated `StudentLayout`, `IndustryLayout`, and `AdminLayout` to wrap the new shells (eliminating legacy emoji nav, dark glassmorphism, and `ml-64` overflow).
- Aligned `frontend/src/features/auth/{Login,Register,ForgotPassword,ResetPassword}.jsx` to Civic Ledger tokens and wrapped `frontend/src/App.jsx` in `<ToastProvider>`.
- **Phase 2 Gate Verification:**
  - `npm run lint --prefix frontend`: `0` errors.
  - `npm test --prefix frontend`: `16/16` tests passing (`uiPrimitives.test.jsx` `8/8`, `auth.test.jsx` `8/8`).
  - `npm run build --prefix frontend`: passing.
  - `npm run scan:legacy --prefix frontend` (`modern-web-guidance@1.0.5`): `0` findings across `63` scanned files.
  - `node frontend/e2e/capture-concepts.mjs`: `39/39` checks passing (`0` errors, `0` horizontal overflow).

---

## Phase 3 Summary (Complete — Gate Passed)

### Backend — Student Portal Domain, Transactions & Notifications
- Added canonical skill normalization and matching utility (`backend/src/utils/skillMatcher.js`) and Zod validation (`backend/src/validation/opportunitySchemas.js`, `applicationSchemas.js`).
- Implemented layered repositories, services, controllers, and routes for opportunities (`opportunityRepo.js`, `opportunityService.js`, `opportunityController.js`, `opportunityRoutes.js`), applications (`applicationRepo.js`, `applicationService.js`, `applicationController.js`, `applicationRoutes.js`), saved opportunities (`savedOpportunityRepo.js`, `savedOpportunityService.js`, `savedOpportunityController.js`, `savedOpportunityRoutes.js`), student dashboard (`studentDashboardService.js`), and notifications (`notificationRepo.js`, `notificationService.js`, `notificationController.js`, `notificationRoutes.js`) plus `learningRoadmapRepo.js` and updated `studentProfileService.js` / `app.js`.
- Enforced transactional `POST /api/opportunities/:id/apply` (published + approved + non-expired + duplicate prevention + atomic `applicantCount` increment) and `PATCH /api/applications/:id/withdraw` state-machine validation (`Submitted`/`Under review`/`Shortlisted` -> `Withdrawn`).

### Frontend — Student Workspace & Responsive Views
- Built `frontend/src/features/student/*`:
  - `StudentDashboard.jsx`: real dashboard counts, profile completion guidance, recent applications, and quick navigation.
  - `OpportunityExplorer.jsx`, `OpportunityDetailPanel.jsx`, and `OpportunityDetailPage.jsx`: search, `type`/`workMode`/`skill`/`openOnly` filters, sort, pagination, bookmark toggle, desktop split-pane detail view, and dedicated mobile detail route.
  - `MyApplications.jsx` & `SavedOpportunities.jsx`: full lifecycle status pills and native `<dialog>` (`ConfirmDialog`) withdraw confirmation.
  - `StudentProfile.jsx` & `studentUtils.js`: clear separation between **Self-reported skills** and **Platform-assessed skills** (`unverified_legacy` vs `platform_assessed`), privacy toggles (`profileVisibility`, `showEmailToIndustry`, `showResumeToApplicantsOnly`), and magic-byte validated PDF/DOCX resume upload/download/remove.
- Removed legacy student pages and unused `frontend/src/components/Layout.jsx` dependencies from `App.jsx` routing.

### Phase 3 Gate Verification
- **Backend Automated Tests (`firebase emulators:exec --only firestore`):** `30/30` Vitest + Supertest tests passing (`tests/integration/studentPortal.test.js`, `tests/security/authSecurity.test.js`, `tests/integration/migrationIdempotency.test.js`, `tests/unit/resumeValidation.test.js`).
- **Frontend Automated Tests:** `21/21` Vitest + Testing Library tests passing (`src/__tests__/studentPortal.test.jsx`, `uiPrimitives.test.jsx`, `auth.test.jsx`).
- **Playwright Student E2E & Responsive Inspection:** `frontend/e2e/student-portal.spec.js` (via `frontend/e2e/run-student-e2e.mjs`) passed end-to-end across `360px`, `390px`, `768px`, `1024px`, and `1440px` (`0` overflow, `0` console/page errors); screenshots saved in `docs/screenshots/phase3/` (`student-dashboard-desktop.png`, `student-explorer-desktop.png`, `student-explorer-mobile-360.png`, `student-profile-desktop.png`).
- **Lint, Legacy Scan & Build:** `0` ESLint errors (backend & frontend), `0` `modern-web-guidance@1.0.5` legacy-scan findings, and clean `vite build`.
