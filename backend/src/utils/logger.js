const REDACTED_KEY_PATTERN =
  /password|secret|token|authorization|cookie|private[_-]?key|api[_-]?key|reset[_-]?token|refresh[_-]?token/i;

const BEARER_PATTERN = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi;

export function sanitizeValue(value, keyHint = "", seen = new WeakSet()) {
  if (keyHint && REDACTED_KEY_PATTERN.test(keyHint)) {
    return "[REDACTED]";
  }

  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string") {
    return value.replace(BEARER_PATTERN, "Bearer [REDACTED]");
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: typeof value.message === "string"
        ? value.message.replace(BEARER_PATTERN, "Bearer [REDACTED]")
        : "Error",
      code: value.code,
      statusCode: value.statusCode,
    };
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, "", seen));
  }

  if (typeof value === "object") {
    if (seen.has(value)) {
      return "[Circular]";
    }
    seen.add(value);
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.toLowerCase() === "headers" && v && typeof v === "object") {
        const sanitizedHeaders = {};
        for (const [hk, hv] of Object.entries(v)) {
          sanitizedHeaders[hk] = REDACTED_KEY_PATTERN.test(hk)
            ? "[REDACTED]"
            : sanitizeValue(hv, hk, seen);
        }
        out[k] = sanitizedHeaders;
      } else {
        out[k] = sanitizeValue(v, k, seen);
      }
    }
    return out;
  }

  return String(value);
}

function emit(level, message, meta = {}) {
  if (process.env.NODE_ENV === "test" && process.env.LOG_IN_TEST !== "true") {
    return;
  }

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message: typeof message === "string"
      ? message.replace(BEARER_PATTERN, "Bearer [REDACTED]")
      : String(message),
    ...sanitizeValue(meta),
  };

  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  debug: (message, meta) => emit("debug", message, meta),
  info: (message, meta) => emit("info", message, meta),
  warn: (message, meta) => emit("warn", message, meta),
  error: (message, meta) => emit("error", message, meta),
};

export default logger;
