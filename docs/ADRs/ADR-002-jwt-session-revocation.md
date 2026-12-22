# ADR-002: JWT Access Tokens with Server-Side Session (`sid`) and `tokenVersion` Revocation

**Status:** Accepted  
**Date:** 2026-12-21  
**Context:** Phase 1 — Security, Authentication & Database Integrity

## Context

Prashikshan v1 issued stateless 7-day JWTs without any server-side session record, token version, or account status verification. Consequently:
- Logging out only cleared browser `localStorage`; stolen or previously issued tokens remained valid for 7 days.
- Suspending a user or resetting a password could not invalidate active sessions.
- Cross-origin deployment combinations (e.g., Firebase Hosting `*.web.app` calling an external Render/Cloud Run API origin) risk third-party cookie blocking and CSRF complexity if refresh tokens rely solely on cross-site `HttpOnly` cookies.

## Decision

Implement a hybrid JWT + server-side session revocation model:

1. **Token Transport & Single-Flight Client Refresh:**
   - Authenticated API calls send `Authorization: Bearer <accessToken>` (stored with `refreshToken` in `sessionStorage`).
   - `POST /api/auth/refresh` and `POST /api/auth/logout` accept JSON `{ refreshToken }`, avoiding cross-site cookie rejections while remaining immune to ambient-credential CSRF.
   - `frontend/src/lib/apiClient.js` coordinates concurrent `401` responses behind a single-flight `refreshPromise` lock so rotated refresh tokens are never replayed concurrently.
2. **Dual Revocation Claims (`sid` + `tokenVersion`):**
   - Access JWTs (default TTL `1h`, configurable via `JWT_ACCESS_TTL`) embed `{ sub: userId, role, tokenVersion, sid: sessionId, jti }` signed with `JWT_SECRET` (minimum 32 characters enforced in production).
   - Refresh sessions are persisted in Firestore `sessions/{sessionId}` with `{ userId, refreshTokenHash (SHA-256), expiresAt, revokedAt, createdAt }`.
   - `authMiddleware` validates the JWT signature and verifies that `users/{sub}` has `status === "active"` and `tokenVersion === decoded.tokenVersion`, **and** that `sessions/{sid}` exists with `revokedAt === null` and `expiresAt > now`.
3. **Immediate Revocation Operations:**
   - `POST /api/auth/logout` sets `revokedAt` on `sessions/{sid}`, immediately invalidating both the refresh token and any still-unexpired access JWT carrying that `sid`.
   - `POST /api/auth/logout-all`, password resets (`${resetId}.${rawSecret}` single-use SHA-256 hashed tokens in `passwordResets/{resetId}`), and admin user suspension (`PATCH /api/admin/users/:id/status`) increment `user.tokenVersion` and revoke active sessions.

## Consequences

- **Positive:** Immediate revocation on single-device logout (`sid`), global logout/password reset/suspension (`tokenVersion`), and replay detection on rotated refresh tokens.
- **Positive:** Eliminates cross-domain cookie fragility between Firebase Hosting and backend API origins.
- **Trade-off:** `authMiddleware` performs lightweight user/session lookups (mitigated via short-TTL in-memory cache explicitly invalidated on logout, password reset, and status mutations).
