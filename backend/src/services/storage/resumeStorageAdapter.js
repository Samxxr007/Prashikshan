import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { env } from "../../config/env.js";
import { admin } from "../../config/firebase.js";
import { AppError } from "../../utils/AppError.js";

export class LocalResumeStorage {
  constructor(baseDir = env.RESUME_STORAGE_DIR) {
    this.baseDir = path.resolve(baseDir);
  }

  resolveSafePath(storageKey) {
    const cleanKey = String(storageKey || "").replace(/^[/\\]+/, "");
    const resolved = path.resolve(this.baseDir, cleanKey);
    if (!resolved.startsWith(this.baseDir + path.sep)) {
      throw AppError.badRequest("Invalid resume storage key", "INVALID_STORAGE_KEY");
    }
    return resolved;
  }

  async put({ key, buffer }) {
    const targetPath = this.resolveSafePath(key);
    await fsp.mkdir(path.dirname(targetPath), { recursive: true });
    await fsp.writeFile(targetPath, buffer);
    return { key };
  }

  async getStream(key) {
    const targetPath = this.resolveSafePath(key);
    try {
      await fsp.access(targetPath, fs.constants.R_OK);
    } catch {
      throw AppError.notFound("Resume file could not be found", "RESUME_FILE_NOT_FOUND");
    }
    return fs.createReadStream(targetPath);
  }

  async delete(key) {
    if (!key) return;
    const targetPath = this.resolveSafePath(key);
    try {
      await fsp.unlink(targetPath);
    } catch (err) {
      if (err && err.code === "ENOENT") return;
      throw err;
    }
  }
}

export class FirebaseResumeStorage {
  constructor(bucketName = env.FIREBASE_STORAGE_BUCKET) {
    this.bucket = bucketName ? admin.storage().bucket(bucketName) : admin.storage().bucket();
  }

  objectPath(key) {
    const cleanKey = String(key || "").replace(/^[/\\]+/, "");
    if (!cleanKey || cleanKey.includes("..")) {
      throw AppError.badRequest("Invalid resume storage key", "INVALID_STORAGE_KEY");
    }
    return `resumes/${cleanKey}`;
  }

  async put({ key, buffer, mimeType }) {
    const file = this.bucket.file(this.objectPath(key));
    await file.save(buffer, {
      resumable: false,
      contentType: mimeType,
      metadata: {
        cacheControl: "private, max-age=0, no-store",
      },
    });
    return { key };
  }

  async getStream(key) {
    const file = this.bucket.file(this.objectPath(key));
    const [exists] = await file.exists();
    if (!exists) {
      throw AppError.notFound("Resume file could not be found", "RESUME_FILE_NOT_FOUND");
    }
    return file.createReadStream();
  }

  async delete(key) {
    if (!key) return;
    const file = this.bucket.file(this.objectPath(key));
    await file.delete({ ignoreNotFound: true });
  }
}

let cachedAdapter = null;

export function getResumeStorageAdapter() {
  if (cachedAdapter) return cachedAdapter;
  if (env.RESUME_STORAGE_DRIVER === "firebase") {
    cachedAdapter = new FirebaseResumeStorage();
  } else {
    cachedAdapter = new LocalResumeStorage();
  }
  return cachedAdapter;
}

export function resetResumeStorageAdapter() {
  cachedAdapter = null;
}

export default {
  LocalResumeStorage,
  FirebaseResumeStorage,
  getResumeStorageAdapter,
  resetResumeStorageAdapter,
};
