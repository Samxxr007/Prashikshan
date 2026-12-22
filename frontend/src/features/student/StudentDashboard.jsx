import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AcademicCapIcon,
  BriefcaseIcon,
  ClipboardDocumentCheckIcon,
  UserCircleIcon,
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
import { formatShortDate } from "./studentUtils";

export default function StudentDashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await apiClient.get("/student/dashboard");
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
            Student Dashboard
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

  const profileCompletion = dashboard?.profileCompletion ?? 0;
  const missingFields = Array.isArray(dashboard?.missingProfileFields)
    ? dashboard.missingProfileFields
    : [];
  const counts = dashboard?.counts || {};
  const recentApplications = Array.isArray(dashboard?.recentApplications)
    ? dashboard.recentApplications
    : [];
  const nextAction = dashboard?.nextAction || null;
  const nextActionLink = nextAction?.link || nextAction?.ctaLink || "";

  const summaryItems = [
    { label: "Active Applications", value: counts.activeApplications ?? 0 },
    { label: "Shortlisted", value: counts.shortlisted ?? 0 },
    { label: "Saved Roles", value: counts.savedOpportunities ?? 0 },
    { label: "Verified Skills", value: counts.verifiedSkills ?? 0 },
    { label: "Saved Roadmaps", value: counts.roadmaps ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
            Welcome back, {user?.name || "Learner"}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Track applications, verified skills, and profile readiness in one
            place.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/student/opportunities"
            className="inline-flex min-h-10 items-center gap-2 rounded-[6px] bg-[#2457D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D46B0]"
          >
            <BriefcaseIcon className="h-4 w-4" aria-hidden="true" />
            <span>Explore opportunities</span>
          </Link>
        </div>
      </div>

      {profileCompletion < 100 && (
        <Card>
          <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-[#182230]">
                  Complete your student profile
                </h2>
                <span className="tabular-nums text-xs font-semibold text-[#2457D6]">
                  {profileCompletion}% complete
                </span>
              </div>
              <div
                className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
                role="progressbar"
                aria-valuenow={profileCompletion}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Profile completion"
              >
                <div
                  className="h-full bg-[#2457D6]"
                  style={{ width: `${Math.min(100, Math.max(0, profileCompletion))}%` }}
                />
              </div>
              {missingFields.length > 0 ? (
                <p className="mt-2 text-xs text-[#475569]">
                  Missing: {missingFields.join(", ")}
                </p>
              ) : null}
            </div>
            <Link
              to="/student/profile"
              className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-[6px] border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#182230] hover:bg-[#F8FAFC]"
            >
              Update profile
            </Link>
          </CardBody>
        </Card>
      )}

      {nextAction ? (
        <Card className="brand-accent-surface">
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="brand-accent-text text-xs font-semibold">Recommended next step</span>
              </div>
              <h2 className="mt-2 font-display text-base font-semibold text-[#182230]">
                {nextAction.title}
              </h2>
              {nextAction.description ? (
                <p className="mt-0.5 text-sm text-[#475569]">
                  {nextAction.description}
                </p>
              ) : null}
            </div>
            {nextActionLink ? (
              <Link
                to={nextActionLink}
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-[6px] bg-[#182230] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F172A]"
              >
                {nextAction.ctaLabel || "Open"}
              </Link>
            ) : null}
          </CardBody>
        </Card>
      ) : null}

      <dl className="grid grid-cols-2 divide-y divide-[#E2E8F0] rounded-[8px] border border-[#E2E8F0] bg-white sm:grid-cols-5 sm:divide-x sm:divide-y-0">
        {summaryItems.map((item) => (
          <div key={item.label} className="px-4 py-3.5">
            <dt className="text-xs font-medium text-[#475569]">{item.label}</dt>
            <dd className="mt-1 tabular-nums text-xl font-bold text-[#182230]">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex items-center justify-between gap-2">
            <h2
              id="recent-apps-heading"
              className="font-display text-base font-semibold text-[#182230]"
            >
              Recent Applications
            </h2>
            <Link
              to="/student/applications"
              className="text-xs font-semibold text-[#2457D6] hover:underline"
            >
              View all ({counts.applicationsTotal ?? 0})
            </Link>
          </CardHeader>

          {recentApplications.length === 0 ? (
            <CardBody>
              <EmptyState
                icon={ClipboardDocumentCheckIcon}
                title="No applications submitted yet"
                description="Browse published internships, fellowships, and projects to submit your first application."
                action={
                  <Link
                    to="/student/opportunities"
                    className="inline-flex min-h-10 items-center rounded-[6px] bg-[#2457D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D46B0]"
                  >
                    Browse opportunities
                  </Link>
                }
              />
            </CardBody>
          ) : (
            <TableRegion labelledBy="recent-apps-heading">
              <Table caption="Recent student applications">
                <TableHead>
                  <TableRow>
                    <Th>Role</Th>
                    <Th>Match</Th>
                    <Th>Submitted</Th>
                    <Th>Status</Th>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentApplications.map((app) => (
                    <TableRow key={app.id}>
                      <Th scope="row" className="font-medium text-[#182230]">
                        <Link
                          to={`/student/opportunities/${app.opportunityId}`}
                          className="hover:text-[#2457D6] hover:underline"
                        >
                          {app.opportunityTitle || app.title || "Opportunity"}
                        </Link>
                        <div className="mt-0.5 text-xs font-normal text-[#475569]">
                          {app.companyName || "Employer"}
                        </div>
                      </Th>
                      <Td label="Match" numeric className="font-semibold text-[#2457D6]">
                        {typeof app.matchScoreSnapshot === "number"
                          ? `${app.matchScoreSnapshot}%`
                          : "—"}
                      </Td>
                      <Td label="Submitted" numeric className="text-xs text-[#475569]">
                        {formatShortDate(app.createdAt)}
                      </Td>
                      <Td label="Status">
                        <StatusPill status={app.status} />
                      </Td>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableRegion>
          )}
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <h2 className="font-display text-base font-semibold text-[#182230]">
              Quick Actions
            </h2>
          </CardHeader>
          <CardBody className="space-y-2.5">
            <Link
              to="/student/opportunities"
              className="flex items-center gap-3 rounded-[6px] border border-[#E2E8F0] p-3 text-sm font-medium text-[#182230] hover:bg-[#F8FAFC]"
            >
              <BriefcaseIcon className="h-5 w-5 text-[#2457D6]" aria-hidden="true" />
              <span>Opportunity Explorer</span>
            </Link>
            <Link
              to="/learning"
              className="flex items-center gap-3 rounded-[6px] border border-[#E2E8F0] p-3 text-sm font-medium text-[#182230] hover:bg-[#F8FAFC]"
            >
              <AcademicCapIcon className="brand-accent-text h-5 w-5" aria-hidden="true" />
              <span>Roadmaps &amp; Skill Checks</span>
            </Link>
            <Link
              to="/student/profile"
              className="flex items-center gap-3 rounded-[6px] border border-[#E2E8F0] p-3 text-sm font-medium text-[#182230] hover:bg-[#F8FAFC]"
            >
              <UserCircleIcon className="h-5 w-5 text-[#2457D6]" aria-hidden="true" />
              <span>Profile, Resume &amp; Privacy</span>
            </Link>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
