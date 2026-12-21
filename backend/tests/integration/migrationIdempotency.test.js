import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "../../src/config/firebase.js";
import {
  buildMigrationPlan,
  deterministicOpportunityId,
  deterministicUserId,
} from "../../src/scripts/migrateV1ToV2.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_DIR = path.resolve(__dirname, "../..");
const MIGRATE_SCRIPT = path.resolve(BACKEND_DIR, "src/scripts/migrateV1ToV2.js");

const COLLECTIONS = [
  "users",
  "studentProfiles",
  "industryProfiles",
  "projects",
  "roadmaps",
  "opportunities",
  "learningRoadmaps",
];

async function clearMigrationCollections() {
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

function runMigrateCli(args = []) {
  const stdout = execFileSync(process.execPath, [MIGRATE_SCRIPT, ...args], {
    cwd: BACKEND_DIR,
    env: {
      ...process.env,
      NODE_ENV: "test",
    },
    encoding: "utf8",
  });
  return JSON.parse(stdout);
}

function stripUpdatedAt(doc) {
  if (!doc) return doc;
  const { updatedAt: _updatedAt, ...rest } = doc;
  return rest;
}

describe("Phase 1 Migration Dry-Run & Idempotency (Firestore Emulator)", () => {
  beforeAll(() => {
    if (!process.env.FIRESTORE_EMULATOR_HOST) {
      throw new Error(
        "FIRESTORE_EMULATOR_HOST must be set. Run tests inside firebase emulators:exec --only firestore."
      );
    }
  });

  beforeEach(async () => {
    await clearMigrationCollections();
  });

  afterAll(async () => {
    await clearMigrationCollections();
  });

  async function seedV1Fixtures() {
    const createdAt = "2024-03-10T08:30:00.000Z";

    await db.collection("users").doc("alice.real@iitb.ac.in").set({
      email: "alice.real@iitb.ac.in",
      name: "Alice Real",
      password: "$2b$10$legacyhashedpasswordalice",
      role: "student",
      createdAt,
    });

    await db.collection("users").doc("seeded.demo@test.com").set({
      email: "seeded.demo@test.com",
      name: "Seeded Demo",
      passwordHash: "$2b$10$legacyhashedpassworddemo",
      role: "student",
      createdAt,
    });

    // Case-colliding emails in v1
    await db.collection("users").doc("Bob.Smith@Corp.com").set({
      email: "Bob.Smith@Corp.com",
      name: "Bob Upper",
      passwordHash: "$2b$10$legacyhashedpasswordbob1",
      role: "industry",
      createdAt,
    });
    await db.collection("users").doc("bob.smith@corp.com").set({
      email: "bob.smith@corp.com",
      name: "Bob Lower",
      passwordHash: "$2b$10$legacyhashedpasswordbob2",
      role: "industry",
      createdAt,
    });

    await db.collection("users").doc("legacy.admin@prashikshan.com").set({
      email: "legacy.admin@prashikshan.com",
      name: "Legacy Admin",
      passwordHash: "$2b$10$legacyhashedpasswordadmin",
      role: "admin",
      createdAt,
    });

    await db.collection("studentProfiles").doc("alice.real@iitb.ac.in").set({
      email: "alice.real@iitb.ac.in",
      name: "Alice Real",
      college: "Prashikshan Institute",
      course: "Not Specified",
      semester: 6,
      skills: ["JavaScript", "React"],
      masteredSkills: [
        { skill: "JavaScript", score: 92, date: "2024-04-01T00:00:00.000Z" },
      ],
      createdAt,
    });

    await db.collection("studentProfiles").doc("seeded.demo@test.com").set({
      email: "seeded.demo@test.com",
      name: "Seeded Demo",
      college: "NIT Surathkal",
      course: "B.Tech CS",
      semester: "7",
      skills: ["Python"],
      createdAt,
    });

    await db.collection("industryProfiles").doc("bob.smith@corp.com").set({
      email: "bob.smith@corp.com",
      company: "Acme Corp",
      industry: "Software",
      location: "Bengaluru",
      rating: 4.9,
      internships: 42,
      createdAt,
    });

    await db.collection("projects").doc("legacy-proj-1").set({
      postedBy: "bob.smith@corp.com",
      company: "Acme Corp",
      title: "Full-Stack Portal",
      description: "Build accessible web modules",
      requiredSkills: ["React", "Node.js"],
      status: "Open",
      applicants: 124,
      createdAt,
    });

    await db.collection("roadmaps").doc("alice.real@iitb.ac.in_javascript").set({
      email: "alice.real@iitb.ac.in",
      skill: "JavaScript",
      steps: [
        { title: "Fundamentals", isCompleted: true },
        { title: "Async Patterns", isCompleted: false },
      ],
      lastUpdated: "2024-05-01T00:00:00.000Z",
    });
  }

  it("performs zero writes on --dry-run and produces deterministic idempotent state across two --apply runs", async () => {
    await seedV1Fixtures();

    const aliceId = deterministicUserId("alice.real@iitb.ac.in");
    const seededId = deterministicUserId("seeded.demo@test.com");
    const bobId = deterministicUserId("bob.smith@corp.com");
    const adminId = deterministicUserId("legacy.admin@prashikshan.com");
    const oppId = deterministicOpportunityId("legacy-proj-1");
    const roadmapId = `${aliceId}__javascript`;

    // 1) --dry-run must perform 0 writes
    const dryRun = runMigrateCli(["--dry-run"]);
    expect(dryRun.mode).toBe("DRY-RUN");
    expect(dryRun.summary).toMatchObject({
      usersProcessed: 5,
      usersMigrated: 5,
      seededLegacyUsersFlagged: 1,
      adminsFlaggedForReview: 1,
      studentProfilesMigrated: 2,
      prashikshanInstituteFlagged: 1,
      unverifiedLegacySkillsCount: 1,
      industryProfilesMigrated: 1,
      industryLegacyMetricsArchived: 1,
      opportunitiesMigrated: 1,
      roadmapsMigrated: 1,
    });
    expect(dryRun.summary.warnings).toHaveLength(1);
    expect(dryRun.summary.warnings[0]).toContain('Case-collision in users for "bob.smith@corp.com"');

    expect((await db.collection("users").doc(aliceId).get()).exists).toBe(false);
    expect((await db.collection("opportunities").get()).empty).toBe(true);
    expect((await db.collection("learningRoadmaps").get()).empty).toBe(true);

    // 2) First --apply
    const apply1 = runMigrateCli(["--apply"]);
    expect(apply1.mode).toBe("APPLY");

    const aliceUser1 = (await db.collection("users").doc(aliceId).get()).data();
    const seededUser1 = (await db.collection("users").doc(seededId).get()).data();
    const bobUser1 = (await db.collection("users").doc(bobId).get()).data();
    const adminUser1 = (await db.collection("users").doc(adminId).get()).data();
    const aliceProfile1 = (await db.collection("studentProfiles").doc(aliceId).get()).data();
    const seededProfile1 = (await db.collection("studentProfiles").doc(seededId).get()).data();
    const bobProfile1 = (await db.collection("industryProfiles").doc(bobId).get()).data();
    const opp1 = (await db.collection("opportunities").doc(oppId).get()).data();
    const roadmap1 = (await db.collection("learningRoadmaps").doc(roadmapId).get()).data();

    // Legitimate user preserved without seeded flag
    expect(aliceUser1).toMatchObject({
      id: aliceId,
      emailLower: "alice.real@iitb.ac.in",
      name: "Alice Real",
      role: "student",
    });
    expect(aliceUser1.isSeededLegacy).toBeUndefined();

    // @test.com user flagged
    expect(seededUser1.isSeededLegacy).toBe(true);

    // Case-colliding emails resolve to single deterministic UUID doc
    expect(bobUser1.id).toBe(bobId);
    expect(bobUser1.emailLower).toBe("bob.smith@corp.com");

    // Legacy admin flagged for review
    expect(adminUser1.role).toBe("admin");
    expect(adminUser1.adminAuditStatus).toBe("requires_review");

    // Student profile flags & unverified_legacy skills
    expect(aliceProfile1.legacyDefaultCollege).toBe(true);
    expect(aliceProfile1.course).toBe("");
    expect(aliceProfile1.verifiedSkills).toHaveLength(1);
    expect(aliceProfile1.verifiedSkills[0]).toMatchObject({
      skill: "JavaScript",
      score: 92,
      percentage: 92,
      version: "v1-legacy",
      verificationStatus: "unverified_legacy",
    });

    // Legitimate college preserved
    expect(seededProfile1.college).toBe("NIT Surathkal");
    expect(seededProfile1.legacyDefaultCollege).toBeUndefined();

    // Industry fabricated metrics archived, not top-level
    expect(bobProfile1.rating).toBeUndefined();
    expect(bobProfile1.internships).toBeUndefined();
    expect(bobProfile1.legacyMetadata).toEqual({
      legacyRating: 4.9,
      legacyInternships: 42,
    });

    // Opportunity migrated cleanly
    expect(opp1).toMatchObject({
      id: oppId,
      companyId: bobId,
      title: "Full-Stack Portal",
      status: "published",
      applicantCount: 0,
      legacyProjectId: "legacy-proj-1",
      legacyMetadata: { legacyFakeApplicantsCount: 124 },
    });

    // Roadmap migrated cleanly
    expect(roadmap1).toMatchObject({
      userId: aliceId,
      skill: "JavaScript",
      skillSlug: "javascript",
      progressPercent: 50,
    });

    const oppCountAfterRun1 = (await db.collection("opportunities").get()).size;
    const roadmapCountAfterRun1 = (await db.collection("learningRoadmaps").get()).size;
    const usersCountAfterRun1 = (await db.collection("users").get()).size;

    // 3) Second --apply must be strictly idempotent (summary, counts, deadline, and docs)
    const apply2 = runMigrateCli(["--apply"]);
    expect(apply2.mode).toBe("APPLY");
    expect(apply2.summary).toEqual(apply1.summary);

    expect((await db.collection("opportunities").get()).size).toBe(oppCountAfterRun1);
    expect((await db.collection("learningRoadmaps").get()).size).toBe(roadmapCountAfterRun1);
    expect((await db.collection("users").get()).size).toBe(usersCountAfterRun1);

    const aliceUser2 = (await db.collection("users").doc(aliceId).get()).data();
    const seededUser2 = (await db.collection("users").doc(seededId).get()).data();
    const bobUser2 = (await db.collection("users").doc(bobId).get()).data();
    const adminUser2 = (await db.collection("users").doc(adminId).get()).data();
    const aliceProfile2 = (await db.collection("studentProfiles").doc(aliceId).get()).data();
    const bobProfile2 = (await db.collection("industryProfiles").doc(bobId).get()).data();
    const opp2 = (await db.collection("opportunities").doc(oppId).get()).data();
    const roadmap2 = (await db.collection("learningRoadmaps").doc(roadmapId).get()).data();

    expect(stripUpdatedAt(aliceUser2)).toEqual(stripUpdatedAt(aliceUser1));
    expect(stripUpdatedAt(seededUser2)).toEqual(stripUpdatedAt(seededUser1));
    expect(stripUpdatedAt(bobUser2)).toEqual(stripUpdatedAt(bobUser1));
    expect(stripUpdatedAt(adminUser2)).toEqual(stripUpdatedAt(adminUser1));
    expect(stripUpdatedAt(aliceProfile2)).toEqual(stripUpdatedAt(aliceProfile1));
    expect(aliceProfile2.verifiedSkills).toHaveLength(1);
    expect(stripUpdatedAt(bobProfile2)).toEqual(stripUpdatedAt(bobProfile1));
    expect(opp2.deadline).toBe(opp1.deadline);
    expect(stripUpdatedAt(opp2)).toEqual(stripUpdatedAt(opp1));
    expect(stripUpdatedAt(roadmap2)).toEqual(stripUpdatedAt(roadmap1));
  });

  it("buildMigrationPlan deduplicates legacy masteredSkills and handles empty collections gracefully", () => {
    const emptyPlan = buildMigrationPlan({});
    expect(emptyPlan.operations).toEqual([]);
    expect(emptyPlan.summary.usersProcessed).toBe(0);
    expect(emptyPlan.summary.warnings).toEqual([]);

    const uid = deterministicUserId("dup@example.org");
    const dedupPlan = buildMigrationPlan({
      rawStudents: [
        {
          id: uid,
          data: {
            email: "dup@example.org",
            name: "Dup Student",
            verifiedSkills: [
              {
                skill: "JavaScript",
                attemptId: null,
                score: 90,
                maxScore: 100,
                percentage: 90,
                threshold: 80,
                verifiedAt: "2024-04-01T00:00:00.000Z",
                version: "v1-legacy",
                verificationStatus: "unverified_legacy",
              },
            ],
            masteredSkills: [{ skill: "JavaScript", score: 85, date: "2024-04-01T00:00:00.000Z" }],
          },
        },
      ],
    });
    expect(dedupPlan.operations).toHaveLength(1);
    expect(dedupPlan.operations[0].data.verifiedSkills).toHaveLength(1);
    expect(dedupPlan.operations[0].data.verifiedSkills[0].percentage).toBe(90);
  });
});
