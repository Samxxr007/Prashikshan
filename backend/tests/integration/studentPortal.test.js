import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const tempStorageDir = path.join(
  os.tmpdir(),
  `prashikshan-phase3-resumes-${Date.now()}-${Math.random().toString(16).slice(2)}`
);

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "prashikshan-test-jwt-secret-32-chars-min!";
process.env.AUTH_RATE_LIMIT_MAX = "200";
process.env.API_RATE_LIMIT_MAX = "1000";
process.env.CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173";
process.env.RESUME_STORAGE_DRIVER = "local";
process.env.RESUME_STORAGE_DIR = tempStorageDir;

const { default: app } = await import("../../src/app.js");
const { db, opportunities, notifications } = await import("../../src/config/firebase.js");
const { clearAuthCache } = await import("../../src/middleware/authMiddleware.js");
const { clearMailOutbox } = await import("../../src/services/mailOutbox.js");
const { resetResumeStorageAdapter } = await import(
  "../../src/services/storage/resumeStorageAdapter.js"
);
const { newId } = await import("../../src/utils/uuid.js");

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

describe("Phase 3 Student Portal Backend Integration (Firestore Emulator)", () => {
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
    expect(res.status).toBe(201);
    return res.body;
  }

  async function seedOpportunity({
    companyId,
    companyName = "Kaveri Labs",
    title,
    type = "internship",
    workMode = "remote",
    requiredSkills = ["React", "Node.js"],
    status = "published",
    moderationStatus = "approved",
    deadlineOffsetDays = 30,
    createdAtOffsetSec = 0,
  }) {
    const id = newId();
    const now = Date.now();
    const createdAt = new Date(now + createdAtOffsetSec * 1000).toISOString();
    const deadline = new Date(now + deadlineOffsetDays * 24 * 60 * 60 * 1000).toISOString();

    const opp = {
      id,
      companyId,
      companyName,
      title,
      description: `${title} description`,
      type,
      workMode,
      location: workMode === "remote" ? "Remote" : "Bengaluru",
      stipend: "INR 25,000/month",
      durationWeeks: 12,
      requiredSkills,
      deadline,
      status,
      moderationStatus,
      applicantCount: 0,
      createdAt,
      updatedAt: createdAt,
      publishedAt: status === "published" ? createdAt : null,
    };

    await opportunities.doc(id).set(opp);
    return opp;
  }

  it("queries, filters, sorts, and paginates opportunities while hiding non-published/non-approved items", async () => {
    const industry = await registerUser({
      name: "Recruiter",
      email: "employer-q@example.org",
      role: "industry",
      companyName: "Kaveri Cloud",
    });
    const student = await registerUser({
      name: "Aarav Learner",
      email: "student-q@example.org",
      role: "student",
    });

    await request(app)
      .put("/api/student/profile")
      .set("Authorization", `Bearer ${student.accessToken}`)
      .send({ skills: ["React", "Node.js"] })
      .expect(200);

    const openReact = await seedOpportunity({
      companyId: industry.user.id,
      companyName: "Kaveri Cloud",
      title: "Frontend React Intern",
      type: "internship",
      workMode: "remote",
      requiredSkills: ["React", "TypeScript"],
      deadlineOffsetDays: 20,
      createdAtOffsetSec: 30,
    });
    const openNode = await seedOpportunity({
      companyId: industry.user.id,
      companyName: "Narmada Systems",
      title: "Backend Node Fellowship",
      type: "fellowship",
      workMode: "hybrid",
      requiredSkills: ["Node.js", "React"],
      deadlineOffsetDays: 5,
      createdAtOffsetSec: 20,
    });
    const expiredOpen = await seedOpportunity({
      companyId: industry.user.id,
      companyName: "Legacy Org",
      title: "Expired Project",
      type: "project",
      workMode: "onsite",
      requiredSkills: ["Python"],
      deadlineOffsetDays: -3,
      createdAtOffsetSec: 10,
    });

    const hiddenDraft = await seedOpportunity({
      companyId: industry.user.id,
      title: "Secret Draft",
      status: "draft",
    });
    const hiddenClosed = await seedOpportunity({
      companyId: industry.user.id,
      title: "Closed Role",
      status: "closed",
    });
    const hiddenFlagged = await seedOpportunity({
      companyId: industry.user.id,
      title: "Flagged Role",
      status: "published",
      moderationStatus: "flagged",
    });
    const hiddenRemoved = await seedOpportunity({
      companyId: industry.user.id,
      title: "Removed Role",
      status: "published",
      moderationStatus: "removed",
    });

    // Default openOnly=true hides expired, draft, closed, flagged, removed
    const listDefault = await request(app)
      .get("/api/opportunities")
      .set("Authorization", `Bearer ${student.accessToken}`);
    expect(listDefault.status).toBe(200);
    expect(listDefault.body.items.map((i) => i.id)).toEqual([openReact.id, openNode.id]);

    // Direct detail access to hidden opportunities is forbidden for students
    for (const hidden of [hiddenDraft, hiddenClosed, hiddenFlagged, hiddenRemoved]) {
      const hiddenRes = await request(app)
        .get(`/api/opportunities/${hidden.id}`)
        .set("Authorization", `Bearer ${student.accessToken}`);
      expect(hiddenRes.status).toBe(403);
    }

    // openOnly=false includes expired published opportunities
    const withExpired = await request(app)
      .get("/api/opportunities?openOnly=false")
      .set("Authorization", `Bearer ${student.accessToken}`);
    expect(withExpired.status).toBe(200);
    expect(withExpired.body.items.map((i) => i.id)).toContain(expiredOpen.id);

    // Search q, type, workMode, normalized skill (node.js + react.js -> React)
    const byQuery = await request(app)
      .get("/api/opportunities?q=Narmada&type=fellowship&workMode=hybrid&skill=node.js")
      .set("Authorization", `Bearer ${student.accessToken}`);
    expect(byQuery.status).toBe(200);
    expect(byQuery.body.items).toHaveLength(1);
    expect(byQuery.body.items[0].id).toBe(openNode.id);

    const byReactAlias = await request(app)
      .get("/api/opportunities?skill=react.js")
      .set("Authorization", `Bearer ${student.accessToken}`);
    expect(byReactAlias.status).toBe(200);
    expect(byReactAlias.body.items.map((i) => i.id)).toEqual([openReact.id, openNode.id]);

    // Sort by deadline (earliest deadline first) & sort by match (100% match first)
    const byDeadline = await request(app)
      .get("/api/opportunities?sort=deadline")
      .set("Authorization", `Bearer ${student.accessToken}`);
    expect(byDeadline.body.items.map((i) => i.id)).toEqual([openNode.id, openReact.id]);

    const byMatch = await request(app)
      .get("/api/opportunities?sort=match")
      .set("Authorization", `Bearer ${student.accessToken}`);
    expect(byMatch.body.items.map((i) => i.id)).toEqual([openNode.id, openReact.id]);
    expect(byMatch.body.items[0].matchScore).toBe(100);
    expect(byMatch.body.items[1].matchScore).toBe(50);

    // Pagination
    const page1 = await request(app)
      .get("/api/opportunities?page=1&limit=1")
      .set("Authorization", `Bearer ${student.accessToken}`);
    expect(page1.body.items).toHaveLength(1);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2,
    });
  });

  it("handles transactional apply, applicantCount increment, notification creation, and 409 guards", async () => {
    const industry = await registerUser({
      name: "Industry Owner",
      email: "owner-apply@example.org",
      role: "industry",
      companyName: "Deccan Labs",
    });
    const student = await registerUser({
      name: "Applicant Student",
      email: "student-apply@example.org",
      role: "student",
    });

    const openOpp = await seedOpportunity({
      companyId: industry.user.id,
      title: "Cloud Intern",
      requiredSkills: ["React"],
      deadlineOffsetDays: 10,
    });
    const closedOpp = await seedOpportunity({
      companyId: industry.user.id,
      title: "Closed Intern",
      status: "closed",
    });
    const expiredOpp = await seedOpportunity({
      companyId: industry.user.id,
      title: "Expired Intern",
      status: "published",
      deadlineOffsetDays: -1,
    });

    const applyRes = await request(app)
      .post(`/api/opportunities/${openOpp.id}/apply`)
      .set("Authorization", `Bearer ${student.accessToken}`)
      .send({ coverNote: "Excited to contribute." });
    expect(applyRes.status).toBe(201);
    expect(applyRes.body.application).toMatchObject({
      id: `${openOpp.id}__${student.user.id}`,
      opportunityId: openOpp.id,
      studentId: student.user.id,
      status: "Submitted",
      coverNote: "Excited to contribute.",
    });

    // applicantCount incremented transactionally
    const oppDoc = await opportunities.doc(openOpp.id).get();
    expect(oppDoc.data().applicantCount).toBe(1);

    // Industry notification created
    const notifRes = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${industry.accessToken}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.unreadCount).toBe(1);
    expect(notifRes.body.items[0]).toMatchObject({
      type: "application_received",
      userId: industry.user.id,
      readAt: null,
    });

    // Duplicate apply -> 409
    const dupRes = await request(app)
      .post(`/api/opportunities/${openOpp.id}/apply`)
      .set("Authorization", `Bearer ${student.accessToken}`)
      .send({ coverNote: "Retry" });
    expect(dupRes.status).toBe(409);

    // Closed opportunity -> 409
    const closedRes = await request(app)
      .post(`/api/opportunities/${closedOpp.id}/apply`)
      .set("Authorization", `Bearer ${student.accessToken}`)
      .send({});
    expect(closedRes.status).toBe(409);

    // Post-deadline opportunity -> 409
    const expiredRes = await request(app)
      .post(`/api/opportunities/${expiredOpp.id}/apply`)
      .set("Authorization", `Bearer ${student.accessToken}`)
      .send({});
    expect(expiredRes.status).toBe(409);
  });

  it("enforces withdraw transitions, cross-student guard, saved opportunities, dashboard counts, and notifications", async () => {
    const industry = await registerUser({
      name: "Hiring Lead",
      email: "owner-w@example.org",
      role: "industry",
      companyName: "Godavari Tech",
    });
    const studentA = await registerUser({
      name: "Student A",
      email: "student-a-p3@example.org",
      role: "student",
    });
    const studentB = await registerUser({
      name: "Student B",
      email: "student-b-p3@example.org",
      role: "student",
    });

    const opp1 = await seedOpportunity({
      companyId: industry.user.id,
      companyName: "Godavari Tech",
      title: "Platform UI Intern",
      requiredSkills: ["React"],
    });
    const opp2 = await seedOpportunity({
      companyId: industry.user.id,
      companyName: "Godavari Tech",
      title: "API Systems Fellow",
      requiredSkills: ["Node.js"],
    });
    const draftOpp = await seedOpportunity({
      companyId: industry.user.id,
      title: "Draft Role",
      status: "draft",
    });

    // Save / list / unsave
    const saveDraft = await request(app)
      .post(`/api/opportunities/${draftOpp.id}/save`)
      .set("Authorization", `Bearer ${studentA.accessToken}`);
    expect(saveDraft.status).toBe(409);

    const save1 = await request(app)
      .post(`/api/opportunities/${opp1.id}/save`)
      .set("Authorization", `Bearer ${studentA.accessToken}`);
    expect(save1.status).toBe(201);

    const save2 = await request(app)
      .post(`/api/opportunities/${opp2.id}/save`)
      .set("Authorization", `Bearer ${studentA.accessToken}`);
    expect(save2.status).toBe(201);

    const savedList = await request(app)
      .get("/api/saved-opportunities")
      .set("Authorization", `Bearer ${studentA.accessToken}`);
    expect(savedList.status).toBe(200);
    expect(savedList.body.items).toHaveLength(2);

    const unsave2 = await request(app)
      .delete(`/api/opportunities/${opp2.id}/save`)
      .set("Authorization", `Bearer ${studentA.accessToken}`);
    expect(unsave2.status).toBe(200);

    const savedAfterDelete = await request(app)
      .get("/api/saved-opportunities")
      .set("Authorization", `Bearer ${studentA.accessToken}`);
    expect(savedAfterDelete.body.items).toHaveLength(1);
    expect(savedAfterDelete.body.items[0].id).toBe(opp1.id);

    // Apply & check dashboard before withdraw
    const applyRes = await request(app)
      .post(`/api/opportunities/${opp1.id}/apply`)
      .set("Authorization", `Bearer ${studentA.accessToken}`)
      .send({ coverNote: "Applying now" });
    expect(applyRes.status).toBe(201);
    const appId = applyRes.body.application.id;

    const myApps = await request(app)
      .get("/api/applications/mine")
      .set("Authorization", `Bearer ${studentA.accessToken}`);
    expect(myApps.status).toBe(200);
    expect(myApps.body.items).toHaveLength(1);
    expect(myApps.body.items[0].opportunityTitle).toBe("Platform UI Intern");

    const dashRes = await request(app)
      .get("/api/student/dashboard")
      .set("Authorization", `Bearer ${studentA.accessToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.profileCompletion).toBeLessThan(100);
    expect(dashRes.body.counts).toMatchObject({
      applicationsTotal: 1,
      activeApplications: 1,
      shortlisted: 0,
      savedOpportunities: 1,
      roadmaps: 0,
      verifiedSkills: 0,
    });
    expect(Array.isArray(dashRes.body.missingProfileFields)).toBe(true);
    expect(dashRes.body.missingProfileFields.length).toBeGreaterThan(0);
    expect(dashRes.body.nextAction).toMatchObject({
      title: expect.any(String),
      link: "/student/profile",
    });
    expect(dashRes.body.recentApplications).toHaveLength(1);
    expect(dashRes.body.recentApplications[0].id).toBe(appId);

    // Cross-student withdraw -> 403
    const crossWithdraw = await request(app)
      .patch(`/api/applications/${appId}/withdraw`)
      .set("Authorization", `Bearer ${studentB.accessToken}`);
    expect(crossWithdraw.status).toBe(403);

    // Owner withdraw -> 200 (Submitted -> Withdrawn)
    const withdrawRes = await request(app)
      .patch(`/api/applications/${appId}/withdraw`)
      .set("Authorization", `Bearer ${studentA.accessToken}`);
    expect(withdrawRes.status).toBe(200);
    expect(withdrawRes.body.application.status).toBe("Withdrawn");

    // Second withdraw -> 409
    const secondWithdraw = await request(app)
      .patch(`/api/applications/${appId}/withdraw`)
      .set("Authorization", `Bearer ${studentA.accessToken}`);
    expect(secondWithdraw.status).toBe(409);

    // Notifications list + mark read + cross-user guard
    const indNotifs = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${industry.accessToken}`);
    expect(indNotifs.status).toBe(200);
    const notifId = indNotifs.body.items[0].id;

    const crossRead = await request(app)
      .patch(`/api/notifications/${notifId}/read`)
      .set("Authorization", `Bearer ${studentA.accessToken}`);
    expect(crossRead.status).toBe(403);

    const markRead = await request(app)
      .patch(`/api/notifications/${notifId}/read`)
      .set("Authorization", `Bearer ${industry.accessToken}`);
    expect(markRead.status).toBe(200);
    expect(markRead.body.notification.readAt).toBeTruthy();

    const indNotifsAfter = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${industry.accessToken}`);
    expect(indNotifsAfter.body.unreadCount).toBe(0);

    // Verify seeded direct notification for student works too
    const stuNotifId = newId();
    await notifications.doc(stuNotifId).set({
      id: stuNotifId,
      userId: studentA.user.id,
      type: "status_update",
      title: "Status update",
      body: "Test alert",
      link: "/student/applications",
      readAt: null,
      createdAt: new Date().toISOString(),
    });
    const stuNotifs = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${studentA.accessToken}`);
    expect(stuNotifs.body.unreadCount).toBe(1);
  });
});
