# ADR-001: Layered Backend Architecture and Repository Pattern

**Status:** Accepted  
**Date:** 2026-12-21  
**Context:** Phase 1 — Security, Authentication & Database Integrity

## Context

In Prashikshan v1, Express controllers directly accessed Firestore collections, read `process.env` ad hoc, executed `fs.appendFileSync` on request paths, and mixed HTTP request parsing, authorization checks, and database writes without validation schemas or error boundaries. This caused silent field-name mismatches (e.g., `IndustryProfile.jsx` vs `industryProfileController.js`), missing RBAC/ownership checks, path-injection risks via raw email/skill document IDs, and inability to unit-test business logic independently from HTTP or Firestore.

## Decision

Adopt a strict layered architecture under `backend/src/`:

1. **`config/`**: Centralized Zod-validated environment configuration (`env.js`), Firebase Admin + Emulator wiring (`firebase.js`), strict CORS allowlist (`cors.js`), and tiered rate limiters (`rateLimit.js`). Both `backend/src/server.js` and `backend/index.js` must load `import "dotenv/config";` as their first ES module import to satisfy ESM import hoisting invariants while keeping `export const api` intact for Cloud Functions v2.
2. **`utils/`**: Shared cross-cutting primitives (`AppError`, `asyncHandler`, sanitized `logger`, `slugify`, deterministic `uuidv5`).
3. **`validation/`**: Domain-scoped Zod schemas validating params, query strings, and request bodies before controllers execute.
4. **`middleware/`**: Cross-cutting HTTP guards (`authMiddleware`, `requireRole`, `validateRequest`, `errorHandler`, `uploadResume`).
5. **`repositories/`**: Pure Firestore data access and atomic `db.runTransaction` boundaries using stable UUIDv4 or deterministic composite keys (`{opportunityId}__{studentId}`, `{userId}__{skillSlug}`).
6. **`services/`**: Pure business logic, RBAC ownership verification, state-machine transition rules, provider-independent AI adapters, server-side assessment grading, deterministic skill matching, and storage adapters (`ResumeStorageAdapter`).
7. **`controllers/` & `routes/`**: Thin HTTP adapters that delegate to services and return consistent JSON payloads without leaking raw internal error messages.

## Consequences

- **Positive:** Business invariants (transactional application creation, assessment grading, RBAC ownership) can be tested directly and via Supertest against the Firestore Emulator.
- **Positive:** Swapping storage drivers (`local` vs `firebase`) or AI providers (`groq` vs `null`) requires no controller or route changes.
- **Positive:** Eliminates synchronous file logging (`fs.appendFileSync`) and unvalidated `.doc(userInput)` path traversal.
- **Trade-off:** More files and boilerplate than inline controllers, mitigated by clear naming conventions and single-responsibility modules.
