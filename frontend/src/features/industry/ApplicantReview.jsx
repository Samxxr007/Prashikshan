import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowDownTrayIcon,
  ClipboardDocumentCheckIcon,
} from "@heroicons/react/24/outline";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Input,
  Select,
  SkeletonCard,
  StatusPill,
  Textarea,
  useToast,
} from "../../components/ui";
import apiClient, { extractApiError } from "../../lib/apiClient";
import { downloadStudentResume, formatShortDate } from "./industryUtils";

const STATUS_FILTERS = [
  { value: "", label: "All statuses" },
  { value: "Submitted", label: "Submitted" },
  { value: "Under review", label: "Under review" },
  { value: "Shortlisted", label: "Shortlisted" },
  { value: "Accepted", label: "Accepted" },
  { value: "Rejected", label: "Rejected" },
  { value: "Withdrawn", label: "Withdrawn" },
];

const DECISION_STAGES = ["Under review", "Shortlisted", "Accepted", "Rejected"];
const FINALIZED_STATUSES = new Set(["Withdrawn", "Accepted", "Rejected"]);

export default function ApplicantReview() {
  const { id: paramOppId } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [ownedOpportunities, setOwnedOpportunities] = useState([]);
  const [selectedOppId, setSelectedOppId] = useState(paramOppId || "");
  const [opportunity, setOpportunity] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [selectedAppId, setSelectedAppId] = useState("");
  const [notesDraft, setNotesDraft] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [downloadingResume, setDownloadingResume] = useState(false);

  useEffect(() => {
    if (paramOppId) {
      setSelectedOppId(paramOppId);
    }
  }, [paramOppId]);

  useEffect(() => {
    let cancelled = false;
    async function loadMine() {
      try {
        const { data } = await apiClient.get("/opportunities/mine");
        const list = Array.isArray(data?.items) ? data.items : [];
        if (cancelled) return;
        setOwnedOpportunities(list);
        if (!paramOppId && list.length > 0) {
          const preferred =
            list.find((item) => (item.applicantCount ?? 0) > 0) || list[0];
          setSelectedOppId(preferred.id);
        } else if (!paramOppId && list.length === 0) {
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled && !paramOppId) {
          setError(extractApiError(err).message);
          setLoading(false);
        }
      }
    }
    loadMine();
    return () => {
      cancelled = true;
    };
  }, [paramOppId]);

  const loadApplicants = useCallback(async () => {
    if (!selectedOppId) return;
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (query.trim()) params.q = query.trim();
      if (statusFilter) params.status = statusFilter;

      const { data } = await apiClient.get(
        `/opportunities/${selectedOppId}/applications`,
        { params }
      );
      setOpportunity(data?.opportunity || null);
      const list = Array.isArray(data?.items) ? data.items : [];
      setApplicants(list);

      if (list.length > 0) {
        setSelectedAppId((prev) =>
          list.some((item) => item.id === prev) ? prev : list[0].id
        );
      } else {
        setSelectedAppId("");
      }
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [selectedOppId, query, statusFilter]);

  useEffect(() => {
    if (selectedOppId) {
      loadApplicants();
    }
  }, [selectedOppId, loadApplicants]);

  const selectedApplicant = useMemo(
    () => applicants.find((a) => a.id === selectedAppId) || applicants[0] || null,
    [applicants, selectedAppId]
  );

  useEffect(() => {
    setNotesDraft(selectedApplicant?.industryNotes || "");
  }, [selectedApplicant?.id, selectedApplicant?.industryNotes]);

  async function handleStatusDecision(nextStatus) {
    if (!selectedApplicant) return;
    setUpdatingStatus(true);
    try {
      const { data } = await apiClient.patch(
        `/applications/${selectedApplicant.id}/status`,
        {
          status: nextStatus,
          industryNotes: notesDraft.trim(),
        }
      );
      const updated = data?.application || {
        ...selectedApplicant,
        status: nextStatus,
        industryNotes: notesDraft.trim(),
      };
      setApplicants((prev) =>
        prev.map((item) =>
          item.id === selectedApplicant.id ? { ...item, ...updated } : item
        )
      );
      addToast({
        title: `Candidate marked as ${nextStatus}`,
        tone: "success",
      });
    } catch (err) {
      addToast({
        title: "Status update failed",
        description: extractApiError(err).message,
        tone: "error",
      });
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleDownloadResume(app) {
    if (!app?.studentId) return;
    setDownloadingResume(true);
    try {
      await downloadStudentResume(
        app.studentId,
        app.resumeFileName || `${app.studentName || "candidate"}-resume.pdf`
      );
    } catch (err) {
      addToast({
        title: "Resume download failed",
        description: extractApiError(err).message,
        tone: "error",
      });
    } finally {
      setDownloadingResume(false);
    }
  }

  const oppOptions = ownedOpportunities.map((opp) => ({
    value: opp.id,
    label: `${opp.title} (${opp.applicantCount ?? 0} applicants)`,
  }));

  const isFinalized = selectedApplicant
    ? FINALIZED_STATUSES.has(selectedApplicant.status)
    : false;

  const matchInfo = selectedApplicant?.matchExplanation || {};
  const verifiedMatches = Array.isArray(matchInfo.verifiedMatches)
    ? matchInfo.verifiedMatches
    : [];
  const selfMatches = Array.isArray(matchInfo.selfReportedMatches)
    ? matchInfo.selfReportedMatches
    : [];
  const missingSkills = Array.isArray(matchInfo.missingSkills)
    ? matchInfo.missingSkills
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
            Applicant Review
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {opportunity
              ? `${opportunity.title} · ${applicants.length} matching submissions`
              : "Evaluate applicants against verified platform credentials and role requirements."}
          </p>
        </div>

        {oppOptions.length > 0 ? (
          <div className="w-full sm:w-80">
            <Select
              label="Opportunity"
              value={selectedOppId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedOppId(nextId);
                navigate(`/industry/opportunities/${nextId}/applications`);
              }}
              options={oppOptions}
            />
          </div>
        ) : null}
      </div>

      {!selectedOppId && !loading ? (
        <EmptyState
          icon={ClipboardDocumentCheckIcon}
          title="No opportunities available for review"
          description="Publish an opportunity first to begin receiving student applications."
          action={
            <Link
              to="/industry/post"
              className="inline-flex min-h-10 items-center rounded-[6px] bg-[#2457D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D46B0]"
            >
              Create opportunity
            </Link>
          }
        />
      ) : (
        <>
          <Card>
            <CardBody>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                  label="Search applicants"
                  type="search"
                  placeholder="Candidate name, college, or email"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <Select
                  label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  options={STATUS_FILTERS}
                />
                <div className="flex items-end">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery("");
                      setStatusFilter("");
                    }}
                  >
                    Reset filters
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>

          {loading ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-5">
                <SkeletonCard lines={2} />
                <SkeletonCard lines={2} />
              </div>
              <div className="lg:col-span-7">
                <SkeletonCard lines={5} />
              </div>
            </div>
          ) : error ? (
            <Card>
              <CardBody className="flex flex-col items-start gap-3">
                <p role="alert" className="text-sm text-[#B91C1C]">
                  {error}
                </p>
                <Button variant="secondary" onClick={loadApplicants}>
                  Retry
                </Button>
              </CardBody>
            </Card>
          ) : applicants.length === 0 ? (
            <EmptyState
              icon={ClipboardDocumentCheckIcon}
              title="No matching applicants"
              description="No applications match the active search or status filters for this role."
            />
          ) : (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <div className="space-y-2.5 lg:col-span-5">
                {applicants.map((app) => {
                  const isSelected = app.id === selectedApplicant?.id;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => setSelectedAppId(app.id)}
                      className={`w-full rounded-[8px] border bg-white p-4 text-left ui-transition ${
                        isSelected
                          ? "border-[#2457D6] ring-1 ring-[#2457D6]"
                          : "border-[#E2E8F0] hover:border-[#CBD5E1]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-bold text-[#182230]">
                            {app.studentName || "Candidate"}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#475569]">
                            {app.college || "College unlisted"}
                          </p>
                        </div>
                        <span className="tabular-nums shrink-0 rounded bg-[#EFF6FF] px-2 py-0.5 text-xs font-semibold text-[#2457D6]">
                          {typeof app.matchScoreSnapshot === "number"
                            ? `${app.matchScoreSnapshot}%`
                            : "—"}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="tabular-nums text-xs text-[#64748B]">
                          Applied {formatShortDate(app.createdAt)}
                        </span>
                        <StatusPill status={app.status} />
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedApplicant ? (
                <Card className="lg:col-span-7">
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-[#182230]">
                          {selectedApplicant.studentName}
                        </h2>
                        <StatusPill status={selectedApplicant.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-[#475569]">
                        {selectedApplicant.college || "College unlisted"}
                        {selectedApplicant.course
                          ? ` · ${selectedApplicant.course}`
                          : ""}
                        {selectedApplicant.graduationYear
                          ? ` · Class of ${selectedApplicant.graduationYear}`
                          : ""}
                      </p>
                      {selectedApplicant.studentEmail ? (
                        <p className="mt-0.5 text-xs text-[#475569]">
                          {selectedApplicant.studentEmail}
                        </p>
                      ) : null}
                    </div>

                    {selectedApplicant.hasResume ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={downloadingResume}
                        onClick={() => handleDownloadResume(selectedApplicant)}
                      >
                        <ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {selectedApplicant.resumeFileName || "Download Resume"}
                        </span>
                      </Button>
                    ) : (
                      <span className="text-xs text-[#64748B]">
                        No resume attached
                      </span>
                    )}
                  </CardHeader>

                  <CardBody className="space-y-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-semibold text-[#182230]">
                          Skill Match Explanation
                        </h3>
                        <span className="tabular-nums text-xs font-bold text-[#2457D6]">
                          {selectedApplicant.matchScoreSnapshot ?? 0}% match
                        </span>
                      </div>
                      {typeof matchInfo.explanation === "string" &&
                      matchInfo.explanation ? (
                        <p className="mt-1 text-xs text-[#475569]">
                          {matchInfo.explanation}
                        </p>
                      ) : null}

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {verifiedMatches.map((skill) => (
                          <Badge key={`v-${skill}`} tone="success">
                            Verified match: {skill}
                          </Badge>
                        ))}
                        {selfMatches.map((skill) => (
                          <Badge key={`s-${skill}`} tone="primary">
                            Self-reported: {skill}
                          </Badge>
                        ))}
                        {missingSkills.map((skill) => (
                          <Badge key={`m-${skill}`} tone="warning">
                            Missing: {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {Array.isArray(selectedApplicant.verifiedSkills) &&
                    selectedApplicant.verifiedSkills.length > 0 ? (
                      <div>
                        <h3 className="font-display text-sm font-semibold text-[#182230]">
                          Platform-Assessed Credentials
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {selectedApplicant.verifiedSkills.map((v, idx) => (
                            <Badge key={`${v.skill}-${idx}`} tone="success">
                              {v.skill} ({v.percentage ?? v.score}%)
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {selectedApplicant.coverNote ? (
                      <div>
                        <h3 className="font-display text-sm font-semibold text-[#182230]">
                          Applicant Cover Note
                        </h3>
                        <p className="mt-1.5 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm leading-relaxed text-[#182230]">
                          {selectedApplicant.coverNote}
                        </p>
                      </div>
                    ) : null}

                    <div className="border-t border-[#E2E8F0] pt-4">
                      <Textarea
                        label="Recruitment Notes"
                        placeholder="Add internal evaluation notes saved alongside status decisions."
                        value={notesDraft}
                        onChange={(e) => setNotesDraft(e.target.value)}
                        rows={3}
                        disabled={isFinalized}
                      />

                      <div className="mt-4">
                        <p className="mb-2 text-xs font-semibold text-[#475569]">
                          {isFinalized
                            ? `Application finalized (${selectedApplicant.status})`
                            : "Update Pipeline Status"}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {DECISION_STAGES.map((stage) => {
                            const isCurrent = selectedApplicant.status === stage;
                            const variant =
                              stage === "Rejected" && isCurrent
                                ? "danger"
                                : isCurrent
                                ? "primary"
                                : "secondary";
                            return (
                              <Button
                                key={stage}
                                variant={variant}
                                size="sm"
                                disabled={isFinalized || updatingStatus}
                                onClick={() => handleStatusDecision(stage)}
                              >
                                {stage}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              ) : null}
            </div>
          )}
        </>
      )}
    </div>
  );
}
