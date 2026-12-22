import { z } from "zod";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";

const roadmapSchema = z.object({
  skill: z.string().trim().min(1),
  summary: z.string().trim().min(10).max(500),
  prerequisites: z.array(z.string().trim().min(1)).max(10).default([]),
  estimatedHours: z.number().int().positive().max(1000).optional(),
  steps: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        title: z.string().trim().min(2).max(120),
        objective: z.string().trim().min(5).max(300),
        topics: z.array(z.string().trim().min(1)).min(1).max(10),
        exercise: z.string().trim().min(5).max(300).optional(),
        estimatedHours: z.number().positive().max(200).optional(),
        isCompleted: z.boolean().default(false),
      })
    )
    .min(3)
    .max(12),
});

const CURATED_FREE_RESOURCES = {
  "node.js": [
    { title: "Node.js Official Learn Guide", url: "https://nodejs.org/en/learn", type: "Official Docs", free: true },
    { title: "MDN Server-Side Express/Node Guide", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/Express_Nodejs", type: "Tutorial", free: true },
    { title: "Node.js API Reference", url: "https://nodejs.org/api/", type: "Reference", free: true },
  ],
  javascript: [
    { title: "MDN JavaScript Guide", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide", type: "Official Docs", free: true },
    { title: "The Modern JavaScript Tutorial", url: "https://javascript.info/", type: "Interactive Book", free: true },
    { title: "freeCodeCamp JavaScript Curriculum", url: "https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/", type: "Free Course", free: true },
  ],
  react: [
    { title: "React Official Documentation (Learn)", url: "https://react.dev/learn", type: "Official Docs", free: true },
    { title: "MDN React Tutorial", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Frameworks_libraries/React_getting_started", type: "Tutorial", free: true },
    { title: "Full Stack Open — React & TypeScript", url: "https://fullstackopen.com/en/", type: "Free Course", free: true },
  ],
  python: [
    { title: "Official Python Tutorial", url: "https://docs.python.org/3/tutorial/", type: "Official Docs", free: true },
    { title: "Real Python Free Tutorials", url: "https://realpython.com/", type: "Articles", free: true },
    { title: "CS50's Introduction to Programming with Python", url: "https://cs50.harvard.edu/python/", type: "Free Course", free: true },
  ],
  sql: [
    { title: "PostgreSQL Official Tutorial", url: "https://www.postgresql.org/docs/current/tutorial.html", type: "Official Docs", free: true },
    { title: "SQLBolt Interactive Lessons", url: "https://sqlbolt.com/", type: "Interactive", free: true },
    { title: "Select Star SQL", url: "https://selectstarsql.com/", type: "Interactive Book", free: true },
  ],
  typescript: [
    { title: "The TypeScript Handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html", type: "Official Docs", free: true },
    { title: "Total TypeScript Beginners Tutorial", url: "https://www.totaltypescript.com/tutorials/beginners-typescript", type: "Free Course", free: true },
  ],
  git: [
    { title: "Pro Git Book (Free)", url: "https://git-scm.com/book/en/v2", type: "Free Book", free: true },
    { title: "Learn Git Branching", url: "https://learngitbranching.js.org/", type: "Interactive", free: true },
  ],
  docker: [
    { title: "Docker Official Get Started Guide", url: "https://docs.docker.com/get-started/", type: "Official Docs", free: true },
    { title: "Play with Docker Classroom", url: "https://training.play-with-docker.com/", type: "Interactive Labs", free: true },
  ],
};

export function getCuratedFreeResources(skill) {
  const key = String(skill || "").trim().toLowerCase();
  for (const [slug, resources] of Object.entries(CURATED_FREE_RESOURCES)) {
    if (key === slug || key.includes(slug) || slug.includes(key)) {
      return resources;
    }
  }
  const q = encodeURIComponent(String(skill || "").trim());
  return [
    { title: `Search ${skill} on MDN Web Docs`, url: `https://developer.mozilla.org/en-US/search?q=${q}`, type: "Documentation", free: true },
    { title: `Search ${skill} on freeCodeCamp`, url: `https://www.freecodecamp.org/news/search/?query=${q}`, type: "Free Tutorials", free: true },
    { title: `Search ${skill} Roadmap on roadmap.sh`, url: `https://roadmap.sh/roadmaps`, type: "Roadmap Guide", free: true },
  ];
}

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
    "You are a curriculum designer. Respond ONLY with valid JSON matching the requested schema. Do not include invented external URLs.";
  const userPrompt = `Create a focused learning roadmap specifically for "${normalized}". Return JSON with keys:
- skill (string)
- summary (string)
- prerequisites (string[])
- estimatedHours (number)
- steps (array of 5-7 objects, each with id, title, objective, topics (string[]), exercise (string), estimatedHours (number), isCompleted (false)).
Every topic must strictly belong to "${normalized}".`;

  let raw;
  try {
    raw = await callGroqJson(systemPrompt, userPrompt);
  } catch {
    throw AppError.serviceUnavailable(
      "AI roadmap service timed out or returned an error. Please try again later.",
      "AI_PROVIDER_ERROR"
    );
  }

  const normalizedRaw = {
    ...raw,
    skill: typeof raw?.skill === "string" && raw.skill.trim() ? raw.skill.trim() : normalized,
    estimatedHours:
      typeof raw?.estimatedHours === "number" && Number.isFinite(raw.estimatedHours)
        ? Math.max(1, Math.round(raw.estimatedHours))
        : undefined,
    steps: Array.isArray(raw?.steps)
      ? raw.steps.map((s, idx) => ({
          ...s,
          id: s?.id !== undefined && s?.id !== null && String(s.id).trim() ? String(s.id).trim() : `step-${idx + 1}`,
          estimatedHours:
            typeof s?.estimatedHours === "number" && Number.isFinite(s.estimatedHours)
              ? Math.max(0.5, s.estimatedHours)
              : undefined,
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

  const freeResources = getCuratedFreeResources(normalized);
  const result = { ...parsed.data, freeResources, source: "ai", cached: false };
  setCache(cacheKey, result);
  return result;
}

export default {
  isAiConfigured,
  generateStructuredRoadmap,
};
