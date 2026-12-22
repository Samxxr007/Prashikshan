import { db, studentProfiles } from "../config/firebase.js";
import { AppError } from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";
import { newId } from "../utils/uuid.js";

const PASS_THRESHOLD_PERCENT = 70;
const ASSESSMENT_VERSION = "v2.1";
const attemptsCollection = db.collection("assessmentAttempts");

// Server-side curated question bank with server-only answer keys.
// Correct option indices are NEVER sent to clients before submission.
const QUESTION_BANK = {
  javascript: {
    skill: "JavaScript",
    version: ASSESSMENT_VERSION,
    questions: [
      {
        id: "js-1",
        prompt: "Which statement accurately describes `const` in JavaScript?",
        options: [
          "Objects declared with `const` are deeply immutable.",
          "The variable binding cannot be reassigned, though object properties may still mutate.",
          "`const` is hoisted to the top of the function with value `undefined`.",
          "`const` creates a global property on `window`.",
        ],
        correctIndex: 1,
        explanation: "`const` prevents reassigning the binding; object contents remain mutable unless frozen.",
      },
      {
        id: "js-2",
        prompt: "What does `Array.prototype.map()` always return?",
        options: [
          "The original mutated array.",
          "A single accumulated value.",
          "A new array of the same length containing transformed elements.",
          "A boolean indicating whether every element matched.",
        ],
        correctIndex: 2,
        explanation: "`map()` is non-mutating and produces a new array of identical length.",
      },
      {
        id: "js-3",
        prompt: "Which HTTP status code best indicates a duplicate resource conflict?",
        options: ["400 Bad Request", "401 Unauthorized", "404 Not Found", "409 Conflict"],
        correctIndex: 3,
        explanation: "`409 Conflict` indicates the request conflicts with current resource state.",
      },
      {
        id: "js-4",
        prompt: "How do you safely handle a rejected Promise inside an `async` function?",
        options: [
          "Use a `try { await ... } catch (err) { ... }` block.",
          "Pass a second callback to `await`.",
          "Call `Promise.sync()`.",
          "Wrap the function declaration in `if (err)`.",
        ],
        correctIndex: 0,
        explanation: "Rejected awaited promises throw inside `async` functions and are caught by `try/catch`.",
      },
    ],
  },
  react: {
    skill: "React",
    version: ASSESSMENT_VERSION,
    questions: [
      {
        id: "react-1",
        prompt: "Why should list items in React have stable, unique `key` props?",
        options: [
          "Keys automatically sort the rendered array.",
          "Keys help React reconcile which items changed, were added, or removed.",
          "Keys are required by CSS Grid.",
          "Keys persist component state to localStorage.",
        ],
        correctIndex: 1,
        explanation: "Stable keys prevent unnecessary remounts and state mix-ups during reconciliation.",
      },
      {
        id: "react-2",
        prompt: "When does a `useEffect` cleanup function execute?",
        options: [
          "Only on application crash.",
          "Before the effect re-runs and when the component unmounts.",
          "Immediately after the first render before the effect body.",
          "Only in production builds.",
        ],
        correctIndex: 1,
        explanation: "React runs cleanup before re-executing the effect and on unmount.",
      },
      {
        id: "react-3",
        prompt: "What happens if you mutate a React state array directly (e.g., `items.push(x)`)?",
        options: [
          "React immediately re-renders the changed item.",
          "React may skip re-rendering because the object reference did not change.",
          "JavaScript throws a SyntaxError.",
          "The array is automatically deep-cloned.",
        ],
        correctIndex: 1,
        explanation: "React uses reference equality (`Object.is`) to detect state updates.",
      },
      {
        id: "react-4",
        prompt: "Which attribute makes an icon-only `<button>` accessible to screen readers?",
        options: ["data-icon", "title-only", "aria-label", "tabIndex={-1}"],
        correctIndex: 2,
        explanation: "`aria-label` provides an accessible name when no visible text is present.",
      },
    ],
  },
  python: {
    skill: "Python",
    version: ASSESSMENT_VERSION,
    questions: [
      {
        id: "py-1",
        prompt: "Which built-in Python type is immutable?",
        options: ["list", "dict", "set", "tuple"],
        correctIndex: 3,
        explanation: "Tuples cannot be modified after creation, unlike lists, dicts, and sets.",
      },
      {
        id: "py-2",
        prompt: "What is the main risk of using a mutable default argument like `def add(x, items=[]):`?",
        options: [
          "It causes a syntax error in Python 3.",
          "The same list instance is shared across function calls.",
          "It disables garbage collection.",
          "It forces synchronous execution.",
        ],
        correctIndex: 1,
        explanation: "Default arguments are evaluated once at function definition time.",
      },
      {
        id: "py-3",
        prompt: "Which context manager syntax ensures a file is closed even if an exception occurs?",
        options: [
          "`with open(path) as f:`",
          "`open(path).close_on_exit()`",
          "`for f in open(path):`",
          "`import open(path)`",
        ],
        correctIndex: 0,
        explanation: "The `with` statement calls `__exit__` reliably even on errors.",
      },
      {
        id: "py-4",
        prompt: "What does `dict.get('k', default)` do when `'k'` is missing?",
        options: [
          "Raises `KeyError`.",
          "Returns `default` without raising an exception.",
          "Deletes the dictionary.",
          "Inserts `'k': None`.",
        ],
        correctIndex: 1,
        explanation: "`get()` safely returns the fallback value when the key does not exist.",
      },
    ],
  },
  sql: {
    skill: "SQL",
    version: ASSESSMENT_VERSION,
    questions: [
      {
        id: "sql-1",
        prompt: "Why should queries use parameterized statements instead of string concatenation?",
        options: [
          "They always skip indexing.",
          "They prevent SQL injection by separating code from user data.",
          "They remove the need for database backups.",
          "They convert relational tables into JSON.",
        ],
        correctIndex: 1,
        explanation: "Parameterization ensures untrusted input is never parsed as SQL syntax.",
      },
      {
        id: "sql-2",
        prompt: "Which SQL clause filters grouped aggregate results (like `COUNT(*) > 5`)?",
        options: ["WHERE", "ORDER BY", "HAVING", "LIMIT"],
        correctIndex: 2,
        explanation: "`HAVING` filters after `GROUP BY` aggregation; `WHERE` filters individual rows before grouping.",
      },
      {
        id: "sql-3",
        prompt: "What does a `LEFT JOIN` return?",
        options: [
          "Only rows that match in both tables.",
          "All rows from the left table and matching rows from the right (NULL where unmatched).",
          "Only unmatched rows from the right table.",
          "A Cartesian product of both tables.",
        ],
        correctIndex: 1,
        explanation: "`LEFT JOIN` preserves every row from the left table.",
      },
      {
        id: "sql-4",
        prompt: "What property of ACID transactions ensures all steps succeed together or none persist?",
        options: ["Atomicity", "Isolation", "Durability", "Normalization"],
        correctIndex: 0,
        explanation: "Atomicity guarantees all-or-nothing execution.",
      },
    ],
  },
};

export function listCatalog() {
  return Object.entries(QUESTION_BANK).map(([slug, entry]) => ({
    slug,
    skill: entry.skill,
    version: entry.version,
    questionCount: entry.questions.length,
    passThresholdPercent: PASS_THRESHOLD_PERCENT,
  }));
}

export async function startAssessment({ userId, skill }) {
  const key = slugify(skill || "");
  const bank = QUESTION_BANK[key];
  if (!bank) {
    throw AppError.badRequest(
      `No server-graded assessment is available for "${skill}". Choose from: ${Object.values(
        QUESTION_BANK
      )
        .map((b) => b.skill)
        .join(", ")}.`,
      "ASSESSMENT_UNAVAILABLE"
    );
  }

  const attemptId = newId();
  const now = new Date().toISOString();

  // Store attempt on server with no client-accessible answer keys
  await attemptsCollection.doc(attemptId).set({
    id: attemptId,
    userId,
    skillSlug: key,
    skill: bank.skill,
    assessmentVersion: bank.version,
    questionIds: bank.questions.map((q) => q.id),
    questionCount: bank.questions.length,
    passThresholdPercent: PASS_THRESHOLD_PERCENT,
    status: "in_progress",
    scorePercent: null,
    passed: false,
    createdAt: now,
    submittedAt: null,
  });

  return {
    attemptId,
    skill: bank.skill,
    assessmentVersion: bank.version,
    passThresholdPercent: PASS_THRESHOLD_PERCENT,
    // Answer keys intentionally omitted!
    questions: bank.questions.map(({ id, prompt, options }) => ({
      id,
      prompt,
      options,
    })),
  };
}

export async function submitAssessment({ userId, attemptId, answers }) {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
    throw AppError.badRequest("Answers map is required.", "VALIDATION_ERROR");
  }

  const attemptRef = attemptsCollection.doc(attemptId);
  const attemptSnap = await attemptRef.get();
  if (!attemptSnap.exists) {
    throw AppError.notFound("Assessment attempt not found.", "ATTEMPT_NOT_FOUND");
  }

  const attempt = attemptSnap.data();
  if (attempt.userId !== userId) {
    throw AppError.forbidden("You cannot submit another student's assessment.", "FORBIDDEN");
  }
  if (attempt.status !== "in_progress") {
    throw AppError.conflict("This assessment attempt has already been submitted.", "ALREADY_SUBMITTED");
  }

  const bank = QUESTION_BANK[attempt.skillSlug];
  if (!bank) {
    throw AppError.internal("Assessment definition not found.");
  }

  let correctCount = 0;
  const feedback = bank.questions.map((q) => {
    const selectedRaw = answers[q.id];
    const selectedIndex = Number.isInteger(selectedRaw) ? selectedRaw : -1;
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) correctCount += 1;
    return {
      questionId: q.id,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const totalQuestions = bank.questions.length;
  const scorePercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const passed = scorePercent >= PASS_THRESHOLD_PERCENT;
  const now = new Date().toISOString();

  await attemptRef.update({
    status: "completed",
    correctCount,
    scorePercent,
    passed,
    submittedAt: now,
  });

  // Update platform-assessed skill on student profile ONLY from server-computed result
  if (passed) {
    const profileRef = studentProfiles.doc(userId);
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(profileRef);
      const existing = snap.exists ? snap.data().verifiedSkills || [] : [];
      const filtered = existing.filter(
        (item) => slugify(typeof item === "string" ? item : item?.skill || "") !== attempt.skillSlug
      );
      filtered.push({
        skill: bank.skill,
        source: "platform_assessed",
        assessmentVersion: bank.version,
        scorePercent,
        assessedAt: now,
      });
      tx.set(profileRef, { verifiedSkills: filtered, updatedAt: now }, { merge: true });
    });
  }

  return {
    attemptId,
    skill: bank.skill,
    assessmentVersion: bank.version,
    label: passed ? "Platform-assessed skill" : "Not yet passed",
    correctCount,
    totalQuestions,
    scorePercent,
    passThresholdPercent: PASS_THRESHOLD_PERCENT,
    passed,
    feedback,
    submittedAt: now,
  };
}

export async function listAttempts(userId) {
  const snap = await attemptsCollection.where("userId", "==", userId).get();
  const list = snap.docs.map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      skill: d.skill,
      assessmentVersion: d.assessmentVersion,
      status: d.status,
      scorePercent: d.scorePercent,
      passed: Boolean(d.passed),
      correctCount: d.correctCount ?? null,
      questionCount: d.questionCount,
      passThresholdPercent: d.passThresholdPercent,
      createdAt: d.createdAt,
      submittedAt: d.submittedAt,
    };
  });
  list.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return list;
}

export default {
  listCatalog,
  startAssessment,
  submitAssessment,
  listAttempts,
};
