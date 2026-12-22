import { useState } from "react";
import {
  AcademicCapIcon,
  Bars3Icon,
  BookmarkIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  ClipboardDocumentCheckIcon,
  DocumentArrowDownIcon,
  DocumentCheckIcon,
  FolderOpenIcon,
  ShieldCheckIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import { CheckBadgeIcon } from "@heroicons/react/20/solid";
import { PrashikshanWordmark } from "./PrashikshanBrand";
import { ConceptDrawer } from "./ConceptDrawer";
import {
  SAMPLE_ADMIN_QUEUE,
  SAMPLE_APPLICANTS,
  SAMPLE_APPLICATIONS,
  SAMPLE_AUDIT_LOGS,
  SAMPLE_OPPORTUNITIES,
  SAMPLE_STUDENT,
} from "./conceptData";

function StatusBadge({ status }) {
  const styles = {
    Shortlisted: "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]",
    "Platform assessed": "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]",
    "Under review": "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]",
    "Pending review": "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]",
    Flagged: "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]",
    Submitted: "border-[#CBD5E1] bg-[#F8FAFC] text-[#334155]",
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
        styles[status] || styles.Submitted
      }`}
    >
      {status}
    </span>
  );
}

function CivicLanding() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#182230]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <a href="#civic-main" className="focus-visible:rounded-md">
            <PrashikshanWordmark subtitle="Talent &amp; Readiness Ledger" />
          </a>
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium text-[#475569] md:flex"
          >
            <a href="#civic-workflow" className="hover:text-[#182230]">
              How it works
            </a>
            <a href="#civic-verification" className="hover:text-[#182230]">
              Verification model
            </a>
            <a href="#civic-roles" className="hover:text-[#182230]">
              For institutions
            </a>
          </nav>
          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              className="min-h-10 rounded-md border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm font-medium text-[#182230] hover:bg-[#F7F8FA]"
            >
              Sign in
            </button>
            <button
              type="button"
              className="min-h-10 rounded-md bg-[#2457D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D46B0]"
            >
              Create account
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E2E8F0] text-[#182230] md:hidden"
          >
            <Bars3Icon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <ConceptDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Prashikshan"
      >
        <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
          <a
            href="#civic-workflow"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md px-3 py-2.5 text-sm font-medium text-[#182230] hover:bg-[#F7F8FA]"
          >
            How it works
          </a>
          <a
            href="#civic-verification"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md px-3 py-2.5 text-sm font-medium text-[#182230] hover:bg-[#F7F8FA]"
          >
            Verification model
          </a>
          <hr className="my-2 border-[#E2E8F0]" />
          <button
            type="button"
            className="min-h-11 rounded-md border border-[#E2E8F0] px-4 py-2.5 text-sm font-medium text-[#182230]"
          >
            Sign in
          </button>
          <button
            type="button"
            className="min-h-11 rounded-md bg-[#2457D6] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Create account
          </button>
        </nav>
      </ConceptDrawer>

      <main id="civic-main" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-[#182230] sm:text-5xl sm:leading-[1.1]">
              Verified technical readiness, connected directly to hiring teams.
            </h1>
            <p className="mt-5 max-w-[62ch] text-base leading-relaxed text-[#475569] sm:text-lg">
              Prashikshan pairs structured learning roadmaps and server-graded skill
              assessments with transparent internship and project pipelines. Every
              match score is explainable against listed skill requirements.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="min-h-11 rounded-md bg-[#2457D6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D46B0]"
              >
                Create student account
              </button>
              <button
                type="button"
                className="min-h-11 rounded-md border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#182230] hover:bg-[#F1F5F9]"
              >
                Post an opportunity
              </button>
            </div>
          </div>

          <section
            id="civic-verification"
            aria-labelledby="civic-specimen-title"
            className="rounded-lg border border-[#E2E8F0] bg-white lg:col-span-5"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
              <h2
                id="civic-specimen-title"
                className="font-display text-sm font-semibold text-[#182230]"
              >
                Illustrative Verification Specimen
              </h2>
              <StatusBadge status="Platform assessed" />
            </div>
            <div className="divide-y divide-[#E2E8F0] px-4 text-sm">
              <div className="py-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium text-[#182230]">
                    React Architecture Assessment (v2.0)
                  </span>
                  <span className="tabular-nums font-semibold text-[#15803D]">
                    86 / 100
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#475569]">
                  Graded on server against fixed rubric · Pass threshold 80%
                </p>
              </div>
              <div className="py-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium text-[#182230]">
                    Frontend Engineering Intern · Kaveri Systems
                  </span>
                  <span className="tabular-nums font-semibold text-[#2457D6]">
                    67% match
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="rounded border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-xs font-medium text-[#15803D]">
                    Matched: React
                  </span>
                  <span className="rounded border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-xs font-medium text-[#15803D]">
                    Matched: TypeScript
                  </span>
                  <span className="rounded border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-xs font-medium text-[#B45309]">
                    Gap: Accessibility Testing
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between py-3 text-xs text-[#475569]">
                <span>Application state machine</span>
                <span className="font-medium text-[#182230]">
                  Submitted &middot; Under review &middot; Shortlisted
                </span>
              </div>
            </div>
          </section>
        </div>

        <section
          id="civic-workflow"
          aria-labelledby="civic-pillars-heading"
          className="mt-14 border-t border-[#E2E8F0] pt-10"
        >
          <h2 id="civic-pillars-heading" className="sr-only">
            Platform Mechanisms
          </h2>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="border-t-2 border-[#182230] pt-4">
              <h3 className="font-display text-base font-semibold text-[#182230]">
                Structured Skill Roadmaps
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                Students generate or follow curated technical study plans, track
                milestone completion, and prepare directly for skill checks.
              </p>
            </div>
            <div className="border-t-2 border-[#2457D6] pt-4">
              <h3 className="font-display text-base font-semibold text-[#182230]">
                Server-Graded Verification
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                Assessments are issued without answer keys and graded exclusively on
                the backend, recording timestamped verification versions.
              </p>
            </div>
            <div id="civic-roles" className="border-t-2 border-[#15803D] pt-4">
              <h3 className="font-display text-base font-semibold text-[#182230]">
                Auditable Industry Pipelines
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                Verified employers review opt-in candidates with clear skill match
                explanations, authorized resume access, and governed status logs.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function CivicStudent() {
  const [selectedId, setSelectedId] = useState(SAMPLE_OPPORTUNITIES[0].id);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const selected =
    SAMPLE_OPPORTUNITIES.find((item) => item.id === selectedId) ||
    SAMPLE_OPPORTUNITIES[0];

  const navItems = [
    { label: "Overview", icon: AcademicCapIcon, active: false },
    { label: "Opportunities", icon: BriefcaseIcon, active: true },
    { label: "Applications", icon: ClipboardDocumentCheckIcon, active: false },
    { label: "Learning & Tests", icon: CheckCircleIcon, active: false },
    { label: "Profile & Resume", icon: FolderOpenIcon, active: false },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#182230]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <aside className="hidden w-56 shrink-0 border-r border-[#E2E8F0] bg-white lg:flex lg:flex-col">
          <div className="border-b border-[#E2E8F0] px-4 py-4">
            <PrashikshanWordmark subtitle="Student Workspace" />
          </div>
          <nav aria-label="Student navigation" className="flex-1 space-y-1 p-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium ui-transition ${
                    item.active
                      ? "bg-[#EFF6FF] text-[#2457D6]"
                      : "text-[#475569] hover:bg-[#F7F8FA] hover:text-[#182230]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
          <div className="border-t border-[#E2E8F0] p-4 text-xs text-[#475569]">
            <p className="font-semibold text-[#182230]">{SAMPLE_STUDENT.name}</p>
            <p className="mt-0.5 truncate">{SAMPLE_STUDENT.college}</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-3 lg:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open student navigation"
                aria-expanded={drawerOpen}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E2E8F0] text-[#182230] lg:hidden"
              >
                <Bars3Icon className="h-5 w-5" aria-hidden="true" />
              </button>
              <div>
                <h1 className="font-display text-lg font-bold tracking-[-0.02em] text-[#182230]">
                  Opportunity Explorer
                </h1>
                <p className="text-xs text-[#475569]">
                  Ranked against verified profile skills &middot;{" "}
                  <span className="tabular-nums font-medium text-[#182230]">
                    {SAMPLE_STUDENT.profileCompletion}% profile ready
                  </span>
                </p>
              </div>
            </div>
            <div className="hidden items-center gap-2 text-xs text-[#475569] sm:flex">
              <DocumentCheckIcon className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
              <span>Resume attached ({SAMPLE_STUDENT.resume.sizeLabel})</span>
            </div>
          </header>

          <ConceptDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            title="Student Navigation"
          >
            <nav aria-label="Student mobile navigation" className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className={`flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium ${
                      item.active
                        ? "bg-[#EFF6FF] text-[#2457D6]"
                        : "text-[#475569] hover:bg-[#F7F8FA]"
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </ConceptDrawer>

          <main className="flex-1 p-4 lg:p-6">
            <div className="mb-5 flex flex-col gap-3 rounded-lg border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#182230]">
                  Next Career Action: Complete Node.js API Architecture verification
                </p>
                <p className="mt-0.5 text-xs text-[#475569]">
                  3 of 5 roadmap steps finished &middot; Pass threshold 80% unlocks match
                  boost on backend roles
                </p>
              </div>
              <button
                type="button"
                className="min-h-10 shrink-0 rounded-md bg-[#2457D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D46B0]"
              >
                Resume roadmap
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <section
                aria-label="Matched opportunities list"
                className="space-y-2.5 lg:col-span-5"
              >
                {SAMPLE_OPPORTUNITIES.map((opp) => {
                  const isSelected = opp.id === selected.id;
                  return (
                    <button
                      key={opp.id}
                      type="button"
                      onClick={() => setSelectedId(opp.id)}
                      className={`w-full rounded-lg border p-4 text-left ui-transition ${
                        isSelected
                          ? "border-[#2457D6] bg-white ring-1 ring-[#2457D6]"
                          : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-display text-sm font-semibold text-[#182230]">
                          {opp.title}
                        </h2>
                        <span className="tabular-nums shrink-0 rounded bg-[#EFF6FF] px-2 py-0.5 text-xs font-semibold text-[#2457D6]">
                          {opp.matchScore}% match
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs text-[#475569]">
                        <span>{opp.company}</span>
                        {opp.companyVerified ? (
                          <CheckBadgeIcon
                            className="h-3.5 w-3.5 text-[#2457D6]"
                            aria-label="Verified company"
                          />
                        ) : null}
                      </p>
                      <p className="mt-2 tabular-nums text-xs text-[#475569]">
                        {opp.workMode} &middot; {opp.stipend}
                      </p>
                    </button>
                  );
                })}

                <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
                  <h2 className="font-display text-sm font-semibold text-[#182230]">
                    Recent Applications
                  </h2>
                  <ul className="mt-3 divide-y divide-[#E2E8F0]">
                    {SAMPLE_APPLICATIONS.map((app) => (
                      <li
                        key={app.id}
                        className="flex items-center justify-between gap-2 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#182230]">
                            {app.role}
                          </p>
                          <p className="truncate text-[#475569]">{app.company}</p>
                        </div>
                        <StatusBadge status={app.status} />
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              <section
                aria-label="Selected opportunity specification"
                className="rounded-lg border border-[#E2E8F0] bg-white p-5 lg:col-span-7"
              >
                <div className="flex flex-col gap-4 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-[#182230]">
                      {selected.title}
                    </h2>
                    <p className="mt-1 text-sm text-[#475569]">
                      {selected.company} &middot; {selected.workMode}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Save ${selected.title}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-[#E2E8F0] px-3 py-2 text-sm font-medium text-[#182230] hover:bg-[#F7F8FA]"
                    >
                      <BookmarkIcon className="h-4 w-4" aria-hidden="true" />
                      <span>Save</span>
                    </button>
                    <button
                      type="button"
                      className="min-h-10 rounded-md bg-[#2457D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D46B0]"
                    >
                      Submit application
                    </button>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-4 border-b border-[#E2E8F0] pb-4 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-[#475569]">Type</dt>
                    <dd className="mt-0.5 font-medium text-[#182230]">
                      {selected.type}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#475569]">Duration</dt>
                    <dd className="mt-0.5 tabular-nums font-medium text-[#182230]">
                      {selected.duration}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#475569]">Stipend</dt>
                    <dd className="mt-0.5 tabular-nums font-medium text-[#182230]">
                      {selected.stipend}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#475569]">Deadline</dt>
                    <dd className="mt-0.5 tabular-nums font-medium text-[#182230]">
                      {selected.deadline}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4">
                  <h3 className="font-display text-sm font-semibold text-[#182230]">
                    Skill Match Breakdown ({selected.matchScore}%)
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {selected.matchedSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1 text-xs font-medium text-[#15803D]"
                      >
                        Verified match: {skill}
                      </span>
                    ))}
                    {selected.missingSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-medium text-[#B45309]"
                      >
                        Unverified: {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <h3 className="font-display text-sm font-semibold text-[#182230]">
                    Role Scope
                  </h3>
                  <p className="mt-1.5 max-w-[65ch] text-sm leading-relaxed text-[#475569]">
                    {selected.description}
                  </p>
                </div>
              </section>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

function CivicIndustry() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [statuses, setStatuses] = useState(() =>
    Object.fromEntries(SAMPLE_APPLICANTS.map((c) => [c.id, c.status]))
  );

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#182230]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 sm:gap-6">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open industry navigation"
              aria-expanded={drawerOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E2E8F0] text-[#182230] md:hidden"
            >
              <Bars3Icon className="h-5 w-5" aria-hidden="true" />
            </button>
            <PrashikshanWordmark subtitle="Industry Recruitment" />
            <nav
              aria-label="Industry workspace navigation"
              className="hidden items-center gap-5 text-sm font-medium md:flex"
            >
              <a
                href="#pipeline"
                className="border-b-2 border-[#2457D6] pb-1 text-[#2457D6]"
              >
                Applicant Review
              </a>
              <a href="#roles" className="pb-1 text-[#475569] hover:text-[#182230]">
                Opportunities
              </a>
              <a href="#talent" className="pb-1 text-[#475569] hover:text-[#182230]">
                Talent Directory
              </a>
              <a href="#profile" className="pb-1 text-[#475569] hover:text-[#182230]">
                Company Profile
              </a>
            </nav>
          </div>
          <button
            type="button"
            className="min-h-10 shrink-0 rounded-md bg-[#2457D6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D46B0] sm:px-4 sm:text-sm"
          >
            Post opportunity
          </button>
        </div>
      </header>

      <ConceptDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Industry Recruitment"
      >
        <nav aria-label="Industry mobile navigation" className="flex flex-col gap-1">
          <a
            href="#pipeline"
            onClick={() => setDrawerOpen(false)}
            className="rounded-md bg-[#EFF6FF] px-3 py-2.5 text-sm font-medium text-[#2457D6]"
          >
            Applicant Review
          </a>
          <a
            href="#roles"
            onClick={() => setDrawerOpen(false)}
            className="rounded-md px-3 py-2.5 text-sm font-medium text-[#475569]"
          >
            Opportunities
          </a>
          <a
            href="#talent"
            onClick={() => setDrawerOpen(false)}
            className="rounded-md px-3 py-2.5 text-sm font-medium text-[#475569]"
          >
            Talent Directory
          </a>
          <a
            href="#profile"
            onClick={() => setDrawerOpen(false)}
            className="rounded-md px-3 py-2.5 text-sm font-medium text-[#475569]"
          >
            Company Profile
          </a>
        </nav>
      </ConceptDrawer>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
              Frontend Engineering Intern — Applicant Pipeline
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Kaveri Systems Pvt. Ltd. &middot; Published &middot; Deadline 2027-01-18
            </p>
          </div>
          <dl className="flex flex-wrap divide-x divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-white text-xs">
            <div className="px-4 py-2.5">
              <dt className="text-[#475569]">Published Roles</dt>
              <dd className="mt-0.5 tabular-nums text-sm font-bold text-[#182230]">
                2
              </dd>
            </div>
            <div className="px-4 py-2.5">
              <dt className="text-[#475569]">Applicants</dt>
              <dd className="mt-0.5 tabular-nums text-sm font-bold text-[#182230]">
                3
              </dd>
            </div>
            <div className="px-4 py-2.5">
              <dt className="text-[#475569]">Shortlisted</dt>
              <dd className="mt-0.5 tabular-nums text-sm font-bold text-[#15803D]">
                1
              </dd>
            </div>
          </dl>
        </div>

        <section
          aria-labelledby="civic-applicant-table-title"
          className="mt-6 rounded-lg border border-[#E2E8F0] bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 py-3.5">
            <h2
              id="civic-applicant-table-title"
              className="font-display text-base font-semibold text-[#182230]"
            >
              Candidate Triage Queue
            </h2>
            <div className="flex items-center gap-2">
              <label htmlFor="civic-role-filter" className="sr-only">
                Filter by status
              </label>
              <select
                id="civic-role-filter"
                className="min-h-9 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm text-[#182230]"
                defaultValue="all"
              >
                <option value="all">All statuses</option>
                <option value="Submitted">Submitted</option>
                <option value="Under review">Under review</option>
                <option value="Shortlisted">Shortlisted</option>
              </select>
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="civic-applicant-table-title"
            className="table-scroll-region"
          >
            <table className="responsive-table w-full border-collapse text-left text-sm">
              <caption className="sr-only">
                Applicants for Frontend Engineering Intern with verified skills and
                status controls
              </caption>
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Candidate
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Platform-Verified Skills
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Match
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Resume
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Pipeline Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {SAMPLE_APPLICANTS.map((cand) => (
                  <tr key={cand.id} className="hover:bg-[#F8FAFC]">
                    <th scope="row" className="px-4 py-3.5 font-medium text-[#182230]">
                      <div>{cand.name}</div>
                      <div className="mt-0.5 text-xs font-normal text-[#475569]">
                        {cand.college}
                      </div>
                    </th>
                    <td data-label="Verified skills" className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {cand.verifiedSkills.map((s) => (
                          <span
                            key={s}
                            className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-[#182230]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td
                      data-label="Match"
                      className="tabular-nums px-4 py-3.5 font-semibold text-[#2457D6]"
                    >
                      {cand.matchScore}%
                    </td>
                    <td data-label="Resume" className="px-4 py-3.5">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#2457D6] hover:underline"
                      >
                        <DocumentArrowDownIcon
                          className="h-4 w-4"
                          aria-hidden="true"
                        />
                        <span>PDF</span>
                      </button>
                    </td>
                    <td data-label="Pipeline status" className="px-4 py-3.5">
                      <label htmlFor={`status-${cand.id}`} className="sr-only">
                        Update status for {cand.name}
                      </label>
                      <select
                        id={`status-${cand.id}`}
                        value={statuses[cand.id]}
                        onChange={(e) =>
                          setStatuses((prev) => ({
                            ...prev,
                            [cand.id]: e.target.value,
                          }))
                        }
                        className="min-h-9 rounded-md border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#182230]"
                      >
                        <option value="Submitted">Submitted</option>
                        <option value="Under review">Under review</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

function CivicAdmin() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#182230]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 sm:gap-6">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open governance navigation"
              aria-expanded={drawerOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E2E8F0] text-[#182230] md:hidden"
            >
              <Bars3Icon className="h-5 w-5" aria-hidden="true" />
            </button>
            <PrashikshanWordmark subtitle="Platform Governance" />
            <nav
              aria-label="Admin navigation"
              className="hidden items-center gap-5 text-sm font-medium text-[#475569] md:flex"
            >
              <a
                href="#queue"
                className="border-b-2 border-[#2457D6] pb-1 text-[#2457D6]"
              >
                Moderation Queue
              </a>
              <a href="#companies" className="pb-1 hover:text-[#182230]">
                Companies
              </a>
              <a href="#users" className="pb-1 hover:text-[#182230]">
                Users
              </a>
              <a href="#audit" className="pb-1 hover:text-[#182230]">
                Audit Trail
              </a>
            </nav>
          </div>
          <button
            type="button"
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#182230] hover:bg-[#F7F8FA] sm:px-3.5 sm:text-sm"
          >
            <DocumentArrowDownIcon className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </header>

      <ConceptDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Platform Governance"
      >
        <nav aria-label="Admin mobile navigation" className="flex flex-col gap-1">
          <a
            href="#queue"
            onClick={() => setDrawerOpen(false)}
            className="rounded-md bg-[#EFF6FF] px-3 py-2.5 text-sm font-medium text-[#2457D6]"
          >
            Moderation Queue
          </a>
          <a
            href="#companies"
            onClick={() => setDrawerOpen(false)}
            className="rounded-md px-3 py-2.5 text-sm font-medium text-[#475569]"
          >
            Companies
          </a>
          <a
            href="#users"
            onClick={() => setDrawerOpen(false)}
            className="rounded-md px-3 py-2.5 text-sm font-medium text-[#475569]"
          >
            Users
          </a>
          <a
            href="#audit"
            onClick={() => setDrawerOpen(false)}
            className="rounded-md px-3 py-2.5 text-sm font-medium text-[#475569]"
          >
            Audit Trail
          </a>
        </nav>
      </ConceptDrawer>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
              Governance &amp; Verification Ledger
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Every verification and moderation decision is written to an immutable
              audit log.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#182230]">
              <ShieldCheckIcon className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
              <span>Firestore rules: Default deny</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#182230]">
              <UserGroupIcon className="h-4 w-4 text-[#2457D6]" aria-hidden="true" />
              <span className="tabular-nums">3 items pending review</span>
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section
            aria-labelledby="civic-admin-queue"
            className="rounded-lg border border-[#E2E8F0] bg-white lg:col-span-8"
          >
            <div className="border-b border-[#E2E8F0] px-4 py-3.5">
              <h2
                id="civic-admin-queue"
                className="font-display text-base font-semibold text-[#182230]"
              >
                Verification &amp; Moderation Queue
              </h2>
            </div>
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="civic-admin-queue"
              className="table-scroll-region"
            >
              <table className="responsive-table w-full border-collapse text-left text-sm">
                <caption className="sr-only">
                  Pending company verification and flagged opportunity queue
                </caption>
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Entity
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Category
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Decision
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {SAMPLE_ADMIN_QUEUE.map((item) => (
                    <tr key={item.id}>
                      <th scope="row" className="px-4 py-3.5 font-medium text-[#182230]">
                        <div>{item.entity}</div>
                        <div className="mt-0.5 text-xs font-normal text-[#475569]">
                          {item.detail}
                        </div>
                      </th>
                      <td
                        data-label="Category"
                        className="px-4 py-3.5 text-xs font-medium text-[#475569]"
                      >
                        {item.type}
                      </td>
                      <td data-label="Status" className="px-4 py-3.5">
                        <StatusBadge status={item.status} />
                      </td>
                      <td data-label="Decision" className="px-4 py-3.5 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            className="min-h-8 rounded border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7]"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="min-h-8 rounded border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <aside
            aria-labelledby="civic-audit-title"
            className="rounded-lg border border-[#E2E8F0] bg-white lg:col-span-4"
          >
            <div className="border-b border-[#E2E8F0] px-4 py-3.5">
              <h2
                id="civic-audit-title"
                className="font-display text-base font-semibold text-[#182230]"
              >
                Recent Audit Trail
              </h2>
            </div>
            <ol className="divide-y divide-[#E2E8F0] px-4">
              {SAMPLE_AUDIT_LOGS.map((log) => (
                <li key={log.id} className="py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#182230]">
                      {log.action}
                    </span>
                    <span className="tabular-nums text-[#475569]">
                      {log.timestamp}
                    </span>
                  </div>
                  <p className="mt-1 text-[#475569]">
                    Target: <span className="font-medium text-[#182230]">{log.target}</span>{" "}
                    by {log.actor}
                  </p>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </main>
    </div>
  );
}

export function CivicLedgerConcept({ surface }) {
  if (surface === "student") return <CivicStudent />;
  if (surface === "industry") return <CivicIndustry />;
  if (surface === "admin") return <CivicAdmin />;
  return <CivicLanding />;
}
