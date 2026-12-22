import { z } from "zod";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";

const resourceSchema = z.object({
  title: z.string().trim().min(2).max(120),
  url: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith("https://"), "Only https URLs are allowed"),
  type: z.string().trim().min(2).max(40).default("Resource"),
  free: z.boolean().default(true),
});

const roadmapSchema = z.object({
  skill: z.string().trim().min(1),
  summary: z.string().trim().min(10).max(500),
  prerequisites: z.array(z.string().trim().min(1)).max(10).default([]),
  estimatedHours: z.number().int().positive().max(1000).optional(),
  freeResources: z.array(resourceSchema).min(2).max(10).default([]),
  steps: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        title: z.string().trim().min(2).max(120),
        objective: z.string().trim().min(5).max(300),
        topics: z.array(z.string().trim().min(1)).min(1).max(10),
        exercise: z.string().trim().min(5).max(300).optional(),
        estimatedHours: z.number().positive().max(200).optional(),
        resources: z.array(resourceSchema).max(4).optional().default([]),
        isCompleted: z.boolean().default(false),
      })
    )
    .min(3)
    .max(12),
});

const cache = new Map();
const CACHE_TTL_MS = 1000 * 60 * 30;

function getCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCache(key, value) {
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

export function isAiConfigured() {
  return Boolean(env.AI_PROVIDER !== "null" && env.GROQ_API_KEY);
}

async function callGroqJson(systemPrompt, userPrompt, timeoutMs = 15000) {
  const { default: Groq } = await import("groq-sdk");
  const client = new Groq({ apiKey: env.GROQ_API_KEY });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const completion = await client.chat.completions.create(
      {
        model: process.env.AI_MODEL || "openai/gpt-oss-120b",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.2,
      },
      { signal: controller.signal }
    );
    const content = completion?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("Empty completion response from AI provider");
    }
    return JSON.parse(content);
  } finally {
    clearTimeout(timer);
  }
}

export async function generateStructuredRoadmap(skill) {
  const normalized = String(skill || "").trim();
  if (!normalized || normalized.length < 2) {
    throw AppError.badRequest("Please provide a valid skill name.", "VALIDATION_ERROR");
  }

  if (!isAiConfigured()) {
    throw AppError.serviceUnavailable(
      "AI roadmap generation is currently unavailable because no AI provider key is configured.",
      "AI_UNAVAILABLE"
    );
  }

  const cacheKey = `roadmap:${normalized.toLowerCase()}`;
  const cached = getCache(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const systemPrompt =
    "You are a curriculum designer. Respond ONLY with valid JSON matching the requested schema. Include ONLY well-known, real, free https:// learning resources (official docs, MDN, freeCodeCamp, YouTube channels, open books, university courses).";
  const userPrompt = `Create a focused learning roadmap specifically for "${normalized}". Return JSON with keys:
- skill (string)
- summary (string)
- prerequisites (string[])
- estimatedHours (number)
- freeResources (array of 4-6 real, free resources, each with title (string), url (valid https:// string), type (e.g. "Official Docs", "Free Course", "Video", "Book"), free (true))
- steps (array of 5-7 objects, each with id, title, objective, topics (string[]), exercise (string), estimatedHours (number), resources (array of 1-2 real free https:// resources with title, url, type, free), isCompleted (false)).
Every topic and resource must strictly belong to "${normalized}".`;

  let raw;
  try {
    raw = await callGroqJson(systemPrompt, userPrompt);
  } catch {
    throw AppError.serviceUnavailable(
      "AI roadmap service timed out or returned an error. Please try again later.",
      "AI_PROVIDER_ERROR"
    );
  }

  const sanitizeResources = (arr) =>
    Array.isArray(arr)
      ? arr
          .filter(
            (r) =>
              r &&
              typeof r.title === "string" &&
              r.title.trim() &&
              typeof r.url === "string" &&
              r.url.trim().startsWith("https://")
          )
          .map((r) => ({
            title: r.title.trim(),
            url: r.url.trim(),
            type: typeof r.type === "string" && r.type.trim() ? r.type.trim() : "Resource",
            free: true,
          }))
      : [];

  const normalizedRaw = {
    ...raw,
    skill: typeof raw?.skill === "string" && raw.skill.trim() ? raw.skill.trim() : normalized,
    estimatedHours:
      typeof raw?.estimatedHours === "number" && Number.isFinite(raw.estimatedHours)
        ? Math.max(1, Math.round(raw.estimatedHours))
        : undefined,
    freeResources: sanitizeResources(raw?.freeResources),
    steps: Array.isArray(raw?.steps)
      ? raw.steps.map((s, idx) => ({
          ...s,
          id: s?.id !== undefined && s?.id !== null && String(s.id).trim() ? String(s.id).trim() : `step-${idx + 1}`,
          estimatedHours:
            typeof s?.estimatedHours === "number" && Number.isFinite(s.estimatedHours)
              ? Math.max(0.5, s.estimatedHours)
              : undefined,
          resources: sanitizeResources(s?.resources),
          isCompleted: Boolean(s?.isCompleted),
        }))
      : raw?.steps,
  };

  const parsed = roadmapSchema.safeParse(normalizedRaw);

  if (!parsed.success) {
    throw AppError.serviceUnavailable(
      "AI provider returned an invalid roadmap structure. No fallback content was fabricated.",
      "AI_INVALID_OUTPUT"
    );
  }

  const result = { ...parsed.data, source: "ai", cached: false };
  setCache(cacheKey, result);
  return result;
}

export default {
  isAiConfigured,
  generateStructuredRoadmap,
};
