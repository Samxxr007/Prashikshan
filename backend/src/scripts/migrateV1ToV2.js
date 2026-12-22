import "dotenv/config";
import fsp from "node:fs/promises";
import { db } from "../config/firebase.js";
import { computeProfileCompletion } from "../services/studentProfileService.js";
import { slugify } from "../utils/slugify.js";
import { uuidv5, PRASHIKSHAN_V1_NAMESPACE } from "../utils/uuid.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const LEGACY_DATE_FALLBACK = "2025-01-01T00:00:00.000Z";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function toIsoTimestamp(val, fallback = LEGACY_DATE_FALLBACK) {
  if (typeof val === "string" && !Number.isNaN(Date.parse(val))) {
    return new Date(val).toISOString();
  }
  if (typeof val === "number" && Number.isFinite(val)) {
    return new Date(val).toISOString();
  }
  if (val && typeof val.toDate === "function") {
    return val.toDate().toISOString();
  }
  return fallback;
}

export function deterministicUserId(emailOrId) {
  if (UUID_REGEX.test(emailOrId)) return emailOrId;
  return uuidv5(PRASHIKSHAN_V1_NAMESPACE, `user:${String(emailOrId).trim().toLowerCase()}`);
}

export function deterministicOpportunityId(projectId) {
  if (UUID_REGEX.test(projectId)) return projectId;
  return uuidv5(PRASHIKSHAN_V1_NAMESPACE, `opportunity:${String(projectId).trim()}`);
}

function deterministicCandidateSort(emailLower) {
  return (a, b) => {
    const aExact = a.docId === emailLower ? 0 : 1;
    const bExact = b.docId === emailLower ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;
    return a.docId.localeCompare(b.docId);
  };
}

function mergeNonEmptyObjects(base, overlay) {
  const merged = { ...base };
  for (const [key, val] of Object.entries(overlay)) {
    if (val === undefined || val === null || val === "") {
      if (merged[key] === undefined) merged[key] = val;
      continue;
    }
    if (Array.isArray(val) && val.length === 0 && Array.isArray(merged[key]) && merged[key].length > 0) {
      continue;
    }
    merged[key] = val;
  }
  return merged;
}

function deduplicateVerifiedSkills(existingVerified = [], legacySkills = [], fallbackTimestamp = LEGACY_DATE_FALLBACK) {
  const map = new Map();

  for (const entry of existingVerified) {
    if (!entry || !entry.skill) continue;
    const key = `${slugify(entry.skill)}::${entry.verificationStatus || "platform_assessed"}`;
    const prev = map.get(key);
    if (!prev || Number(entry.percentage || 0) >= Number(prev.percentage || 0)) {
      map.set(key, entry);
    }
  }

  for (const item of legacySkills) {
    if (!item || !item.skill) continue;
    const skillName = String(item.skill).trim();
    const key = `${slugify(skillName)}::unverified_legacy`;
    const candidate = {
      skill: skillName || "Unknown",
      attemptId: null,
      score: Number(item.score || 0),
      maxScore: 100,
      percentage: Number(item.score || 0),
      threshold: 80,
      verifiedAt: toIsoTimestamp(item.date, fallbackTimestamp),
      version: "v1-legacy",
      verificationStatus: "unverified_legacy",
    };
    const prev = map.get(key);
    if (!prev || candidate.percentage > Number(prev.percentage || 0)) {
      map.set(key, candidate);
    }
  }

  return Array.from(map.values());
}

export function buildMigrationPlan({
  rawUsers = [],
  rawStudents = [],
  rawIndustries = [],
  rawProjects = [],
  rawRoadmaps = [],
  now = new Date().toISOString(),
}) {
  const summary = {
    usersProcessed: 0,
    usersMigrated: 0,
    seededLegacyUsersFlagged: 0,
    adminsFlaggedForReview: 0,
    studentProfilesMigrated: 0,
    prashikshanInstituteFlagged: 0,
    unverifiedLegacySkillsCount: 0,
    industryProfilesMigrated: 0,
    industryLegacyMetricsArchived: 0,
    opportunitiesMigrated: 0,
    roadmapsMigrated: 0,
    warnings: [],
  };

  const operations = [];

  // 1. Users (skip already-migrated schemaVersion === 2 target docs; merge case-collisions deterministically)
  const userBuckets = new Map();
  const seenSeededUserIds = new Set();
  const seenAdminUserIds = new Set();

  for (const doc of rawUsers) {
    const data = doc.data || {};
    const email = String(data.email || doc.id).trim();
    const emailLower = email.toLowerCase();
    const targetId = deterministicUserId(UUID_REGEX.test(doc.id) ? doc.id : emailLower);

    if (data.schemaVersion === 2 && doc.id === targetId) {
      continue;
    }

    summary.usersProcessed += 1;

    const isSeededLegacy = emailLower.endsWith("@test.com") || Boolean(data.isSeededLegacy);
    const isAdmin = data.role === "admin";

    if (isSeededLegacy && !seenSeededUserIds.has(targetId)) {
      seenSeededUserIds.add(targetId);
      summary.seededLegacyUsersFlagged += 1;
    }
    if (isAdmin && !seenAdminUserIds.has(targetId)) {
      seenAdminUserIds.add(targetId);
      summary.adminsFlaggedForReview += 1;
    }

    const migratedUser = {
      id: targetId,
      schemaVersion: 2,
      email,
      emailLower,
      name: data.name || email.split("@")[0],
      passwordHash: data.passwordHash || data.password || "",
      role: data.role || "student",
      status: data.status || "active",
      tokenVersion: Number(data.tokenVersion || 0),
      emailVerified: Boolean(data.emailVerified),
      ...(isSeededLegacy ? { isSeededLegacy: true } : {}),
      ...(isAdmin ? { adminAuditStatus: data.adminAuditStatus || "requires_review" } : {}),
      legacyDocId: doc.id !== targetId ? doc.id : undefined,
      createdAt: toIsoTimestamp(data.createdAt, LEGACY_DATE_FALLBACK),
      updatedAt: now,
      lastLoginAt: data.lastLoginAt ? toIsoTimestamp(data.lastLoginAt, LEGACY_DATE_FALLBACK) : null,
    };

    if (!migratedUser.passwordHash) {
      summary.warnings.push(`User ${doc.id} has no passwordHash/password`);
    }

    summary.usersMigrated += 1;
    const bucket = userBuckets.get(targetId) || { emailLower, candidates: [] };
    bucket.candidates.push({ docId: doc.id, data: migratedUser });
    userBuckets.set(targetId, bucket);
  }

  for (const [targetId, bucket] of userBuckets.entries()) {
    const sorted = [...bucket.candidates].sort(deterministicCandidateSort(bucket.emailLower));
    if (sorted.length > 1) {
      summary.warnings.push(
        `Case-collision in users for "${bucket.emailLower}" (targetId=${targetId}): merged docs [${sorted
          .map((c) => c.docId)
          .join(", ")}]`
      );
    }
    // Merge deterministically from secondary to primary so primary (exact lowercase / lowest docId) wins ties
    let merged = sorted[sorted.length - 1].data;
    for (let i = sorted.length - 2; i >= 0; i -= 1) {
      merged = mergeNonEmptyObjects(merged, sorted[i].data);
    }
    operations.push({ collection: "users", docId: targetId, data: merged });
  }

  // 2. Student Profiles
  const studentBuckets = new Map();
  const seenLegacyCollegeIds = new Set();

  for (const doc of rawStudents) {
    const data = doc.data || {};
    const email = String(data.email || doc.id).trim();
    const emailLower = email.toLowerCase();
    const targetId = deterministicUserId(UUID_REGEX.test(doc.id) ? doc.id : emailLower);

    if (data.schemaVersion === 2 && doc.id === targetId) {
      continue;
    }

    const legacyCollege = data.college === "Prashikshan Institute";
    if (legacyCollege && !seenLegacyCollegeIds.has(targetId)) {
      seenLegacyCollegeIds.add(targetId);
      summary.prashikshanInstituteFlagged += 1;
    }

    const legacySkills = Array.isArray(data.masteredSkills) ? data.masteredSkills : [];
    const existingVerified = Array.isArray(data.verifiedSkills) ? data.verifiedSkills : [];
    const migratedVerified = deduplicateVerifiedSkills(existingVerified, legacySkills, LEGACY_DATE_FALLBACK);

    summary.unverifiedLegacySkillsCount += legacySkills.length;

    const profile = {
      userId: targetId,
      schemaVersion: 2,
      name: data.name || email.split("@")[0],
      email,
      college: data.college || "",
      ...(legacyCollege ? { legacyDefaultCollege: true } : {}),
      course: data.course === "Not Specified" ? "" : data.course || "",
      semester: data.semester ? String(data.semester) : "",
      graduationYear: data.graduationYear ?? null,
      bio: data.bio || "",
      skills: Array.isArray(data.skills) ? data.skills : [],
      verifiedSkills: migratedVerified,
      resume: data.resume || null,
      privacy: data.privacy || {
        profileVisibility: "employers",
        showEmailToIndustry: false,
        showResumeToApplicantsOnly: true,
      },
      createdAt: toIsoTimestamp(data.createdAt, LEGACY_DATE_FALLBACK),
      updatedAt: now,
    };
    profile.profileCompletion = computeProfileCompletion(profile);

    summary.studentProfilesMigrated += 1;
    const bucket = studentBuckets.get(targetId) || { emailLower, candidates: [] };
    bucket.candidates.push({ docId: doc.id, data: profile });
    studentBuckets.set(targetId, bucket);
  }

  for (const [targetId, bucket] of studentBuckets.entries()) {
    const sorted = [...bucket.candidates].sort(deterministicCandidateSort(bucket.emailLower));
    if (sorted.length > 1) {
      summary.warnings.push(
        `Case-collision in studentProfiles for "${bucket.emailLower}" (targetId=${targetId}): merged docs [${sorted
          .map((c) => c.docId)
          .join(", ")}]`
      );
    }
    let merged = sorted[sorted.length - 1].data;
    for (let i = sorted.length - 2; i >= 0; i -= 1) {
      merged = mergeNonEmptyObjects(merged, sorted[i].data);
    }
    merged.profileCompletion = computeProfileCompletion(merged);
    operations.push({ collection: "studentProfiles", docId: targetId, data: merged });
  }

  // 3. Industry Profiles
  const industryBuckets = new Map();
  const seenIndustryLegacyMetricIds = new Set();

  for (const doc of rawIndustries) {
    const data = doc.data || {};
    const email = String(data.email || doc.id).trim();
    const emailLower = email.toLowerCase();
    const targetId = deterministicUserId(UUID_REGEX.test(doc.id) ? doc.id : emailLower);

    if (data.schemaVersion === 2 && doc.id === targetId) {
      continue;
    }

    const hasLegacyMetrics = data.rating !== undefined || data.internships !== undefined;
    if (hasLegacyMetrics && !seenIndustryLegacyMetricIds.has(targetId)) {
      seenIndustryLegacyMetricIds.add(targetId);
      summary.industryLegacyMetricsArchived += 1;
    }

    const profile = {
      userId: targetId,
      schemaVersion: 2,
      companyName: data.companyName || data.company || data.name || "Unknown Company",
      industry: data.industry || "",
      location: data.location || "",
      website: data.website || "",
      bio: data.bio || "",
      contactName: data.contactName || data.name || "",
      contactEmail: data.contactEmail || email,
      verificationStatus: data.verificationStatus || "pending",
      verificationNotes: data.verificationNotes || "",
      verifiedBy: data.verifiedBy || null,
      verifiedAt: data.verifiedAt || null,
      ...(hasLegacyMetrics
        ? {
            legacyMetadata: {
              ...(data.rating !== undefined ? { legacyRating: data.rating } : {}),
              ...(data.internships !== undefined ? { legacyInternships: data.internships } : {}),
            },
          }
        : {}),
      createdAt: toIsoTimestamp(data.createdAt, LEGACY_DATE_FALLBACK),
      updatedAt: now,
    };

    summary.industryProfilesMigrated += 1;
    const bucket = industryBuckets.get(targetId) || { emailLower, candidates: [] };
    bucket.candidates.push({ docId: doc.id, data: profile });
    industryBuckets.set(targetId, bucket);
  }

  for (const [targetId, bucket] of industryBuckets.entries()) {
    const sorted = [...bucket.candidates].sort(deterministicCandidateSort(bucket.emailLower));
    if (sorted.length > 1) {
      summary.warnings.push(
        `Case-collision in industryProfiles for "${bucket.emailLower}" (targetId=${targetId}): merged docs [${sorted
          .map((c) => c.docId)
          .join(", ")}]`
      );
    }
    let merged = sorted[sorted.length - 1].data;
    for (let i = sorted.length - 2; i >= 0; i -= 1) {
      merged = mergeNonEmptyObjects(merged, sorted[i].data);
    }
    operations.push({ collection: "industryProfiles", docId: targetId, data: merged });
  }

  // 4. Projects -> Opportunities
  for (const doc of rawProjects) {
    const data = doc.data || {};
    const targetId = deterministicOpportunityId(doc.id);
    const postedBy = String(data.postedBy || "").trim().toLowerCase();
    const companyId = data.companyId || (postedBy ? deterministicUserId(postedBy) : "unknown");
    const status = data.status === "Open" ? "published" : "closed";
    const createdAtIso = toIsoTimestamp(data.createdAt, LEGACY_DATE_FALLBACK);
    const deterministicDeadline = data.deadline
      ? toIsoTimestamp(data.deadline, LEGACY_DATE_FALLBACK)
      : new Date(Date.parse(createdAtIso) + THIRTY_DAYS_MS).toISOString();

    const opp = {
      id: targetId,
      schemaVersion: 2,
      companyId,
      companyName: data.companyName || data.company || "Partner Organization",
      title: data.title || "Untitled Opportunity",
      description: data.description || "",
      type: data.type || "project",
      workMode: data.workMode || "remote",
      location: data.location || "",
      stipend: data.stipend || "",
      durationWeeks: Number(data.durationWeeks || 8),
      requiredSkills: Array.isArray(data.requiredSkills) ? data.requiredSkills : [],
      deadline: deterministicDeadline,
      status,
      moderationStatus: data.moderationStatus || "approved",
      applicantCount: Number(data.applicantCount || 0),
      legacyProjectId: doc.id,
      ...(data.applicants !== undefined
        ? { legacyMetadata: { legacyFakeApplicantsCount: data.applicants } }
        : {}),
      createdAt: createdAtIso,
      updatedAt: now,
      publishedAt: status === "published" ? createdAtIso : null,
    };

    summary.opportunitiesMigrated += 1;
    operations.push({ collection: "opportunities", docId: targetId, data: opp });
  }

  // 5. Roadmaps -> LearningRoadmaps
  for (const doc of rawRoadmaps) {
    const data = doc.data || {};
    const email = String(data.email || doc.id.split("_")[0] || "").trim().toLowerCase();
    const userId = data.userId || deterministicUserId(email);
    const skill = data.skill || "general";
    const skillSlug = slugify(skill) || "general";
    const targetId = `${userId}__${skillSlug}`;
    const steps = Array.isArray(data.steps) ? data.steps : [];
    const completed = steps.filter((s) => Boolean(s?.isCompleted)).length;
    const progressPercent = steps.length > 0 ? Math.round((completed / steps.length) * 100) : 0;

    const roadmap = {
      userId,
      schemaVersion: 2,
      skill,
      skillSlug,
      provider: data.provider || "legacy",
      model: data.model || "unknown",
      steps,
      progressPercent,
      createdAt: toIsoTimestamp(data.createdAt || data.lastUpdated, LEGACY_DATE_FALLBACK),
      updatedAt: toIsoTimestamp(data.lastUpdated, LEGACY_DATE_FALLBACK),
    };

    summary.roadmapsMigrated += 1;
    operations.push({ collection: "learningRoadmaps", docId: targetId, data: roadmap });
  }

  return { summary, operations };
}

function formatMarkdownReport(mode, summary) {
  return [
    `# Prashikshan v1 -> v2 Migration Report (${mode})`,
    "",
    `- Users processed: ${summary.usersProcessed}`,
    `- Users migrated: ${summary.usersMigrated}`,
    `- Seeded legacy (@test.com) users flagged: ${summary.seededLegacyUsersFlagged}`,
    `- Existing admins flagged for review: ${summary.adminsFlaggedForReview}`,
    `- Student profiles migrated: ${summary.studentProfilesMigrated}`,
    `- "Prashikshan Institute" colleges flagged: ${summary.prashikshanInstituteFlagged}`,
    `- Historical masteredSkills marked \`unverified_legacy\`: ${summary.unverifiedLegacySkillsCount}`,
    `- Industry profiles migrated: ${summary.industryProfilesMigrated}`,
    `- Industry fabricated rating/internships archived: ${summary.industryLegacyMetricsArchived}`,
    `- Projects migrated to opportunities: ${summary.opportunitiesMigrated}`,
    `- Roadmaps migrated to learningRoadmaps: ${summary.roadmapsMigrated}`,
    `- Warnings: ${summary.warnings.length}`,
  ].join("\n");
}

async function runCli() {
  const apply = process.argv.includes("--apply");
  const mode = apply ? "APPLY" : "DRY-RUN";
  const outIdx = process.argv.indexOf("--out");
  const outPath = outIdx !== -1 ? process.argv[outIdx + 1] : null;

  const [usersSnap, studentsSnap, industriesSnap, projectsSnap, roadmapsSnap] = await Promise.all([
    db.collection("users").get(),
    db.collection("studentProfiles").get(),
    db.collection("industryProfiles").get(),
    db.collection("projects").get(),
    db.collection("roadmaps").get(),
  ]);

  const plan = buildMigrationPlan({
    rawUsers: usersSnap.docs.map((d) => ({ id: d.id, data: d.data() })),
    rawStudents: studentsSnap.docs.map((d) => ({ id: d.id, data: d.data() })),
    rawIndustries: industriesSnap.docs.map((d) => ({ id: d.id, data: d.data() })),
    rawProjects: projectsSnap.docs.map((d) => ({ id: d.id, data: d.data() })),
    rawRoadmaps: roadmapsSnap.docs.map((d) => ({ id: d.id, data: d.data() })),
  });

  if (apply) {
    const CHUNK = 400;
    for (let i = 0; i < plan.operations.length; i += CHUNK) {
      const batch = db.batch();
      const slice = plan.operations.slice(i, i + CHUNK);
      for (const op of slice) {
        const cleanData = Object.fromEntries(
          Object.entries(op.data).filter(([, v]) => v !== undefined)
        );
        batch.set(db.collection(op.collection).doc(op.docId), cleanData, { merge: true });
      }
      await batch.commit();
    }
  }

  const markdown = formatMarkdownReport(mode, plan.summary);
  const output = { mode, summary: plan.summary, markdown };

  if (outPath) {
    await fsp.writeFile(outPath, JSON.stringify(output, null, 2), "utf8");
  }

  console.log(JSON.stringify(output, null, 2));
  process.exit(0);
}

const isMain = process.argv[1] && process.argv[1].endsWith("migrateV1ToV2.js");
if (isMain) {
  runCli().catch((err) => {
    console.error("migrateV1ToV2 failed:", err.message);
    process.exit(1);
  });
}
