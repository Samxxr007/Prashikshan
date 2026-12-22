import "dotenv/config";
import bcrypt from "bcryptjs";
import { db, users, auditLogs } from "../config/firebase.js";
import { provisionAdminSchema } from "../validation/adminSchemas.js";
import { newId } from "../utils/uuid.js";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : "true";
      args[key] = val;
      if (val !== "true") i += 1;
    }
  }
  return args;
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  const rawInput = {
    name: args.name || process.env.ADMIN_NAME || "Platform Administrator",
    email: args.email || process.env.ADMIN_EMAIL,
    password: args.password || process.env.ADMIN_PASSWORD,
  };

  const parsed = provisionAdminSchema.safeParse(rawInput);
  if (!parsed.success) {
    console.error("Invalid admin provisioning arguments:");
    for (const issue of parsed.error.issues) {
      console.error(`- ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exit(1);
  }

  const { name, email, password } = parsed.data;
  const emailLower = email.toLowerCase();
  const passwordHash = await bcrypt.hash(password, 10);
  const now = new Date().toISOString();

  const existingSnap = await users.where("emailLower", "==", emailLower).limit(1).get();
  let userId;
  let action;

  if (!existingSnap.empty) {
    const existingDoc = existingSnap.docs[0];
    userId = existingDoc.id;
    action = "cli.promote_admin";
    const currentVersion = Number(existingDoc.data().tokenVersion || 0);

    await db.runTransaction(async (tx) => {
      tx.update(users.doc(userId), {
        name,
        role: "admin",
        status: "active",
        passwordHash,
        tokenVersion: currentVersion + 1,
        emailVerified: true,
        updatedAt: now,
      });
      tx.set(auditLogs.doc(newId()), {
        id: newId(),
        actorId: "cli",
        actorRole: "system",
        action,
        targetType: "user",
        targetId: userId,
        metadata: { email },
        ip: null,
        createdAt: now,
      });
    });
  } else {
    userId = newId();
    action = "cli.provision_admin";
    const logId = newId();

    await db.runTransaction(async (tx) => {
      tx.set(users.doc(userId), {
        id: userId,
        email,
        emailLower,
        name,
        passwordHash,
        role: "admin",
        status: "active",
        tokenVersion: 0,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
        lastLoginAt: null,
      });
      tx.set(auditLogs.doc(logId), {
        id: logId,
        actorId: "cli",
        actorRole: "system",
        action,
        targetType: "user",
        targetId: userId,
        metadata: { email },
        ip: null,
        createdAt: now,
      });
    });
  }

  console.log(JSON.stringify({ status: "ok", action, userId, email }));
  process.exit(0);
}

run().catch((err) => {
  console.error("provisionAdmin failed:", err.message);
  process.exit(1);
});
