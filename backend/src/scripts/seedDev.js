import "dotenv/config";
import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { db, users, studentProfiles, industryProfiles, opportunities } from "../config/firebase.js";
import { buildInitialStudentProfile, computeProfileCompletion } from "../services/studentProfileService.js";
import { buildInitialIndustryProfile } from "../services/industryProfileService.js";
import { newId } from "../utils/uuid.js";

async function ensureUserAndProfile({ email, name, role, passwordHash, profileData }) {
  const emailLower = email.toLowerCase();
  const existing = await users.where("emailLower", "==", emailLower).limit(1).get();
  if (!existing.empty) {
    return { id: existing.docs[0].id, created: false };
  }

  const now = new Date().toISOString();
  const userId = newId();

  await db.runTransaction(async (tx) => {
    tx.set(users.doc(userId), {
      id: userId,
      email,
      emailLower,
      name,
      passwordHash,
      role,
      status: "active",
      tokenVersion: 0,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    });

    if (role === "student") {
      const base = buildInitialStudentProfile({ userId, name, email, now });
      const merged = { ...base, ...profileData, userId };
      merged.profileCompletion = computeProfileCompletion(merged);
      tx.set(studentProfiles.doc(userId), merged);
    } else if (role === "industry") {
      const base = buildInitialIndustryProfile({
        userId,
        companyName: profileData.companyName || name,
        contactName: name,
        contactEmail: email,
        now,
      });
      tx.set(industryProfiles.doc(userId), { ...base, ...profileData, userId });
    }
  });

  return { id: userId, created: true };
}

async function seedDev() {
  if (env.IS_PROD) {
    console.error("Refusing to run seedDev in NODE_ENV=production.");
    process.exit(1);
  }

  const allowNonEmulator = process.argv.includes("--allow-non-emulator");
  if (!env.FIRESTORE_EMULATOR_HOST && !allowNonEmulator) {
    console.error(
      "Refusing to run seedDev without FIRESTORE_EMULATOR_HOST set. Pass --allow-non-emulator for explicit non-prod targets."
    );
    process.exit(1);
  }

  console.log("Seeding v2 development data...");
  const passwordHash = await bcrypt.hash("DevPass123", 10);

  const devStudents = [
    {
      email: "aarav.sharma@dev.prashikshan.local",
      name: "Aarav Sharma",
      profileData: {
        college: "National Institute of Technology, Surathkal",
        course: "B.Tech Computer Science",
        semester: "6",
        graduationYear: 2027,
        bio: "Interested in full-stack web engineering and distributed systems.",
        skills: ["JavaScript", "React", "Node.js", "SQL"],
      },
    },
    {
      email: "ananya.iyer@dev.prashikshan.local",
      name: "Ananya Iyer",
      profileData: {
        college: "Anna University",
        course: "B.E. Information Technology",
        semester: "7",
        graduationYear: 2026,
        bio: "Building accessible frontend applications and data pipelines.",
        skills: ["Python", "SQL", "React", "Data Structures"],
      },
    },
  ];

  const devCompanies = [
    {
      email: "talent@kavericloud.local",
      name: "Meera Nair",
      profileData: {
        companyName: "Kaveri Cloud Systems",
        industry: "Cloud Infrastructure",
        location: "Bengaluru, India",
        website: "https://kavericloud.example.org",
        bio: "Developer infrastructure tooling for university and enterprise teams.",
        verificationStatus: "verified",
      },
      opportunities: [
        {
          title: "Frontend Engineering Intern",
          description:
            "Build accessible React interfaces and design-system components alongside senior engineers.",
          type: "internship",
          workMode: "hybrid",
          location: "Bengaluru",
          stipend: "INR 25,000/month",
          durationWeeks: 12,
          requiredSkills: ["React", "JavaScript", "HTML", "CSS"],
          status: "published",
        },
        {
          title: "Backend API Project Fellow",
          description:
            "Design REST endpoints, schema validation, and integration tests for developer telemetry.",
          type: "project",
          workMode: "remote",
          location: "Remote",
          stipend: "INR 20,000/month",
          durationWeeks: 8,
          requiredSkills: ["Node.js", "SQL", "JavaScript"],
          status: "published",
        },
      ],
    },
  ];

  let usersCreated = 0;
  let opportunitiesCreated = 0;

  for (const s of devStudents) {
    const res = await ensureUserAndProfile({
      email: s.email,
      name: s.name,
      role: "student",
      passwordHash,
      profileData: s.profileData,
    });
    if (res.created) usersCreated += 1;
  }

  for (const c of devCompanies) {
    const res = await ensureUserAndProfile({
      email: c.email,
      name: c.name,
      role: "industry",
      passwordHash,
      profileData: c.profileData,
    });
    if (res.created) usersCreated += 1;

    const existingOpps = await opportunities.where("companyId", "==", res.id).get();
    if (existingOpps.empty) {
      const now = new Date();
      const deadline = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000).toISOString();
      for (const opp of c.opportunities) {
        const oppId = newId();
        await opportunities.doc(oppId).set({
          id: oppId,
          companyId: res.id,
          companyName: c.profileData.companyName,
          title: opp.title,
          description: opp.description,
          type: opp.type,
          workMode: opp.workMode,
          location: opp.location,
          stipend: opp.stipend,
          durationWeeks: opp.durationWeeks,
          requiredSkills: opp.requiredSkills,
          deadline,
          status: opp.status,
          moderationStatus: "approved",
          applicantCount: 0,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
          publishedAt: now.toISOString(),
        });
        opportunitiesCreated += 1;
      }
    }
  }

  console.log(
    JSON.stringify({
      status: "ok",
      usersCreated,
      opportunitiesCreated,
    })
  );
  process.exit(0);
}

seedDev().catch((err) => {
  console.error("seedDev failed:", err.message);
  process.exit(1);
});
