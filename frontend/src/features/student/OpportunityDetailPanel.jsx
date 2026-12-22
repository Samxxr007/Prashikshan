import { useState } from "react";
import { Link } from "react-router-dom";
import { BookmarkIcon as BookmarkOutline } from "@heroicons/react/24/outline";
import { BookmarkIcon as BookmarkSolid } from "@heroicons/react/20/solid";
import {
  Badge,
  Button,
  Card,
  CardBody,
  Dialog,
  StatusPill,
  Textarea,
} from "../../components/ui";
import { formatShortDate, isDeadlinePast } from "./studentUtils";

export function OpportunityDetailPanel({
  detail,
  onToggleSave,
  savingBookmark,
  onApply,
  applying,
  showFullPageLink = false,
}) {
  const [applyOpen, setApplyOpen] = useState(false);
  const [coverNote, setCoverNote] = useState("");
  const [applyError, setApplyError] = useState("");

  if (!detail?.opportunity) return null;

  const opp = detail.opportunity;
  const hasApplied = Boolean(detail.hasApplied);
  const isSaved = Boolean(detail.isSaved);
  const match = detail.matchExplanation || {};
  const verifiedMatches = Array.isArray(match.verifiedMatches)
    ? match.verifiedMatches
    : [];
  const selfReportedMatches = Array.isArray(match.selfReportedMatches)
    ? match.selfReportedMatches
    : [];
  const missingSkills = Array.isArray(match.missingSkills)
    ? match.missingSkills
    : [];
  const requiredSkills = Array.isArray(opp.requiredSkills) ? opp.requiredSkills : [];

  const deadlineExpired = isDeadlinePast(opp.deadline);
  const closedForApply = opp.status !== "published" || deadlineExpired;

  async function handleSubmitApply(event) {
    event.preventDefault();
    setApplyError("");
    const result = await onApply(opp.id, coverNote.trim());
    if (result?.ok) {
      setCoverNote("");
      setApplyOpen(false);
    } else if (result?.error) {
      setApplyError(result.error);
    }
  }

  return (
    <Card>
      <CardBody className="space-y-5">
        <div className="flex flex-col gap-4 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-[#182230]">
                {opp.title}
              </h2>
              {hasApplied && detail.applicationStatus ? (
                <StatusPill status={detail.applicationStatus} />
              ) : null}
              {closedForApply && !hasApplied ? (
                <Badge tone="warning">Applications closed</Badge>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-[#475569]">
              {opp.companyName} &middot; {opp.workMode}
              {opp.location ? ` · ${opp.location}` : ""}
            </p>
            {showFullPageLink ? (
              <Link
                to={`/student/opportunities/${opp.id}`}
                className="mt-1.5 inline-block text-xs font-semibold text-[#2457D6] hover:underline"
              >
                Open standalone specification
              </Link>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              loading={savingBookmark}
              aria-pressed={isSaved}
              onClick={() => onToggleSave(opp.id, isSaved)}
            >
              {isSaved ? (
                <BookmarkSolid className="h-4 w-4 text-[#2457D6]" aria-hidden="true" />
              ) : (
                <BookmarkOutline className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isSaved ? "Saved" : "Save"}</span>
            </Button>

            {hasApplied ? (
              <Link
                to="/student/applications"
                className="inline-flex min-h-10 items-center rounded-[6px] border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2 text-sm font-semibold text-[#182230] hover:bg-[#F1F5F9]"
              >
                View application
              </Link>
            ) : (
              <Button
                variant="primary"
                size="md"
                disabled={closedForApply}
                onClick={() => setApplyOpen(true)}
              >
                {closedForApply ? "Closed" : "Apply now"}
              </Button>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4 border-b border-[#E2E8F0] pb-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-[#475569]">Type</dt>
            <dd className="mt-0.5 font-medium capitalize text-[#182230]">
              {opp.type || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#475569]">Duration</dt>
            <dd className="mt-0.5 tabular-nums font-medium text-[#182230]">
              {opp.durationWeeks ? `${opp.durationWeeks} weeks` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#475569]">Stipend</dt>
            <dd className="mt-0.5 tabular-nums font-medium text-[#182230]">
              {opp.stipend || "Unpaid / Not listed"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#475569]">Deadline</dt>
            <dd className="mt-0.5 tabular-nums font-medium text-[#182230]">
              {formatShortDate(opp.deadline)}
            </dd>
          </div>
        </dl>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-[#182230]">
              Skill Match Breakdown
            </h3>
            {typeof match.matchScore === "number" ? (
              <span className="tabular-nums text-xs font-bold text-[#2457D6]">
                {match.matchScore}% match
              </span>
            ) : null}
          </div>

          {match.explanation ? (
            <p className="mt-1 text-xs text-[#475569]">{match.explanation}</p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            {verifiedMatches.map((skill) => (
              <Badge key={`ver-${skill}`} tone="success">
                Verified match: {skill}
              </Badge>
            ))}
            {selfReportedMatches.map((skill) => (
              <Badge key={`self-${skill}`} tone="primary">
                Self-reported: {skill}
              </Badge>
            ))}
            {missingSkills.map((skill) => (
              <Badge key={`miss-${skill}`} tone="warning">
                Missing: {skill}
              </Badge>
            ))}
            {verifiedMatches.length === 0 &&
            selfReportedMatches.length === 0 &&
            missingSkills.length === 0 &&
            requiredSkills.length > 0
              ? requiredSkills.map((skill) => (
                  <Badge key={`req-${skill}`} tone="neutral">
                    {skill}
                  </Badge>
                ))
              : null}
            {requiredSkills.length === 0 &&
            verifiedMatches.length === 0 &&
            selfReportedMatches.length === 0 &&
            missingSkills.length === 0 ? (
              <span className="text-xs text-[#64748B]">
                No required skills specified for this opportunity.
              </span>
            ) : null}
          </div>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-[#182230]">
            Opportunity Description
          </h3>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#475569]">
            {opp.description || "No description provided."}
          </p>
        </div>

        <Dialog
          open={applyOpen}
          onClose={() => !applying && setApplyOpen(false)}
          title={`Apply to ${opp.title}`}
          description={`${opp.companyName} · Deadline ${formatShortDate(opp.deadline)}`}
        >
          <form onSubmit={handleSubmitApply} className="space-y-4">
            {applyError ? (
              <p
                role="alert"
                className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
              >
                {applyError}
              </p>
            ) : null}

            <Textarea
              label="Cover Note (optional)"
              placeholder="Briefly highlight relevant projects, verified skills, or availability."
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              rows={4}
            />

            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                disabled={applying}
                onClick={() => setApplyOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={applying}>
                {applying ? "Submitting..." : "Submit application"}
              </Button>
            </div>
          </form>
        </Dialog>
      </CardBody>
    </Card>
  );
}
