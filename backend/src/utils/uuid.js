import crypto from "node:crypto";

// Fixed DNS-style UUIDv5 namespace for deterministic Prashikshan v1 -> v2 ID migration
export const PRASHIKSHAN_V1_NAMESPACE = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

export function newId() {
  return crypto.randomUUID();
}

function uuidToBytes(uuid) {
  const hex = uuid.replace(/-/g, "");
  if (!/^[0-9a-fA-F]{32}$/.test(hex)) {
    throw new Error(`Invalid UUID namespace: ${uuid}`);
  }
  return Buffer.from(hex, "hex");
}

function bytesToUuid(buf) {
  const hex = buf.toString("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join("-");
}

export function uuidv5(namespace, name) {
  const nsBytes = uuidToBytes(namespace);
  const nameBytes = Buffer.from(String(name), "utf8");
  const hash = crypto.createHash("sha1").update(nsBytes).update(nameBytes).digest();

  const bytes = Buffer.from(hash.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x50; // Version 5
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variant RFC 4122

  return bytesToUuid(bytes);
}

export default { newId, uuidv5, PRASHIKSHAN_V1_NAMESPACE };
