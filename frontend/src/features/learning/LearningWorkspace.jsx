import { useCallback, useEffect, useState } from "react";
import {
  AcademicCapIcon,
  BookOpenIcon,
  CheckCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import apiClient from "../../lib/apiClient";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Skeleton,
  Table,
  TableBody,
  TableHead,
  TableRegion,
  TableRow,
  Td,
  Th,
  useToast,
} from "../../components/ui";

export default function LearningWorkspace() {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState("assessments");

  // Assessments state
  const [catalog, setCatalog] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loadingAssessments, setLoadingAssessments] = useState(true);
  const [activeAttempt, setActiveAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState(null);

  // Roadmaps state
  const [skillInput, setSkillInput] = useState("");
  const [generating, setGenerating] = useState(false);
  const [roadmapError, setRoadmapError] = useState("");
  const [activeRoadmap, setActiveRoadmap] = useState(null);
  const [savedRoadmaps, setSavedRoadmaps] = useState([]);
  const [savingRoadmap, setSavingRoadmap] = useState(false);

  const loadAssessments = useCallback(async () => {
    setLoadingAssessments(true);
    try {
      const [catRes, attRes] = await Promise.all([
        apiClient.get("/ai/assessments/catalog"),
        apiClient.get("/ai/assessments/attempts"),
      ]);
      setCatalog(catRes.data?.items || []);
      setAttempts(attRes.data?.items || []);
    } catch {
      addToast({
        tone: "error",
        title: "Unable to load assessments",
        description: "Please refresh and try again.",
      });
    } finally {
      setLoadingAssessments(false);
    }
  }, [addToast]);

  const loadRoadmaps = useCallback(async () => {
    try {
      const { data } = await apiClient.get("/ai/roadmaps");
      setSavedRoadmaps(data?.items || []);
    } catch {
      setSavedRoadmaps([]);
    }
  }, []);

  useEffect(() => {
    loadAssessments();
    loadRoadmaps();
  }, [loadAssessments, loadRoadmaps]);

  async function handleStartAssessment(skill) {
    setQuizResult(null);
    setAnswers({});
    try {
      const { data } = await apiClient.post("/ai/assessments/start", { skill });
      setActiveAttempt(data);
    } catch (err) {
      addToast({
        tone: "error",
        title: "Could not start assessment",
        description: err?.response?.data?.error?.message || "Try again shortly.",
      });
    }
  }

  async function handleSubmitAssessment(e) {
    e.preventDefault();
    if (!activeAttempt) return;
    setSubmittingQuiz(true);
    try {
      const { data } = await apiClient.post(
        `/ai/assessments/${activeAttempt.attemptId}/submit`,
        { answers }
      );
      setQuizResult(data);
      setActiveAttempt(null);
      await loadAssessments();
      addToast({
        tone: data.passed ? "success" : "info",
        title: data.passed ? "Skill assessment passed" : "Assessment completed",
        description: `Server-graded score: ${data.scorePercent}% (${data.correctCount}/${data.totalQuestions}).`,
      });
    } catch (err) {
      addToast({
        tone: "error",
        title: "Submission failed",
        description: err?.response?.data?.error?.message || "Unable to grade attempt.",
      });
    } finally {
      setSubmittingQuiz(false);
    }
  }

  async function handleGenerateRoadmap(e) {
    e.preventDefault();
    if (!skillInput.trim()) return;
    setGenerating(true);
    setRoadmapError("");
    try {
      const { data } = await apiClient.post("/ai/roadmap", { skill: skillInput.trim() });
      setActiveRoadmap(data);
    } catch (err) {
      setActiveRoadmap(null);
      setRoadmapError(
        err?.response?.data?.error?.message ||
          "AI roadmap generation is currently unavailable. No placeholder roadmap was created."
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleToggleStep(stepId) {
    if (!activeRoadmap) return;
    const nextSteps = (activeRoadmap.steps || []).map((step) =>
      step.id === stepId ? { ...step, isCompleted: !step.isCompleted } : step
    );
    const updated = { ...activeRoadmap, steps: nextSteps };
    setActiveRoadmap(updated);
    setSavingRoadmap(true);
    try {
      await apiClient.post("/ai/roadmap/save", {
        skill: updated.skill,
        summary: updated.summary || "",
        prerequisites: updated.prerequisites || [],
        freeResources: updated.freeResources || [],
        estimatedHours: updated.estimatedHours,
        steps: nextSteps,
      });
      await loadRoadmaps();
    } catch {
      addToast({
        tone: "error",
        title: "Save failed",
        description: "Could not persist roadmap progress.",
      });
    } finally {
      setSavingRoadmap(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#182230]">
          Learning Workspace
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Build structured skill roadmaps and earn server-graded{" "}
          <span className="font-medium text-[#182230]">platform-assessed skills</span>.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => setActiveTab("assessments")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium ui-transition ${
            activeTab === "assessments"
              ? "border-[#2457D6] text-[#2457D6]"
              : "border-transparent text-[#64748B] hover:text-[#182230]"
          }`}
        >
          <AcademicCapIcon className="h-4 w-4" aria-hidden="true" />
          <span>Skill Assessments</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("roadmaps")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium ui-transition ${
            activeTab === "roadmaps"
              ? "border-[#2457D6] text-[#2457D6]"
              : "border-transparent text-[#64748B] hover:text-[#182230]"
          }`}
        >
          <BookOpenIcon className="h-4 w-4" aria-hidden="true" />
          <span>Learning Roadmaps</span>
        </button>
      </div>

      {activeTab === "assessments" && (
        <div className="space-y-6">
          {activeAttempt ? (
            <Card className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#182230]">
                    {activeAttempt.skill} Assessment
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Version {activeAttempt.assessmentVersion} · Pass threshold{" "}
                    {activeAttempt.passThresholdPercent}% · Graded exclusively on the server.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setActiveAttempt(null)}>
                  Cancel
                </Button>
              </div>

              <form onSubmit={handleSubmitAssessment} className="mt-6 space-y-6">
                {activeAttempt.questions.map((q, idx) => (
                  <fieldset key={q.id} className="rounded-[8px] border border-[#E2E8F0] p-4">
                    <legend className="px-1 text-sm font-medium text-[#182230]">
                      {idx + 1}. {q.prompt}
                    </legend>
                    <div className="mt-3 space-y-2">
                      {q.options.map((opt, optIdx) => (
                        <label
                          key={optIdx}
                          className={`flex cursor-pointer items-center gap-3 rounded-[6px] border px-3 py-2.5 text-sm ui-transition ${
                            answers[q.id] === optIdx
                              ? "border-[#2457D6] bg-[#EFF6FF] text-[#182230]"
                              : "border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#475569]"
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={answers[q.id] === optIdx}
                            onChange={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className="h-4 w-4 text-[#2457D6]"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}

                <div className="flex justify-end gap-3">
                  <Button type="submit" loading={submittingQuiz}>
                    Submit answers for grading
                  </Button>
                </div>
              </form>
            </Card>
          ) : (
            <>
              {quizResult && (
                <Card className="p-5">
                  <div className="flex items-center gap-3">
                    {quizResult.passed ? (
                      <CheckCircleIcon className="h-6 w-6 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <XCircleIcon className="h-6 w-6 text-[#B45309]" aria-hidden="true" />
                    )}
                    <div>
                      <h2 className="text-base font-semibold text-[#182230]">
                        {quizResult.skill}: {quizResult.scorePercent}% ({quizResult.correctCount}/
                        {quizResult.totalQuestions})
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        {quizResult.passed
                          ? "Added to your profile as a Platform-assessed skill."
                          : `Score at least ${quizResult.passThresholdPercent}% to earn the platform-assessed badge.`}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2 border-t border-[#E2E8F0] pt-4 text-sm">
                    {quizResult.feedback.map((item, idx) => (
                      <div key={item.questionId} className="text-[#475569]">
                        <span
                          className={`font-semibold ${
                            item.isCorrect ? "text-[#15803D]" : "text-[#B91C1C]"
                          }`}
                        >
                          Q{idx + 1}: {item.isCorrect ? "Correct" : "Incorrect"}
                        </span>{" "}
                        — {item.explanation}
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              <div>
                <h2 className="text-base font-semibold text-[#182230]">Available Assessments</h2>
                <p className="text-xs text-[#64748B]">
                  Platform-assessed skills verify core fundamentals; they are not accredited professional certifications.
                </p>
                {loadingAssessments ? (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-32 w-full" />
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {catalog.map((item) => (
                      <Card key={item.slug} className="flex flex-col justify-between p-4">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-semibold text-[#182230]">{item.skill}</h3>
                            <Badge variant="neutral">{item.version}</Badge>
                          </div>
                          <p className="mt-2 text-xs text-[#64748B]">
                            {item.questionCount} questions · {item.passThresholdPercent}% pass mark
                          </p>
                        </div>
                        <Button
                          size="sm"
                          className="mt-4 w-full"
                          onClick={() => handleStartAssessment(item.slug)}
                        >
                          Start assessment
                        </Button>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              <Card className="p-5">
                <h2 className="text-base font-semibold text-[#182230]">Attempt History</h2>
                <div className="mt-4">
                  {attempts.length === 0 ? (
                    <EmptyState
                      title="No assessment attempts yet"
                      description="Complete an assessment above to record a server-verified score."
                    />
                  ) : (
                    <TableRegion label="Assessment attempts">
                      <Table caption="Student assessment attempt history">
                        <TableHead>
                          <TableRow>
                            <Th>Skill</Th>
                            <Th>Version</Th>
                            <Th>Score</Th>
                            <Th>Result</Th>
                            <Th>Date</Th>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {attempts.map((a) => (
                            <TableRow key={a.id}>
                              <Td label="Skill">{a.skill}</Td>
                              <Td label="Version">{a.assessmentVersion}</Td>
                              <Td label="Score" numeric>
                                {a.scorePercent !== null ? `${a.scorePercent}%` : "In progress"}
                              </Td>
                              <Td label="Result">
                                <Badge variant={a.passed ? "success" : "neutral"}>
                                  {a.passed
                                    ? "Platform-assessed skill"
                                    : a.status === "in_progress"
                                      ? "In progress"
                                      : "Not passed"}
                                </Badge>
                              </Td>
                              <Td label="Date">
                                {a.createdAt ? new Date(a.createdAt).toLocaleDateString() : "—"}
                              </Td>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableRegion>
                  )}
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      {activeTab === "roadmaps" && (
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="text-base font-semibold text-[#182230]">Generate a Learning Roadmap</h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Uses the configured provider-independent AI service. If unavailable, an honest status message is shown instead of generic mock content.
            </p>
            <form onSubmit={handleGenerateRoadmap} className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Input
                aria-label="Target skill"
                placeholder="e.g., Python, PostgreSQL, React"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                containerClassName="flex-1"
              />
              <Button type="submit" loading={generating}>
                Generate roadmap
              </Button>
            </form>
            {roadmapError && (
              <div
                role="alert"
                className="mt-4 rounded-[6px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#B45309]"
              >
                {roadmapError}
              </div>
            )}
          </Card>

          {activeRoadmap && (
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <h2 className="text-lg font-semibold text-[#182230]">
                    {activeRoadmap.skill} Roadmap
                  </h2>
                  {activeRoadmap.summary && (
                    <p className="mt-1 text-sm text-[#64748B]">{activeRoadmap.summary}</p>
                  )}
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                    {activeRoadmap.estimatedHours && (
                      <Badge variant="neutral">~{activeRoadmap.estimatedHours} hrs total</Badge>
                    )}
                    {Array.isArray(activeRoadmap.prerequisites) &&
                      activeRoadmap.prerequisites.length > 0 && (
                        <span>Prerequisites: {activeRoadmap.prerequisites.join(", ")}</span>
                      )}
                  </div>
                </div>
                {savingRoadmap && <Badge variant="neutral">Saving…</Badge>}
              </div>

              {(() => {
                const stepsList = activeRoadmap.steps || [];
                const done = stepsList.filter((s) => Boolean(s.isCompleted)).length;
                const pct = stepsList.length > 0 ? Math.round((done / stepsList.length) * 100) : 0;
                return (
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-[#64748B]">
                      <span>
                        {done} of {stepsList.length} milestones completed
                      </span>
                      <span className="font-semibold tabular-nums text-[#182230]">{pct}%</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div
                        className="h-full rounded-full bg-[#2457D6] transition-all duration-300 ease-out"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })()}

              {Array.isArray(activeRoadmap.freeResources) &&
                activeRoadmap.freeResources.length > 0 && (
                  <div className="mt-5 rounded-[8px] border border-[#E2E8F0] bg-[#F7F8FA] p-4">
                    <h3 className="text-xs font-semibold tracking-wide text-[#182230] uppercase">
                      Free Learning Materials (AI-Suggested)
                    </h3>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {activeRoadmap.freeResources.map((res) => (
                        <a
                          key={res.url}
                          href={res.url}
                          target="_blank"
                          rel="noreferrer"
                          className="card-hover flex flex-col justify-between rounded-[6px] border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm hover:border-[#2457D6]"
                        >
                          <span className="font-medium text-[#2457D6]">{res.title}</span>
                          <span className="mt-1 text-xs text-[#64748B]">
                            {res.type || "Resource"} · Free
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

              <div className="mt-5 space-y-3">
                {(activeRoadmap.steps || []).map((step) => (
                  <label
                    key={step.id}
                    className="card-hover flex cursor-pointer items-start gap-3 rounded-[8px] border border-[#E2E8F0] p-4 hover:bg-[#F8FAFC]"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(step.isCompleted)}
                      onChange={() => handleToggleStep(step.id)}
                      className="mt-1 h-4 w-4 rounded text-[#2457D6]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p
                          className={`text-sm font-medium ${
                            step.isCompleted ? "text-[#64748B] line-through" : "text-[#182230]"
                          }`}
                        >
                          {step.title}
                        </p>
                        {step.estimatedHours && (
                          <span className="text-xs text-[#64748B]">~{step.estimatedHours} hrs</span>
                        )}
                      </div>
                      {step.objective && (
                        <p className="mt-1 text-xs text-[#64748B]">{step.objective}</p>
                      )}
                      {Array.isArray(step.topics) && step.topics.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {step.topics.map((topic) => (
                            <Badge key={topic} variant="neutral">
                              {topic}
                            </Badge>
                          ))}
                        </div>
                      )}
                      {Array.isArray(step.resources) && step.resources.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {step.resources.map((res) => (
                            <a
                              key={res.url}
                              href={res.url}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-[6px] border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-xs font-medium text-[#2457D6] hover:bg-[#DBEAFE]"
                            >
                              {res.title}
                              <span className="text-[10px] opacity-75">· {res.type}</span>
                            </a>
                          ))}
                        </div>
                      )}
                      {step.exercise && (
                        <p className="mt-2 rounded-[6px] border border-[#E2E8F0] bg-[#F7F8FA] px-3 py-2 text-xs text-[#334155]">
                          <span className="font-semibold text-[#182230]">Practice exercise:</span>{" "}
                          {step.exercise}
                        </p>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </Card>
          )}

          <Card className="p-5">
            <h2 className="text-base font-semibold text-[#182230]">Saved Roadmaps</h2>
            <div className="mt-4">
              {savedRoadmaps.length === 0 ? (
                <EmptyState
                  title="No saved roadmaps"
                  description="Generated roadmaps you interact with are saved to your account so you can resume anytime."
                />
              ) : (
                <div className="space-y-2">
                  {savedRoadmaps.map((rm) => (
                    <div
                      key={rm.id}
                      className="flex items-center justify-between rounded-[6px] border border-[#E2E8F0] px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#182230]">{rm.skill}</p>
                        <p className="text-xs text-[#64748B]">
                          {rm.progressPercent ?? 0}% complete
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setActiveRoadmap(rm)}
                      >
                        Open
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
