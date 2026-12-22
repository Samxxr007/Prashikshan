import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

const MAX_OUTBOX_ENTRIES = 200;
const testOutbox = [];

export function sendPasswordReset({ email, resetToken }) {
  if (env.IS_TEST) {
    if (testOutbox.length >= MAX_OUTBOX_ENTRIES) {
      testOutbox.shift();
    }
    testOutbox.push({
      email: String(email).toLowerCase(),
      resetToken,
      createdAt: new Date().toISOString(),
    });
    return;
  }

  logger.info("Password reset email queued", {
    email,
    deliveryMode: "log-only",
  });
}

export function getLatestResetToken(email) {
  if (!env.IS_TEST) return null;
  const target = String(email).toLowerCase();
  for (let i = testOutbox.length - 1; i >= 0; i -= 1) {
    if (testOutbox[i].email === target) {
      return testOutbox[i].resetToken;
    }
  }
  return null;
}

export function clearMailOutbox() {
  testOutbox.length = 0;
}

export default {
  sendPasswordReset,
  getLatestResetToken,
  clearMailOutbox,
};
