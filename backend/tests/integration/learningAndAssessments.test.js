import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import app from "../../src/app.js";
import { db } from "../../src/config/firebase.js";

async function clearCollection(name) {
  const snap = await db.collection(name).get();
  if (snap.empty) return;
  const batch = db.batch();
  snap.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
}

describe("Phase 6 Learning Workspace & Server-Graded Assessments", () => {
  beforeEach(async () => {
    await Promise.all([
      clearCollection("users"),
      clearCollection("sessions"),
      clearCollection("studentProfiles"),
      clearCollection("assessmentAttempts"),
      clearCollection("learningRoadmaps"),
    ]);
  });

  it("grades assessments exclusively on the server without leaking answer keys", async () => {
    const s1 = await request(app).post("/api/auth/register").send({
      name: "Student A",
      email: "a@uni.test",
      password: "Password123!",
      role: "student",
    });
    const s2 = await request(app).post("/api/auth/register").send({
      name: "Student B",
      email: "b@uni.test",
      password: "Password123!",
      role: "student",
    });

    const tokenA = s1.body.accessToken;
    const tokenB = s2.body.accessToken;

    // Start assessment — answer keys MUST be omitted
    const startRes = await request(app)
      .post("/api/ai/assessments/start")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ skill: "javascript" });
    expect(startRes.status).toBe(201);
    expect(startRes.body.questions.length).toBe(4);
    for (const q of startRes.body.questions) {
      expect(q.correctIndex).toBeUndefined();
      expect(q.explanation).toBeUndefined();
    }

    const attemptId = startRes.body.attemptId;

    // Cross-student submission blocked (403)
    const crossRes = await request(app)
      .post(`/api/ai/assessments/${attemptId}/submit`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ answers: { "js-1": 1 } });
    expect(crossRes.status).toBe(403);

    // Valid passing submission (all 4 correct)
    const submitRes = await request(app)
      .post(`/api/ai/assessments/${attemptId}/submit`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ answers: { "js-1": 1, "js-2": 2, "js-3": 3, "js-4": 0 } });
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.scorePercent).toBe(100);
    expect(submitRes.body.passed).toBe(true);
    expect(submitRes.body.label).toBe("Platform-assessed skill");

    // Duplicate submission blocked (409)
    const dupRes = await request(app)
      .post(`/api/ai/assessments/${attemptId}/submit`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ answers: { "js-1": 1, "js-2": 2, "js-3": 3, "js-4": 0 } });
    expect(dupRes.status).toBe(409);

    // Student profile updated with server-computed platform_assessed skill
    const profileRes = await request(app)
      .get("/api/student/profile")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(profileRes.status).toBe(200);
    const verified = profileRes.body.profile?.verifiedSkills || [];
    expect(verified.some((v) => v.skill === "JavaScript" && v.source === "platform_assessed")).toBe(
      true
    );

    // Honest AI unavailable response (no fake mock roadmap)
    const roadmapRes = await request(app)
      .post("/api/ai/roadmap")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ skill: "Python" });
    expect(roadmapRes.status).toBe(503);
  });
});
