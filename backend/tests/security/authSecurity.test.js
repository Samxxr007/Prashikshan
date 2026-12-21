import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import express from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const tempStorageDir = path.join(
  os.tmpdir(),
  `prashikshan-test-resumes-${Date.now()}-${Math.random().toString(16).slice(2)}`
);

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "prashikshan-test-jwt-secret-32-chars-min!";
process.env.AUTH_RATE_LIMIT_MAX = "200";
process.env.API_RATE_LIMIT_MAX = "1000";
process.env.CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173";
process.env.RESUME_STORAGE_DRIVER = "local";
process.env.RESUME_STORAGE_DIR = tempStorageDir;

const { default: app } = await import("../../src/app.js");
const { db, applications, auditLogs } = await import("../../src/config/firebase.js");
const { clearAuthCache } = await import("../../src/middleware/authMiddleware.js");
const { clearMailOutbox, getLatestResetToken } = await import("../../src/services/mailOutbox.js");
const { provisionAdmin } = await import("../../src/services/adminService.js");
const { createAuthLimiter } = await import("../../src/config/rateLimit.js");
const { errorHandler } = await import("../../src/middleware/errorHandler.js");
const { resetResumeStorageAdapter } = await import(
  "../../src/services/storage/resumeStorageAdapter.js"
);

const COLLECTIONS = [
  "users",
  "sessions",
  "passwordResets",
  "studentProfiles",
  "industryProfiles",
  "opportunities",
  "applications",
  "savedOpportunities",
  "learningRoadmaps",
  "assessments",
  "assessmentAttempts",
  "notifications",
  "auditLogs",
];

async function clearEmulatorDatabase() {
  for (const name of COLLECTIONS) {
    const snap = await db.collection(name).get();
    if (snap.empty) continue;
    const batch = db.batch();
    for (const doc of snap.docs) {
      batch.delete(doc.ref);
    }
    await batch.commit();
  }
}

const VALID_PDF_BUFFER = Buffer.from(
  "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n",
  "utf8"
);
const SPOOFED_EXE_BUFFER = Buffer.concat([
  Buffer.from([0x4d, 0x5a, 0x90, 0x00]),
  Buffer.from("MZ-MALICIOUS-PAYLOAD", "utf8"),
]);

describe("Phase 1 Security Regression Suite (Firestore Emulator)", () => {
  beforeAll(() => {
    if (!process.env.FIRESTORE_EMULATOR_HOST) {
      throw new Error(
        "FIRESTORE_EMULATOR_HOST must be set. Run tests inside firebase emulators:exec --only firestore."
      );
    }
    resetResumeStorageAdapter();
  });

  beforeEach(async () => {
    await clearEmulatorDatabase();
    clearAuthCache();
    clearMailOutbox();
  });

  afterAll(async () => {
    await clearEmulatorDatabase();
    clearAuthCache();
    clearMailOutbox();
    await fs.rm(tempStorageDir, { recursive: true, force: true });
  });

  async function registerUser(overrides = {}) {
    const payload = {
      name: "Test User",
      email: `user-${Math.random().toString(16).slice(2)}@example.org`,
      password: "StrongPassword1",
      role: "student",
      ...overrides,
    };
    const res = await request(app).post("/api/auth/register").send(payload);
    return { res, payload };
  }

  async function createAdminAndLogin() {
    const email = "root-admin@prashikshan.org";
    const password = "AdminPassword1!";
    await provisionAdmin({
      name: "Platform Admin",
      email,
      password,
      actor: { id: "cli", role: "system" },
    });
    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email, password });
    expect(loginRes.status).toBe(200);
    return loginRes.body;
  }

  it("rejects admin self-registration and creates clean student/industry profiles without fake defaults", async () => {
    const adminAttempt = await request(app).post("/api/auth/register").send({
      name: "Rogue Admin",
      email: "rogue@example.org",
      password: "StrongPassword1",
      role: "admin",
    });
    expect([400, 403]).toContain(adminAttempt.status);

    const { res: studentRes } = await registerUser({
      name: "Aarav Student",
      email: "aarav@college.edu",
      role: "student",
    });
    expect(studentRes.status).toBe(201);
    expect(studentRes.body.user.role).toBe("student");
    expect(studentRes.body.accessToken).toBeTruthy();
    expect(studentRes.body.refreshToken).toBeTruthy();

    const studentProfile = await request(app)
      .get("/api/student/profile")
      .set("Authorization", `Bearer ${studentRes.body.accessToken}`);
    expect(studentProfile.status).toBe(200);
    expect(studentProfile.body.profile.college).toBe("");
    expect(studentProfile.body.profile.college).not.toBe("Prashikshan Institute");

    const { res: industryRes } = await registerUser({
      name: "Meera Employer",
      email: "meera@company.io",
      role: "industry",
      companyName: "Kaveri Labs",
    });
    expect(industryRes.status).toBe(201);
    expect(industryRes.body.user.role).toBe("industry");

    const industryProfile = await request(app)
      .get("/api/industry/profile")
      .set("Authorization", `Bearer ${industryRes.body.accessToken}`);
    expect(industryProfile.status).toBe(200);
    expect(industryProfile.body.profile.verificationStatus).toBe("pending");
    expect(industryProfile.body.profile.rating).toBeUndefined();
    expect(industryProfile.body.profile.internships).toBeUndefined();
  });

  it("removes legacy insecure routes (/api/seed and /api/ai/save-mastery return 404)", async () => {
    const seedRes = await request(app).get("/api/seed");
    expect(seedRes.status).toBe(404);

    const { res: studentRes } = await registerUser({ role: "student" });
    const saveMasteryRes = await request(app)
      .post("/api/ai/save-mastery")
      .set("Authorization", `Bearer ${studentRes.body.accessToken}`)
      .send({ skill: "JavaScript", score: 100 });
    expect(saveMasteryRes.status).toBe(404);
  });

  it("enforces RBAC across unauthenticated, student, industry, and admin callers", async () => {
    expect((await request(app).get("/api/auth/me")).status).toBe(401);
    expect((await request(app).get("/api/student/profile")).status).toBe(401);
    expect((await request(app).get("/api/industry/profile")).status).toBe(401);
    expect((await request(app).get("/api/admin/stats")).status).toBe(401);

    const { res: studentRes } = await registerUser({
      email: "rbac-student@example.org",
      role: "student",
    });
    const { res: industryRes } = await registerUser({
      email: "rbac-industry@example.org",
      role: "industry",
    });
    const adminAuth = await createAdminAndLogin();

    const studentToken = studentRes.body.accessToken;
    const industryToken = industryRes.body.accessToken;
    const adminToken = adminAuth.accessToken;

    expect(
      (await request(app).get("/api/industry/profile").set("Authorization", `Bearer ${studentToken}`)).status
    ).toBe(403);
    expect(
      (await request(app).get("/api/admin/stats").set("Authorization", `Bearer ${studentToken}`)).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .post("/api/projects")
          .set("Authorization", `Bearer ${studentToken}`)
          .send({ title: "Unauthorized", description: "Nope" })
      ).status
    ).toBe(403);

    expect(
      (await request(app).get("/api/student/profile").set("Authorization", `Bearer ${industryToken}`)).status
    ).toBe(403);
    expect(
      (await request(app).get("/api/admin/stats").set("Authorization", `Bearer ${industryToken}`)).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .post("/api/ai/roadmap")
          .set("Authorization", `Bearer ${industryToken}`)
          .send({ skill: "React" })
      ).status
    ).toBe(403);

    expect(
      (await request(app).get("/api/student/profile").set("Authorization", `Bearer ${adminToken}`)).status
    ).toBe(403);
    expect(
      (await request(app).get("/api/admin/stats").set("Authorization", `Bearer ${adminToken}`)).status
    ).toBe(200);
    expect(
      (await request(app).get("/api/admin/users").set("Authorization", `Bearer ${adminToken}`)).status
    ).toBe(200);
    expect(
      (await request(app).get("/api/admin/audit-logs").set("Authorization", `Bearer ${adminToken}`)).status
    ).toBe(200);
  });

  it("enforces resume magic-byte validation, cross-account ownership, and safe download headers", async () => {
    const { res: studentARes } = await registerUser({
      email: "student-a@example.org",
      role: "student",
    });
    const { res: studentBRes } = await registerUser({
      email: "student-b@example.org",
      role: "student",
    });
    const { res: industryRes } = await registerUser({
      email: "recruiter@example.org",
      role: "industry",
      companyName: "RecruitCo",
    });
    const adminAuth = await createAdminAndLogin();

    const studentAId = studentARes.body.user.id;
    const studentAToken = studentARes.body.accessToken;
    const studentBToken = studentBRes.body.accessToken;
    const industryId = industryRes.body.user.id;
    const industryToken = industryRes.body.accessToken;
    const adminToken = adminAuth.accessToken;

    // Spoofed .exe renamed to .pdf must be rejected with 400
    const spoofedUpload = await request(app)
      .post("/api/student/resume")
      .set("Authorization", `Bearer ${studentAToken}`)
      .attach("resume", SPOOFED_EXE_BUFFER, {
        filename: "spoofed.pdf",
        contentType: "application/pdf",
      });
    expect(spoofedUpload.status).toBe(400);
    expect(spoofedUpload.body.error.code).toBe("INVALID_FILE_TYPE");

    // Valid PDF upload succeeds
    const validUpload = await request(app)
      .post("/api/student/resume")
      .set("Authorization", `Bearer ${studentAToken}`)
      .attach("resume", VALID_PDF_BUFFER, {
        filename: 'alice "cv".pdf',
        contentType: "application/pdf",
      });
    expect(validUpload.status).toBe(200);
    expect(validUpload.body.profile.resume).toMatchObject({
      mimeType: "application/pdf",
      sizeBytes: VALID_PDF_BUFFER.length,
    });

    // Unauthorized Student B gets 403
    const otherStudentGet = await request(app)
      .get(`/api/students/${studentAId}/resume`)
      .set("Authorization", `Bearer ${studentBToken}`);
    expect(otherStudentGet.status).toBe(403);

    // Non-applicant Industry gets 403 (default showResumeToApplicantsOnly is true)
    const nonApplicantIndustryGet = await request(app)
      .get(`/api/students/${studentAId}/resume`)
      .set("Authorization", `Bearer ${industryToken}`);
    expect(nonApplicantIndustryGet.status).toBe(403);

    // Owner gets 200 with attachment & nosniff
    const ownerGet = await request(app)
      .get(`/api/students/${studentAId}/resume`)
      .set("Authorization", `Bearer ${studentAToken}`);
    expect(ownerGet.status).toBe(200);
    expect(ownerGet.headers["content-disposition"]).toMatch(/^attachment; filename="/);
    expect(ownerGet.headers["x-content-type-options"]).toBe("nosniff");
    expect(Buffer.from(ownerGet.body).equals(VALID_PDF_BUFFER)).toBe(true);

    // Admin gets 200 with attachment & nosniff
    const adminGet = await request(app)
      .get(`/api/students/${studentAId}/resume`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(adminGet.status).toBe(200);
    expect(adminGet.headers["content-disposition"]).toMatch(/^attachment; filename="/);
    expect(adminGet.headers["x-content-type-options"]).toBe("nosniff");

    // Applicant industry gets 200 when student has a non-withdrawn application
    const oppId = "11111111-1111-4111-8111-111111111111";
    await applications.doc(`${oppId}__${studentAId}`).set({
      opportunityId: oppId,
      studentId: studentAId,
      companyId: industryId,
      status: "Submitted",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const applicantIndustryGet = await request(app)
      .get(`/api/students/${studentAId}/resume`)
      .set("Authorization", `Bearer ${industryToken}`);
    expect(applicantIndustryGet.status).toBe(200);
    expect(applicantIndustryGet.headers["content-disposition"]).toMatch(/^attachment; filename="/);
    expect(applicantIndustryGet.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("handles logout revocation, refresh rotation & replay detection, logout-all, suspension, and auditLogs", async () => {
    const { res: studentRes } = await registerUser({
      email: "session-user@example.org",
      password: "StrongPassword1",
      role: "student",
    });
    const studentId = studentRes.body.user.id;
    const { accessToken: token1, refreshToken: refresh1 } = studentRes.body;

    // 1) Logout immediately revokes active access token & refresh token
    const logoutRes = await request(app)
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${token1}`)
      .send({ refreshToken: refresh1 });
    expect(logoutRes.status).toBe(200);

    const afterLogoutMe = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token1}`);
    expect(afterLogoutMe.status).toBe(401);

    const afterLogoutRefresh = await request(app)
      .post("/api/auth/refresh")
      .send({ refreshToken: refresh1 });
    expect(afterLogoutRefresh.status).toBe(401);

    // 2) Login again -> refresh rotation + replay detection
    const login2 = await request(app).post("/api/auth/login").send({
      email: "session-user@example.org",
      password: "StrongPassword1",
    });
    expect(login2.status).toBe(200);
    const oldRefresh = login2.body.refreshToken;

    const rotated = await request(app)
      .post("/api/auth/refresh")
      .send({ refreshToken: oldRefresh });
    expect(rotated.status).toBe(200);
    expect(rotated.body.refreshToken).not.toBe(oldRefresh);
    expect(rotated.body.accessToken).toBeTruthy();

    // Replay old refresh token -> rejected & revokes entire session
    const replay = await request(app)
      .post("/api/auth/refresh")
      .send({ refreshToken: oldRefresh });
    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe("TOKEN_REUSE_DETECTED");

    const rotatedAccessAfterReplay = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${rotated.body.accessToken}`);
    expect(rotatedAccessAfterReplay.status).toBe(401);

    // 3) logout-all invalidates multiple active sessions immediately
    const sessionA = await request(app).post("/api/auth/login").send({
      email: "session-user@example.org",
      password: "StrongPassword1",
    });
    const sessionB = await request(app).post("/api/auth/login").send({
      email: "session-user@example.org",
      password: "StrongPassword1",
    });
    const logoutAllRes = await request(app)
      .post("/api/auth/logout-all")
      .set("Authorization", `Bearer ${sessionA.body.accessToken}`);
    expect(logoutAllRes.status).toBe(200);

    expect(
      (
        await request(app)
          .get("/api/auth/me")
          .set("Authorization", `Bearer ${sessionA.body.accessToken}`)
      ).status
    ).toBe(401);
    expect(
      (
        await request(app)
          .get("/api/auth/me")
          .set("Authorization", `Bearer ${sessionB.body.accessToken}`)
      ).status
    ).toBe(401);

    // 4) Admin suspension immediately rejects active JWTs and writes auditLogs
    const sessionC = await request(app).post("/api/auth/login").send({
      email: "session-user@example.org",
      password: "StrongPassword1",
    });
    expect(
      (
        await request(app)
          .get("/api/auth/me")
          .set("Authorization", `Bearer ${sessionC.body.accessToken}`)
      ).status
    ).toBe(200);

    const adminAuth = await createAdminAndLogin();
    const suspendRes = await request(app)
      .patch(`/api/admin/users/${studentId}/status`)
      .set("Authorization", `Bearer ${adminAuth.accessToken}`)
      .send({ status: "suspended", reason: "Security test suspension" });
    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.user.status).toBe("suspended");

    const meAfterSuspend = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${sessionC.body.accessToken}`);
    expect(meAfterSuspend.status).toBe(403);
    expect(meAfterSuspend.body.error.code).toBe("ACCOUNT_SUSPENDED");

    // Verify auditLogs entries for privileged actions
    const logsSnap = await auditLogs.get();
    const actions = logsSnap.docs.map((d) => d.data().action);
    expect(actions).toContain("admin.provision_admin");
    expect(actions).toContain("admin.update_user_status");
  });

  it("completes single-use forgot-password & reset-password via mailOutbox and revokes prior sessions", async () => {
    const email = "reset-target@example.org";
    const { res: regRes } = await registerUser({
      email,
      password: "OldPassword1",
      role: "student",
    });
    const oldAccessToken = regRes.body.accessToken;

    const unknownForgot = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "nonexistent@example.org" });
    const knownForgot = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email });

    expect(unknownForgot.status).toBe(200);
    expect(knownForgot.status).toBe(200);
    expect(knownForgot.body).toEqual(unknownForgot.body);
    expect(knownForgot.body.resetToken).toBeUndefined();
    expect(knownForgot.body.token).toBeUndefined();

    const resetToken = getLatestResetToken(email);
    expect(resetToken).toBeTruthy();
    expect(resetToken).toContain(".");
    expect(JSON.stringify(knownForgot.body)).not.toContain(resetToken);

    const resetRes = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: resetToken, password: "NewPassword1" });
    expect(resetRes.status).toBe(200);

    // Prior session must be revoked
    const oldTokenCheck = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${oldAccessToken}`);
    expect(oldTokenCheck.status).toBe(401);

    // Reusing same reset token must fail
    const replayReset = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: resetToken, password: "AnotherPassword1" });
    expect(replayReset.status).toBe(400);
    expect(replayReset.body.error.code).toBe("INVALID_RESET_TOKEN");

    // Old password rejected, new password succeeds
    const oldLogin = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "OldPassword1" });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "NewPassword1" });
    expect(newLogin.status).toBe(200);

    const logsSnap = await auditLogs.where("action", "==", "auth.password_reset").get();
    expect(logsSnap.empty).toBe(false);
  });

  it("enforces strict CORS rejection, auth rate limiting, and safe 500 error handling", async () => {
    // Strict CORS rejection
    const evilCors = await request(app)
      .get("/api/health")
      .set("Origin", "https://evil.example");
    expect(evilCors.status).toBe(403);
    expect(evilCors.headers["access-control-allow-origin"]).toBeUndefined();

    const allowedCors = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");
    expect(allowedCors.status).toBe(200);
    expect(allowedCors.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(allowedCors.headers["access-control-allow-credentials"]).toBe("true");

    // Auth rate limiter verification (dedicated test app with max = 3)
    const rateLimitApp = express();
    rateLimitApp.post("/auth/login", createAuthLimiter(3), (_req, res) => {
      res.status(200).json({ ok: true });
    });
    for (let i = 0; i < 3; i += 1) {
      const okRes = await request(rateLimitApp).post("/auth/login");
      expect(okRes.status).toBe(200);
    }
    const throttledRes = await request(rateLimitApp).post("/auth/login");
    expect(throttledRes.status).toBe(429);
    expect(throttledRes.body.error.code).toBe("RATE_LIMITED");

    // Safe 500 error handler (must not leak internal message or stack trace)
    const errorApp = express();
    errorApp.get("/boom", () => {
      throw new Error("INTERNAL_DB_URI=postgres://admin:secret@db.internal/prod");
    });
    errorApp.use(errorHandler);

    const boomRes = await request(errorApp).get("/boom");
    expect(boomRes.status).toBe(500);
    expect(boomRes.body).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
      },
    });
    expect(JSON.stringify(boomRes.body)).not.toContain("INTERNAL_DB_URI");
    expect(JSON.stringify(boomRes.body)).not.toContain("secret");
  });
});
