import admin from "firebase-admin";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

const projectId = env.GCLOUD_PROJECT || env.FIREBASE_PROJECT_ID || "prashikshan-test";

if (!admin.apps.length) {
  const hasServiceAccount =
    Boolean(env.FIREBASE_PROJECT_ID) &&
    Boolean(env.FIREBASE_CLIENT_EMAIL) &&
    Boolean(env.FIREBASE_PRIVATE_KEY);

  if (env.FIRESTORE_EMULATOR_HOST) {
    process.env.FIRESTORE_EMULATOR_HOST = env.FIRESTORE_EMULATOR_HOST;
    process.env.GCLOUD_PROJECT = projectId;
    admin.initializeApp({
      projectId,
      ...(env.FIREBASE_STORAGE_BUCKET ? { storageBucket: env.FIREBASE_STORAGE_BUCKET } : {}),
    });
    logger.info("Firebase Admin initialized for Firestore emulator", {
      projectId,
      emulatorHost: env.FIRESTORE_EMULATOR_HOST,
    });
  } else if (hasServiceAccount) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: env.FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_CLIENT_EMAIL,
        privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      }),
      ...(env.FIREBASE_STORAGE_BUCKET ? { storageBucket: env.FIREBASE_STORAGE_BUCKET } : {}),
    });
    logger.info("Firebase Admin initialized with service account", {
      projectId: env.FIREBASE_PROJECT_ID,
    });
  } else {
    admin.initializeApp({
      projectId,
      ...(env.FIREBASE_STORAGE_BUCKET ? { storageBucket: env.FIREBASE_STORAGE_BUCKET } : {}),
    });
    logger.warn("Firebase Admin initialized with default application credentials", {
      projectId,
    });
  }
}

export const db = admin.firestore();

export const users = db.collection("users");
export const sessions = db.collection("sessions");
export const passwordResets = db.collection("passwordResets");
export const studentProfiles = db.collection("studentProfiles");
export const industryProfiles = db.collection("industryProfiles");
export const opportunities = db.collection("opportunities");
export const applications = db.collection("applications");
export const savedOpportunities = db.collection("savedOpportunities");
export const learningRoadmaps = db.collection("learningRoadmaps");
export const assessments = db.collection("assessments");
export const assessmentAttempts = db.collection("assessmentAttempts");
export const notifications = db.collection("notifications");
export const auditLogs = db.collection("auditLogs");

export { admin };
export default admin;
