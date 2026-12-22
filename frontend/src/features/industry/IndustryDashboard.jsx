import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BriefcaseIcon,
  ClipboardDocumentCheckIcon,
  ExclamationTriangleIcon,
  PlusIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  SkeletonCard,
  StatusPill,
  Table,
  TableBody,
  TableHead,
  TableRegion,
  TableRow,
  Td,
  Th,
} from "../../components/ui";
import apiClient, { extractApiError } from "../../lib/apiClient";
import { useAuth } from "../../lib/authContext";
import { formatShortDate } from "./industryUtils";

export default function IndustryDashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await apiClient.get("/industry/dashboard");
      setDashboard(data);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard lines={2} />
        <SkeletonCard lines={4} />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardBody className="flex flex-col items-start gap-3">
          <h1 className="font-display text-xl font-bold text-[#182230]">
            Industry Dashboard
          </h1>
          <p role="alert" className="text-sm text-[#B91C1C]">
            {error}
          </p>
          <Button variant="secondary" onClick={loadDashboard}>
            Retry
          </Button>
        </CardBody>
      </Card>
    );
  }

  const verificationStatus = dashboard?.verificationStatus || "pending";
  const profileCompletion = dashboard?.profileCompletion ?? 0;
  const oppCounts = dashboard?.opportunityCounts || {};
  const appCounts = dashboard?.applicantCounts || {};
  const recentOpportunities = Array.isArray(dashboard?.recentOpportunities)
    ? dashboard.recentOpportunities
    : [];
  const recentApplicants = Array.isArray(dashboard?.recentApplicants)
    ? dashboard.recentApplicants
    : [];

  const summaryMetrics = [
    { label: "Published Roles", value: oppCounts.published ?? 0 },
    { label: "Draft Roles", value: oppCounts.draft ?? 0 },
    { label: "Total Applicants", value: appCounts.total ?? 0 },
    { label: "Under Review", value: appCounts.underReview ?? 0 },
    { label: "Shortlisted", value: appCounts.shortlisted ?? 0 },
    { label: "Accepted", value: appCounts.accepted ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
              Recruitment Overview
            </h1>
            <StatusPill status={verificationStatus} />
          </div>
          <p className="mt-1 text-sm text-[#475569]">
            {user?.name || "Hiring Team"} &middot; Manage posted roles, screen
            verified candidates, and track hiring stages.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/industry/talent"
            className="inline-flex min-h-10 items-center gap-2 rounded-[6px] border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#182230] hover:bg-[#F8FAFC]"
          >
            <UsersIcon className="h-4 w-4" aria-hidden="true" />
            <span>Talent discovery</span>
          </Link>
          <Link
            to="/industry/post"
            className="inline-flex min-h-10 items-center gap-2 rounded-[6px] bg-[#2457D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D46B0]"
          >
            <PlusIcon className="h-4 w-4" aria-hidden="true" />
            <span>Post opportunity</span>
          </Link>
        </div>
      </div>

      {verificationStatus !== "verified" ? (
        <Card>
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              {verificationStatus === "rejected" ? (
                <ExclamationTriangleIcon
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]"
                  aria-hidden="true"
                />
              ) : (
                <ShieldCheckIcon
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]"
                  aria-hidden="true"
                />
              )}
              <div>
                <h2 className="font-display text-sm font-semibold text-[#182230]">
                  {verificationStatus === "rejected"
                    ? "Company verification requires updates"
                    : "Company verification pending admin review"}
                </h2>
                <p className="mt-0.5 text-xs text-[#475569]">
                  {verificationStatus === "rejected"
                    ? "Review administrator feedback on your company profile and resubmit your organization details."
                    : `Your company profile is ${profileCompletion}% complete. Complete all company fields to speed up verification.`}
                </p>
              </div>
            </div>
            <Link
              to="/industry/profile"
              className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-[6px] border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#182230] hover:bg-[#F8FAFC]"
            >
              Review company profile
            </Link>
          </CardBody>
        </Card>
      ) : null}

      <dl className="grid grid-cols-2 divide-y divide-[#E2E8F0] rounded-[8px] border border-[#E2E8F0] bg-white sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
        {summaryMetrics.map((metric) => (
          <div key={metric.label} className="px-4 py-3.5">
            <dt className="text-xs font-medium text-[#475569]">{metric.label}</dt>
            <dd className="mt-1 tabular-nums text-xl font-bold text-[#182230]">
              {metric.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#182230]">
              Recent Opportunities
            </h2>
            <Link
              to="/industry/opportunities"
              className="text-xs font-semibold text-[#2457D6] hover:underline"
            >
              Manage all ({oppCounts.total ?? 0})
            </Link>
          </CardHeader>
          <CardBody>
            {recentOpportunities.length === 0 ? (
              <EmptyState
                icon={BriefcaseIcon}
                title="No opportunities posted"
                description="Create a draft or publish your first internship, fellowship, or project."
                action={
                  <Link
                    to="/industry/post"
                    className="inline-flex min-h-9 items-center rounded-[6px] bg-[#2457D6] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D46B0]"
                  >
                    Create opportunity
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {recentOpportunities.map((opp) => (
                  <li key={opp.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#182230]">
                          {opp.title}
                        </p>
                        <p className="mt-0.5 tabular-nums text-xs text-[#475569]">
                          {opp.applicantCount ?? 0} applicants &middot; Deadline{" "}
                          {formatShortDate(opp.deadline)}
                        </p>
                      </div>
                      <StatusPill status={opp.status} />
                    </div>
                    <div className="mt-2">
                      <Link
                        to={`/industry/opportunities/${opp.id}/applications`}
                        className="text-xs font-semibold text-[#2457D6] hover:underline"
                      >
                        Review applicants
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex items-center justify-between gap-2">
            <h2
              id="recent-applicants-heading"
              className="font-display text-base font-semibold text-[#182230]"
            >
              Recent Applicants
            </h2>
            <Link
              to="/industry/applicants"
              className="text-xs font-semibold text-[#2457D6] hover:underline"
            >
              Open applicant review
            </Link>
          </CardHeader>

          {recentApplicants.length === 0 ? (
            <CardBody>
              <EmptyState
                icon={ClipboardDocumentCheckIcon}
                title="No applications received yet"
                description="Once students apply to your published roles, candidates and match scores will appear here."
              />
            </CardBody>
          ) : (
            <TableRegion labelledBy="recent-applicants-heading">
              <Table caption="Recent student applicants across owned opportunities">
                <TableHead>
                  <TableRow>
                    <Th>Candidate</Th>
                    <Th>Opportunity</Th>
                    <Th>Match</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Review</Th>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentApplicants.map((app) => (
                    <TableRow key={app.id}>
                      <Th scope="row" className="font-medium text-[#182230]">
                        <div>{app.studentName || "Student"}</div>
                        <div className="mt-0.5 text-xs font-normal text-[#475569]">
                          {formatShortDate(app.createdAt)}
                        </div>
                      </Th>
                      <Td label="Opportunity" className="text-xs text-[#475569]">
                        {app.opportunityTitle || "Opportunity"}
                      </Td>
                      <Td label="Match" numeric className="font-semibold text-[#2457D6]">
                        {typeof app.matchScoreSnapshot === "number"
                          ? `${app.matchScoreSnapshot}%`
                          : "—"}
                      </Td>
                      <Td label="Status">
                        <StatusPill status={app.status} />
                      </Td>
                      <Td label="Review" className="text-right">
                        <Link
                          to={`/industry/opportunities/${app.opportunityId}/applications`}
                          className="text-xs font-semibold text-[#2457D6] hover:underline"
                        >
                          Inspect
                        </Link>
                      </Td>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableRegion>
          )}
        </Card>
      </div>
    </div>
  );
}
