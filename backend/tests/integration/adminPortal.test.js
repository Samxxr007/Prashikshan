import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import app from "../../src/app.js";
import * as adminService from "../../src/services/adminService.js";
import * as industryProfileRepo from "../../src/repositories/industryProfileRepo.js";
import * as opportunityRepo from "../../src/repositories/opportunityRepo.js";
import { db } from "../../src/config/firebase.js";

async function clearCollection(name) {
  const snap = await db.collection(name).get();
  if (snap.empty) return;
  const batch = db.batch();
  snap.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
}

async function loginAs(email, password) {
  const res = await request(app).post("/api/auth/login").send({ email, password });
  return res.body.accessToken;
}

describe("Phase 5 Admin Portal Backend Integration", () => {
  beforeEach(async () => {
    await Promise.all([
      clearCollection("users"),
      clearCollection("sessions"),
      clearCollection("studentProfiles"),
      clearCollection("industryProfiles"),
      clearCollection("opportunities"),
      clearCollection("applications"),
      clearCollection("auditLogs"),
      clearCollection("notifications"),
    ]);
  });

  it("blocks non-admins and allows admin to verify companies, moderate opportunities, and export sanitized CSV", async () => {
    await adminService.provisionAdmin({
      name: "Root Admin",
      email: "root@admin.test",
      password: "Password123!",
    });

    const studentReg = await request(app).post("/api/auth/register").send({
      name: "Student One",
      email: "student@test.edu",
      password: "Password123!",
      role: "student",
    });
    expect(studentReg.status).toBe(201);

    const industryReg = await request(app).post("/api/auth/register").send({
      name: "Industry One",
      email: "hr@acme.test",
      password: "Password123!",
      role: "industry",
      companyName: "=EVIL(1+1)",
    });
    expect(industryReg.status).toBe(201);
    const companyId = industryReg.body.user.id;

    // Non-admin blocked
    const studentToken = studentReg.body.accessToken;
    const forbiddenRes = await request(app)
      .get("/api/admin/reports")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(forbiddenRes.status).toBe(403);

    const adminToken = await loginAs("root@admin.test", "Password123!");

    // Reports when zero applications -> rates are null (no fake percentages)
    const emptyReportRes = await request(app)
      .get("/api/admin/reports")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(emptyReportRes.status).toBe(200);
    expect(emptyReportRes.body.applications.shortlistRate).toBeNull();
    expect(emptyReportRes.body.applications.acceptanceRate).toBeNull();

    // Verify company
    await industryProfileRepo.upsert(companyId, {
      companyName: "=EVIL(1+1)",
      verificationStatus: "pending",
    });
    const verifyRes = await request(app)
      .patch(`/api/admin/companies/${companyId}/verification`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ verificationStatus: "verified", moderationNote: "Approved partner" });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.company.verificationStatus).toBe("verified");

    // Moderate opportunity
    await opportunityRepo.create({
      id: "opp-mod-1",
      companyId,
      companyName: "=EVIL(1+1)",
      title: "Backend Intern",
      status: "published",
      moderationStatus: "pending",
      applicantCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const modRes = await request(app)
      .patch("/api/admin/opportunities/opp-mod-1/moderation")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ moderationStatus: "approved", reason: "Looks legitimate" });
    expect(modRes.status).toBe(200);
    expect(modRes.body.opportunity.moderationStatus).toBe("approved");

    // CSV export sanitizes leading '=' formula injection
    const csvRes = await request(app)
      .get("/api/admin/reports/export?dataset=companies")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers["content-type"]).toContain("text/csv");
    expect(csvRes.text).toContain("'=EVIL(1+1)");

    // Audit trail contains both actions
    const logsRes = await request(app)
      .get("/api/admin/audit-logs")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(logsRes.status).toBe(200);
    const actions = logsRes.body.items.map((i) => i.action);
    expect(actions).toContain("admin.update_company_verification");
    expect(actions).toContain("admin.moderate_opportunity");
  });
});
