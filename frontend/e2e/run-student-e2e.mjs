import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, "..");
const ROOT_DIR = path.resolve(FRONTEND_DIR, "..");
const BACKEND_DIR = path.join(ROOT_DIR, "backend");

const requireFromBackend = createRequire(path.join(BACKEND_DIR, "package.json"));
const admin = requireFromBackend("firebase-admin");
const bcrypt = requireFromBackend("bcryptjs");

const BACKEND_PORT = 5055;
const FRONTEND_PORT = 5173;
const API_URL = `http://127.0.0.1:${BACKEND_PORT}/api`;
const BASE_URL = `http://127.0.0.1:${FRONTEND_PORT}`;

async function waitForHttp(url, timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Retry until ready
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function seedEmulatorFixtures() {
  if (!process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error("FIRESTORE_EMULATOR_HOST must be set (run inside firebase emulators:exec)");
  }

  if (!admin.apps.length) {
    admin.initializeApp({
      projectId: process.env.GCLOUD_PROJECT || "prashikshan-test",
    });
  }
  const db = admin.firestore();

  const cols = [
    "users",
    "sessions",
    "passwordResets",
    "studentProfiles",
    "industryProfiles",
    "opportunities",
    "applications",
    "savedOpportunities",
    "learningRoadmaps",
    "notifications",
  ];
  for (const name of cols) {
    const snap = await db.collection(name).get();
    if (!snap.empty) {
      const batch = db.batch();
      for (const doc of snap.docs) batch.delete(doc.ref);
      await batch.commit();
    }
  }

  const now = new Date();
  const createdAt = now.toISOString();
  const industryId = "11111111-1111-4111-8111-111111111111";
  const openOppId = "22222222-2222-4222-8222-222222222222";
  const secondOppId = "33333333-3333-4333-8333-333333333333";
  const expiredOppId = "44444444-4444-4444-8444-444444444444";

  const passwordHash = await bcrypt.hash("EmployerPass1", 10);
  await db.collection("users").doc(industryId).set({
    id: industryId,
    email: "kaveri.e2e@example.org",
    emailLower: "kaveri.e2e@example.org",
    name: "Meera Nair",
    passwordHash,
    role: "industry",
    status: "active",
    tokenVersion: 0,
    emailVerified: true,
    createdAt,
    updatedAt: createdAt,
    lastLoginAt: null,
  });

  await db.collection("industryProfiles").doc(industryId).set({
    userId: industryId,
    companyName: "Kaveri Cloud Systems",
    industry: "Cloud Infrastructure",
    location: "Bengaluru, India",
    website: "https://kavericloud.example.org",
    bio: "Developer tooling and infrastructure.",
    contactName: "Meera Nair",
    contactEmail: "kaveri.e2e@example.org",
    verificationStatus: "verified",
    verificationNotes: "",
    verifiedBy: null,
    verifiedAt: createdAt,
    createdAt,
    updatedAt: createdAt,
  });

  const openDeadline = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const secondDeadline = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000).toISOString();
  const expiredDeadline = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString();

  await db.collection("opportunities").doc(openOppId).set({
    id: openOppId,
    companyId: industryId,
    companyName: "Kaveri Cloud Systems",
    title: "Frontend Engineering Intern",
    description: "Build accessible React components and design-system workflows.",
    type: "internship",
    workMode: "remote",
    location: "Remote",
    stipend: "INR 25,000/month",
    durationWeeks: 12,
    requiredSkills: ["React", "TypeScript"],
    deadline: openDeadline,
    status: "published",
    moderationStatus: "approved",
    applicantCount: 0,
    createdAt,
    updatedAt: createdAt,
    publishedAt: createdAt,
  });

  await db.collection("opportunities").doc(secondOppId).set({
    id: secondOppId,
    companyId: industryId,
    companyName: "Kaveri Cloud Systems",
    title: "Data Systems Fellow",
    description: "Design deterministic data pipelines and SQL indexes.",
    type: "fellowship",
    workMode: "hybrid",
    location: "Bengaluru",
    stipend: "INR 30,000/month",
    durationWeeks: 10,
    requiredSkills: ["Python", "SQL"],
    deadline: secondDeadline,
    status: "published",
    moderationStatus: "approved",
    applicantCount: 0,
    createdAt: new Date(now.getTime() - 10000).toISOString(),
    updatedAt: createdAt,
    publishedAt: createdAt,
  });

  await db.collection("opportunities").doc(expiredOppId).set({
    id: expiredOppId,
    companyId: industryId,
    companyName: "Kaveri Cloud Systems",
    title: "Legacy Expired Role",
    description: "Historical opportunity whose deadline has already passed.",
    type: "project",
    workMode: "onsite",
    location: "Pune",
    stipend: "INR 15,000/month",
    durationWeeks: 8,
    requiredSkills: ["JavaScript"],
    deadline: expiredDeadline,
    status: "published",
    moderationStatus: "approved",
    applicantCount: 0,
    createdAt: new Date(now.getTime() - 20000).toISOString(),
    updatedAt: createdAt,
    publishedAt: createdAt,
  });

  return { openOppId, expiredOppId };
}

function killTree(child) {
  if (!child || !child.pid || child.killed) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    child.kill("SIGTERM");
  }
}

async function main() {
  const tempResumeDir = await fs.mkdtemp(path.join(os.tmpdir(), "prashikshan-e2e-resumes-"));
  const { openOppId, expiredOppId } = await seedEmulatorFixtures();

  const backendProc = spawn(process.execPath, ["src/server.js"], {
    cwd: BACKEND_DIR,
    env: {
      ...process.env,
      NODE_ENV: "test",
      PORT: String(BACKEND_PORT),
      JWT_SECRET: "prashikshan-e2e-jwt-secret-key-32-chars-min!",
      CORS_ORIGINS: `${BASE_URL},http://localhost:${FRONTEND_PORT}`,
      AUTH_RATE_LIMIT_MAX: "200",
      API_RATE_LIMIT_MAX: "1000",
      RESUME_STORAGE_DRIVER: "local",
      RESUME_STORAGE_DIR: tempResumeDir,
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  backendProc.stdout.resume();
  backendProc.stderr.on("data", (d) => process.stderr.write(`[backend] ${d}`));

  const viteBin = path.join(FRONTEND_DIR, "node_modules", "vite", "bin", "vite.js");
  const frontendProc = spawn(
    process.execPath,
    [viteBin, "--port", String(FRONTEND_PORT), "--host", "127.0.0.1", "--strictPort"],
    {
      cwd: FRONTEND_DIR,
      env: {
        ...process.env,
        VITE_API_URL: API_URL,
      },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    }
  );
  frontendProc.stdout.resume();
  frontendProc.stderr.on("data", (d) => process.stderr.write(`[vite] ${d}`));

  try {
    console.log("[E2E] Waiting for backend & Vite...");
    await waitForHttp(`${API_URL}/health`, 30000);
    await waitForHttp(BASE_URL, 30000);
    console.log("[E2E] Servers ready, starting Playwright...");

    const pwCli = path.join(FRONTEND_DIR, "node_modules", "@playwright", "test", "cli.js");
    const exitCode = await new Promise((resolve) => {
      const testProc = spawn(
        process.execPath,
        [pwCli, "test", "e2e/student-portal.spec.js", "--config=playwright.config.js"],
        {
          cwd: FRONTEND_DIR,
          env: {
            ...process.env,
            E2E_BASE_URL: BASE_URL,
            E2E_API_URL: API_URL,
            E2E_OPEN_OPP_ID: openOppId,
            E2E_EXPIRED_OPP_ID: expiredOppId,
          },
          stdio: ["ignore", "pipe", "pipe"],
        }
      );
      testProc.stdout.on("data", (d) => process.stdout.write(d));
      testProc.stderr.on("data", (d) => process.stderr.write(d));
      testProc.on("close", (code) => {
        console.log(`\n[E2E] Playwright exited with code ${code}`);
        resolve(code ?? 1);
      });
    });

    process.exitCode = exitCode;
  } finally {
    killTree(frontendProc);
    killTree(backendProc);
    await fs.rm(tempResumeDir, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((err) => {
  console.error("E2E runner failed:", err);
  process.exit(1);
});
