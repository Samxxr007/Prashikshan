# Prashikshan — Student-to-Industry Talent & Career Development Platform

[![Quality Gate](https://img.shields.io/github/actions/workflow/status/Samxxr007/Prashikshan/ci.yml?style=flat-square&label=Quality%20Gate)](.github/workflows/ci.yml)
[![React](https://img.shields.io/badge/React-19.2-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-7.2-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-5.2-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com)
[![Firebase](https://img.shields.io/badge/Firestore-Admin%20SDK%2013-FFCA28?style=flat-square&logo=firebase&logoColor=black)](https://firebase.google.com)
[![Design System](https://img.shields.io/badge/Design%20System-Civic%20Ledger-182230?style=flat-square)](docs/ADRs/ADR-005-design-system.md)

Prashikshan is a full-stack student-to-industry collaboration platform connecting students, verified companies, and academic administrators around internships, industry-sponsored projects, explainable deterministic skill matching, end-to-end application workflows, and server-graded skill assessments. Built on React 19, Vite, Express 5, and Firestore with strict server-side RBAC, JWT session revocation, magic-byte resume validation, and the **Civic Ledger** editorial design system.

## 📑 Table of Contents

- [System Architecture](#-system-architecture)
- [Key Capabilities](#-key-capabilities)
- [Quick Start](#-quick-start)
- [Automated Tests](#-automated-tests)
- [Project Structure](#-project-structure)
- [Application Page Guide](#-application-page-guide)
- [Scope & Limitations](#-scope--limitations)

## 🏛 System Architecture

```mermaid
flowchart TD
  subgraph Presentation["Presentation Tier (React 19 + Vite + Civic Ledger)"]
    PUB["Public Landing & Wordmark Preloader"]
    AUTH["Auth Views (Login, Register, Reset)"]
    STU["Student Portal (Explorer, Apps, Profile, Learning)"]
    IND["Industry Portal (Opportunities, Applicants, Talent)"]
    ADM["Admin Console (Verification, Moderation, Reports, Audit)"]
  end

  subgraph API["Application / API Tier (Express 5 Layered Backend)"]
    MW["Helmet, Strict CORS, Rate Limit, Zod Validation, RBAC"]
    CTRL["Controllers & Services (Auth, Opportunities, Applications, Admin)"]
    REC["Deterministic Skill Matcher"]
    AISVC["Provider-Independent AI Service Layer"]
    ASSESS["Server-Graded Assessment Engine"]
  end

  subgraph Persistence["Persistence & Storage Tier"]
    FS[("Cloud Firestore (Default-Deny Rules + Indexes)")]
    RES["Private Resume Storage Adapter (PDF/DOCX, 5MB Magic-Byte Check)"]
    AUDIT[("Immutable Audit Logs & Sessions")]
  end

  PUB --> AUTH
  AUTH --> MW
  STU --> MW
  IND --> MW
  ADM --> MW
  MW --> CTRL
  CTRL --> REC
  CTRL --> AISVC
  CTRL --> ASSESS
  CTRL --> FS
  CTRL --> RES
  CTRL --> AUDIT
```

## ⚡ Key Capabilities

### 1. Security, Authentication & Session Governance
- Server-verified JWT access tokens paired with Firestore-backed `sessions/{sessionId}` revocation, refresh token rotation, replay detection, and `tokenVersion` invalidation on `logout-all`, password reset, or account suspension.
- Public registration strictly restricted to `student` and `industry` roles; administrator accounts can only be provisioned via CLI (`admin:provision`) or an audited administrator endpoint.
- Removed legacy hardcoded admin login bypass, public `/api/seed`, and client-trusted `/api/ai/save-mastery` endpoints.
- Magic-byte PDF/DOCX resume upload validation (5MB cap) with private storage and authorized streaming download headers.

### 2. Student Portal
- Personalized dashboard backed by real Firestore counts, active applications, and upcoming deadlines.
- Opportunity explorer with search, type/work-mode/skill/open-only filters, sorting, pagination, bookmarking, desktop split-pane detail view, and dedicated mobile detail route.
- Transactional application lifecycle (`Submitted` → `Under review` → `Shortlisted` → `Accepted` / `Rejected` / `Withdrawn`) with duplicate and post-deadline prevention.
- Talent profile distinguishing **Self-reported skills** from **Platform-assessed skills**, with privacy controls for industry visibility.

### 3. Industry Recruitment Workspace
- Complete opportunity lifecycle (`draft`, edit, preview, `published`, `closed`, `archived`) strictly scoped by owning company ID.
- Searchable applicant review workspace with deterministic skill match explanations, authorized resume access, recruitment notes, and status updates synced to student applications.
- Privacy-respecting talent discovery separated from administrative management.

### 4. Administrator Operations Console
- Live platform totals (zero invented growth percentages or placeholder metrics).
- Account directory supporting search, role/status filters, suspension, archival, and immediate session revocation.
- Company verification queue and opportunity moderation workflows with notifications and immutable audit records.
- Real-data reports with honest empty states when insufficient data exists and CSV exports sanitized against formula injection (`=`, `+`, `-`, `@`).

### 5. Learning Workspace, AI Service Layer & Server-Graded Assessments
- Provider-independent AI roadmap service with Zod schema validation, request timeouts, TTL caching, and honest `503` service-unavailable states when no AI provider key is configured (no silent mock fallbacks).
- Server-graded assessments with server-only answer keys, attempt ownership enforcement, single-submission guards, versioned pass thresholds, and honest **"Platform-assessed skill"** labeling (zero client-side `new Function()` execution).
- Deterministic recommendation engine matching open, approved, non-expired opportunities with working **View Details** navigation.

### 6. Civic Ledger Design System & First-Visit Preloader
- Three original design concepts rendered across desktop and mobile (`docs/design-concepts/`); **Civic Ledger** selected in [ADR-005](docs/ADRs/ADR-005-design-system.md).
- Custom **Prashikshan** wordmark preloader shown once per browser session, skipped under `prefers-reduced-motion: reduce`, with zero artificial progress percentages.
- Responsive role-specific shells built for `360px`–`1440px` using semantic HTML, native `<dialog>` drawers/modals, and Heroicons.

## 🚀 Quick Start

### Prerequisites
- Node.js `20+`
- Java `21+` (for the local Firebase Firestore Emulator)

### 1. Environment Files
Copy the example environment files (never commit real secrets):
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 2. Install Dependencies
```bash
npm install --prefix backend
npm install --prefix frontend
```

### 3. Run Locally with Firestore Emulator
```bash
# Terminal 1: Start Firestore Emulator
npx firebase-tools@15.18.0 emulators:start --only firestore

# Terminal 2: Start Backend API (port 5000)
npm run dev --prefix backend

# Terminal 3: Start Frontend Dev Server (port 5173)
npm run dev --prefix frontend
```

### 4. Provision an Administrator or Seed Development Data
```bash
# Dry-run v1 -> v2 migration report
npm run migrate:v2 --prefix backend -- --dry-run

# Seed isolated dev emulator data (explicit CLI only)
npm run seed:dev --prefix backend

# Provision an admin account
npm run admin:provision --prefix backend
```

## 🧪 Automated Tests

```bash
# Backend lint & full Vitest + Supertest suite (in Firestore Emulator)
npm run lint --prefix backend
npx firebase-tools@15.18.0 emulators:exec --only firestore "npm test --prefix backend"

# Frontend lint, Vitest + React Testing Library suite, build & pinned legacy scan
npm run lint --prefix frontend
npm test --prefix frontend
npm run build --prefix frontend
npm run scan:legacy --prefix frontend
```

### Verified Test Coverage
- **Backend (`backend/tests/`):** 32 passing tests across security regressions (`authSecurity.test.js`), migration idempotency (`migrationIdempotency.test.js`), resume magic-byte validation (`resumeValidation.test.js`), student portal transactions (`studentPortal.test.js`), admin verification/moderation/CSV sanitization (`adminPortal.test.js`), and server-graded assessment integrity (`learningAndAssessments.test.js`).
- **Frontend (`frontend/src/__tests__/`):** 33 passing tests across UI primitives, auth guards, student portal, industry portal, admin console, learning workspace/recommendations, and landing page/preloader.

## 📁 Project Structure

```text
Prashikshan/
├── .github/workflows/ci.yml        # Quality gate CI (lint, emulator tests, build)
├── backend/
│   ├── src/
│   │   ├── config/                 # Env validation, Firebase Admin, CORS, rate limits
│   │   ├── controllers/            # HTTP handlers (auth, student, industry, admin, ai)
│   │   ├── middleware/             # Auth, RBAC, Zod validation, resume upload, errors
│   │   ├── repositories/           # Firestore data access layer
│   │   ├── routes/                 # Express routers
│   │   ├── scripts/                # Explicit CLI scripts (seedDev, provisionAdmin, migrateV1ToV2)
│   │   ├── services/               # Business logic, AI provider layer, assessments, storage
│   │   ├── utils/                  # AppError, skillMatcher, slugify, uuid
│   │   └── validation/             # Zod request schemas
│   └── tests/                      # Unit, integration & security regression suites
├── docs/
│   ├── ADRs/                       # Architectural Decision Records
│   ├── design-concepts/            # 24 desktop/mobile PNG renders across 3 concepts
│   ├── IMPLEMENTATION_PROGRESS.md
│   ├── IMPLEMENTATION_TRACKER.md
│   └── MIGRATION_REPORT.md
├── frontend/
│   ├── e2e/                        # Playwright visual & student E2E scripts
│   └── src/
│       ├── app/                    # ProtectedRoute & RoleRoute guards
│       ├── components/             # Brand logo, WordmarkPreloader & Civic Ledger UI kit
│       ├── features/               # auth, public, student, industry, admin, learning
│       ├── layouts/                # Role-differentiated responsive shells
│       ├── lib/                    # apiClient (single-flight refresh), authContext, tokens
│       └── __tests__/              # Vitest + Testing Library suites
├── firebase.json                   # Firestore emulator config
├── firestore.indexes.json          # Composite Firestore indexes
└── firestore.rules                 # Default-deny client rules
```

## 🗺 Application Page Guide

| Route | Role | Purpose |
| --- | --- | --- |
| `/` | Public | Editorial landing page with separate Student and Company CTAs |
| `/login`, `/register` | Public | Server-verified authentication (student & industry roles only) |
| `/forgot-password`, `/reset-password` | Public | Single-use password reset flow |
| `/dashboard` | Student | Live career workspace with application counts and deadlines |
| `/student/opportunities`, `/student/opportunities/:id` | Student | Searchable opportunity explorer and split-pane/mobile detail view |
| `/student/applications`, `/student/saved` | Student | Application tracking, withdrawal, and bookmarked opportunities |
| `/student/profile` | Student | Self-reported vs platform-assessed skills, privacy toggles, resume upload |
| `/student/recommend` | Student | Deterministic skill-overlap recommendations |
| `/learning` | Student | Learning Workspace (AI roadmaps & server-graded skill assessments) |
| `/industry/dashboard` | Industry | Verification banner and live recruitment pipeline counts |
| `/industry/opportunities`, `/industry/post` | Industry | Draft, preview, publish, close, and archive owned opportunities |
| `/industry/applicants` | Industry | Searchable applicant review, skill matching, notes, and decisions |
| `/industry/talent`, `/industry/profile` | Industry | Privacy-respecting talent discovery and company verification profile |
| `/admin`, `/admin/students` | Admin | Live platform totals and account suspension/archival |
| `/admin/companies`, `/admin/projects` | Admin | Company verification queue and opportunity moderation |
| `/admin/reports`, `/admin/settings` | Admin | Live reports, sanitized CSV export, admin provisioning & audit trail |
| `/design-concepts` | Public | Visual showcase of the 3 evaluated design concepts |

## ⚠ Scope & Limitations

- **Assessment Scope:** Platform-assessed skills are server-graded multiple-choice fundamentals checks and are explicitly **not** accredited professional certifications. Arbitrary student code execution in the browser or Express process is intentionally excluded until a dedicated sandboxed execution runtime is deployed.
- **AI Provider Availability:** Roadmap generation requires a configured server-side AI provider key (`GROQ_API_KEY`). When unconfigured or unavailable, the API returns an honest `503` state rather than fabricated mock responses.
- **Historical Git Hygiene:** Prior commits in git history before `refactor/prashikshan-v2` referenced legacy credentials; rotate any previously deployed keys outside this repository and deploy only with fresh environment variables.
- **Local Verification:** Automated tests target the isolated Firebase Firestore Emulator (`127.0.0.1:8080`) so no production data is touched during development or CI.
