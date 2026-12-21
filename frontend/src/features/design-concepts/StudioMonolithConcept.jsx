import { useState } from "react";
import {
  AcademicCapIcon,
  Bars3Icon,
  BriefcaseIcon,
  CheckCircleIcon,
  ClipboardDocumentListIcon,
  DocumentArrowDownIcon,
  MagnifyingGlassIcon,
  ShieldExclamationIcon,
  UserCircleIcon,
  XMarkIcon,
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

function MonolithLanding() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState(1);

  const choices = [
    "Returns 400 with client-supplied percentage stored directly",
    "Grades answers on server from stored rubric and writes verifiedSkills",
    "Stores correctOptionIndex in sessionStorage for instant UI feedback",
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="bg-[#0F172A] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <a href="#monolith-main" className="focus-visible:rounded-[6px]">
            <PrashikshanWordmark
              accentColor="#60A5FA"
              inkColor="#FFFFFF"
              subtitle="Engineering Talent Platform"
              subtitleColor="#94A3B8"
            />
          </a>
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex"
          >
            <a href="#monolith-specimen" className="hover:text-white">
              Assessments
            </a>
            <a href="#monolith-tracks" className="hover:text-white">
              Role workflows
            </a>
          </nav>
          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              className="min-h-10 rounded-[6px] border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-100 hover:bg-slate-800"
            >
              Sign in
            </button>
            <button
              type="button"
              className="min-h-10 rounded-[6px] bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Get started
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-slate-700 text-white md:hidden"
          >
            <Bars3Icon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <ConceptDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Prashikshan"
        dark
      >
        <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
          <a
            href="#monolith-specimen"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-[6px] px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Assessments
          </a>
          <a
            href="#monolith-tracks"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-[6px] px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Role workflows
          </a>
          <hr className="my-2 border-slate-800" />
          <button
            type="button"
            className="min-h-11 rounded-[6px] border border-slate-700 px-4 py-2.5 text-sm font-medium text-white"
          >
            Sign in
          </button>
          <button
            type="button"
            className="min-h-11 rounded-[6px] bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Get started
          </button>
        </nav>
      </ConceptDrawer>

      <main id="monolith-main" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h1 className="font-display text-3xl font-extrabold tracking-[-0.025em] text-[#0F172A] sm:text-5xl sm:leading-[1.08]">
              Skill verification before the first interview.
            </h1>
            <p className="mt-5 max-w-[58ch] text-base leading-relaxed text-[#475569] sm:text-lg">
              Built for engineering students and technical hiring teams. Prepare
              with structured roadmaps, earn server-graded skill credentials, and
              apply to verified roles with zero guesswork.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                className="min-h-11 rounded-[6px] bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B]"
              >
                Enter Student Workspace
              </button>
              <button
                type="button"
                className="min-h-11 rounded-[6px] border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                Open Hiring Desk
              </button>
            </div>
          </div>

          <section
            id="monolith-specimen"
            aria-labelledby="monolith-specimen-heading"
            className="rounded-[6px] border border-[#0F172A] bg-[#0F172A] p-5 text-slate-100 lg:col-span-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h2
                id="monolith-specimen-heading"
                className="font-display text-sm font-semibold text-white"
              >
                Server-Graded Assessment Specimen · v2.0
              </h2>
              <span className="tabular-nums rounded-[6px] bg-slate-800 px-2.5 py-1 text-xs font-medium text-[#93C5FD]">
                Pass threshold: 80%
              </span>
            </div>
            <fieldset className="mt-4">
              <legend className="text-sm font-medium leading-relaxed text-slate-100">
                When a student submits an assessment, how are verification badges
                awarded?
              </legend>
              <div className="mt-3 space-y-2">
                {choices.map((choice, idx) => (
                  <label
                    key={choice}
                    className={`flex cursor-pointer items-start gap-3 rounded-[6px] border p-3 text-xs leading-relaxed ui-transition ${
                      selectedChoice === idx
                        ? "border-[#60A5FA] bg-slate-800/90 text-white"
                        : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <input
                      type="radio"
                      name="specimen-question"
                      checked={selectedChoice === idx}
                      onChange={() => setSelectedChoice(idx)}
                      className="mt-0.5 h-4 w-4 accent-[#2563EB]"
                    />
                    <span>{choice}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs text-slate-400">
              <span>Answer keys stay server-side until submission</span>
              <span className="font-medium text-[#4ADE80]">
                {selectedChoice === 1 ? "Rubric match" : "Check selection"}
              </span>
            </div>
          </section>
        </div>

        <section
          id="monolith-tracks"
          aria-labelledby="monolith-tracks-heading"
          className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2"
        >
          <h2 id="monolith-tracks-heading" className="sr-only">
            Platform Role Tracks
          </h2>
          <article className="rounded-[6px] border border-[#CBD5E1] bg-white p-6">
            <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-[#0F172A]">
              Student Readiness Track
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Build a verified profile with PDF/DOCX resume storage, step-tracked
              learning roadmaps, and deterministic match scores for every open role.
            </p>
          </article>
          <article className="rounded-[6px] border border-[#CBD5E1] bg-white p-6">
            <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-[#0F172A]">
              Industry Recruitment Track
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Publish draft-to-live opportunities, inspect verified applicant skill
              matrices, and transition candidates through auditable review stages.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}

function MonolithStudent() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = [
    { label: "Workbench", icon: AcademicCapIcon, active: true },
    { label: "Opportunities", icon: BriefcaseIcon, active: false },
    { label: "Roadmaps & Tests", icon: CheckCircleIcon, active: false },
    { label: "Applications", icon: ClipboardDocumentListIcon, active: false },
    { label: "Profile", icon: UserCircleIcon, active: false },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <aside className="hidden w-60 shrink-0 bg-[#0F172A] text-slate-100 lg:flex lg:flex-col">
          <div className="border-b border-slate-800 px-5 py-4">
            <PrashikshanWordmark
              accentColor="#60A5FA"
              inkColor="#FFFFFF"
              subtitle="Student Workbench"
              subtitleColor="#94A3B8"
            />
          </div>
          <nav aria-label="Student navigation" className="flex-1 space-y-1 p-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  className={`flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2.5 text-left text-sm font-medium ui-transition ${
                    item.active
                      ? "bg-[#2563EB] text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
          <div className="border-t border-slate-800 p-4 text-xs">
            <p className="font-semibold text-white">{SAMPLE_STUDENT.name}</p>
            <p className="mt-0.5 text-slate-400">{SAMPLE_STUDENT.course}</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 py-3.5 lg:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open student navigation"
                aria-expanded={drawerOpen}
                className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] bg-[#0F172A] text-white lg:hidden"
              >
                <Bars3Icon className="h-5 w-5" aria-hidden="true" />
              </button>
              <h1 className="font-display text-xl font-bold tracking-[-0.025em] text-[#0F172A]">
                Student Workbench
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#475569]">Profile readiness</span>
                <div className="h-2 w-24 overflow-hidden rounded-full bg-[#E2E8F0]">
                  <div
                    className="h-full bg-[#2563EB]"
                    style={{ width: `${SAMPLE_STUDENT.profileCompletion}%` }}
                  />
                </div>
                <span className="tabular-nums font-semibold text-[#0F172A]">
                  {SAMPLE_STUDENT.profileCompletion}%
                </span>
              </div>
            </div>
          </header>

          <ConceptDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            title="Student Workbench"
            dark
          >
            <nav aria-label="Student mobile navigation" className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className={`flex min-h-11 w-full items-center gap-3 rounded-[6px] px-3 py-2 text-left text-sm font-medium ${
                      item.active
                        ? "bg-[#2563EB] text-white"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </ConceptDrawer>

          <main className="grid flex-1 grid-cols-1 gap-6 p-4 lg:grid-cols-12 lg:p-6">
            <div className="space-y-6 lg:col-span-7">
              <section
                aria-labelledby="monolith-roadmap-heading"
                className="rounded-[6px] border border-[#CBD5E1] bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <h2
                    id="monolith-roadmap-heading"
                    className="font-display text-base font-bold tracking-[-0.02em]"
                  >
                    Active Roadmap: {SAMPLE_STUDENT.roadmap.skill}
                  </h2>
                  <span className="tabular-nums text-xs font-semibold text-[#2563EB]">
                    {SAMPLE_STUDENT.roadmap.completedSteps} /{" "}
                    {SAMPLE_STUDENT.roadmap.totalSteps} steps
                  </span>
                </div>
                <ul className="mt-3 divide-y divide-[#E2E8F0]">
                  {SAMPLE_STUDENT.roadmap.steps.map((step) => (
                    <li
                      key={step.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <span
                        className={
                          step.done
                            ? "font-medium text-[#0F172A]"
                            : "text-[#475569]"
                        }
                      >
                        {step.title}
                      </span>
                      <span
                        className={`shrink-0 text-xs font-semibold ${
                          step.done ? "text-[#15803D]" : "text-[#64748B]"
                        }`}
                      >
                        {step.done ? "Completed" : "Pending"}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section
                aria-labelledby="monolith-apps-heading"
                className="rounded-[6px] border border-[#CBD5E1] bg-white p-5"
              >
                <h2
                  id="monolith-apps-heading"
                  className="font-display text-base font-bold tracking-[-0.02em]"
                >
                  Submitted Applications
                </h2>
                <div className="mt-3 divide-y divide-[#E2E8F0]">
                  {SAMPLE_APPLICATIONS.map((app) => (
                    <div
                      key={app.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#0F172A]">{app.role}</p>
                        <p className="text-xs text-[#475569]">
                          {app.company} &middot; Applied{" "}
                          <span className="tabular-nums">{app.submittedAt}</span>
                        </p>
                      </div>
                      <span className="rounded-[6px] border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0F172A]">
                        {app.status}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <aside
              aria-labelledby="monolith-matches-heading"
              className="space-y-3 lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2
                  id="monolith-matches-heading"
                  className="font-display text-base font-bold tracking-[-0.02em]"
                >
                  Recommended Roles
                </h2>
                <span className="text-xs text-[#475569]">Sorted by match</span>
              </div>
              <div className="space-y-3">
                {SAMPLE_OPPORTUNITIES.map((opp) => (
                  <article
                    key={opp.id}
                    className="rounded-[6px] border border-[#CBD5E1] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#0F172A]">
                        {opp.title}
                      </h3>
                      <span className="tabular-nums shrink-0 rounded-[6px] bg-[#0F172A] px-2 py-0.5 text-xs font-semibold text-white">
                        {opp.matchScore}%
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#475569]">
                      {opp.company} &middot; {opp.workMode}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="tabular-nums text-xs font-medium text-[#0F172A]">
                        {opp.stipend}
                      </span>
                      <button
                        type="button"
                        className="min-h-8 rounded-[6px] bg-[#2563EB] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                      >
                        Inspect role
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </aside>
          </main>
        </div>
      </div>
    </div>
  );
}

function MonolithIndustry() {
  const [selectedId, setSelectedId] = useState(SAMPLE_APPLICANTS[0].id);
  const selected =
    SAMPLE_APPLICANTS.find((c) => c.id === selectedId) || SAMPLE_APPLICANTS[0];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="bg-[#0F172A] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <PrashikshanWordmark
            accentColor="#60A5FA"
            inkColor="#FFFFFF"
            subtitle="Hiring Desk"
            subtitleColor="#94A3B8"
          />
          <button
            type="button"
            className="min-h-9 rounded-[6px] bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            New opportunity
          </button>
        </div>
      </header>

      <nav
        aria-label="Industry workspace sections"
        className="border-b border-[#E2E8F0] bg-white"
      >
        <div className="mx-auto flex max-w-6xl gap-6 overflow-x-auto px-4 text-sm font-medium sm:px-6">
          <a
            href="#applicants"
            className="shrink-0 border-b-2 border-[#0F172A] py-3 font-semibold text-[#0F172A]"
          >
            Applicants (3)
          </a>
          <a
            href="#roles"
            className="shrink-0 py-3 text-[#475569] hover:text-[#0F172A]"
          >
            Published Roles (2)
          </a>
          <a
            href="#talent"
            className="shrink-0 py-3 text-[#475569] hover:text-[#0F172A]"
          >
            Opt-in Talent
          </a>
          <a
            href="#company"
            className="shrink-0 py-3 text-[#475569] hover:text-[#0F172A]"
          >
            Company Profile
          </a>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0F172A]">
              Candidate Evaluation Desk
            </h1>
            <p className="text-sm text-[#475569]">
              Role: Frontend Engineering Intern &middot; Kaveri Systems Pvt. Ltd.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <label htmlFor="monolith-search-cand" className="sr-only">
              Search applicants
            </label>
            <MagnifyingGlassIcon
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              id="monolith-search-cand"
              type="search"
              placeholder="Filter by candidate or skill"
              className="min-h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-white py-1.5 pr-3 pl-9 text-sm text-[#0F172A]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section
            aria-label="Applicant list"
            className="space-y-2.5 lg:col-span-5"
          >
            {SAMPLE_APPLICANTS.map((cand) => (
              <button
                key={cand.id}
                type="button"
                onClick={() => setSelectedId(cand.id)}
                className={`w-full rounded-[6px] border p-4 text-left ui-transition ${
                  cand.id === selected.id
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#94A3B8]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold">
                    {cand.name}
                  </span>
                  <span
                    className={`tabular-nums rounded-[6px] px-2 py-0.5 text-xs font-semibold ${
                      cand.id === selected.id
                        ? "bg-[#2563EB] text-white"
                        : "bg-[#F1F5F9] text-[#0F172A]"
                    }`}
                  >
                    {cand.matchScore}% match
                  </span>
                </div>
                <p
                  className={`mt-1 text-xs ${
                    cand.id === selected.id ? "text-slate-300" : "text-[#475569]"
                  }`}
                >
                  {cand.college} &middot; {cand.status}
                </p>
              </button>
            ))}
          </section>

          <section
            aria-label="Candidate evaluation sheet"
            className="rounded-[6px] border border-[#CBD5E1] bg-white p-5 lg:col-span-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="font-display text-xl font-bold tracking-[-0.02em]">
                  {selected.name}
                </h2>
                <p className="mt-0.5 text-sm text-[#475569]">
                  {selected.college} &middot; Applied{" "}
                  <span className="tabular-nums">{selected.submittedAt}</span>
                </p>
              </div>
              <button
                type="button"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <DocumentArrowDownIcon className="h-4 w-4" aria-hidden="true" />
                <span>{selected.resumeFile}</span>
              </button>
            </div>

            <div className="mt-4">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                Platform-Assessed Credentials
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {selected.verifiedSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-[6px] border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1 text-xs font-semibold text-[#15803D]"
                  >
                    <CheckBadgeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{skill}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 border-t border-[#E2E8F0] pt-4">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                Stage Transition
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {["Under review", "Shortlisted", "Accepted", "Rejected"].map(
                  (stage) => (
                    <button
                      key={stage}
                      type="button"
                      className={`min-h-9 rounded-[6px] border px-3 py-1.5 text-xs font-semibold ${
                        selected.status === stage
                          ? "border-[#0F172A] bg-[#0F172A] text-white"
                          : "border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {stage}
                    </button>
                  )
                )}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function MonolithAdmin() {
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [selectedQueue, setSelectedQueue] = useState(SAMPLE_ADMIN_QUEUE[0]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="bg-[#0F172A] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <PrashikshanWordmark
            accentColor="#60A5FA"
            inkColor="#FFFFFF"
            subtitle="Governance Console"
            subtitleColor="#94A3B8"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInspectorOpen((v) => !v)}
              className="min-h-9 rounded-[6px] border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              {inspectorOpen ? "Hide inspector" : "Show inspector"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-[-0.025em]">
              Moderation &amp; Audit Inspector
            </h1>
            <p className="text-sm text-[#475569]">
              Select any item in the queue to inspect verification details and
              audit history.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section
            aria-labelledby="monolith-admin-table"
            className={`rounded-[6px] border border-[#CBD5E1] bg-white ${
              inspectorOpen ? "lg:col-span-7" : "lg:col-span-12"
            }`}
          >
            <div className="border-b border-[#E2E8F0] px-4 py-3">
              <h2
                id="monolith-admin-table"
                className="font-display text-sm font-bold"
              >
                Pending Governance Actions
              </h2>
            </div>
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="monolith-admin-table"
              className="table-scroll-region"
            >
              <table className="responsive-table w-full border-collapse text-left text-sm">
                <caption className="sr-only">
                  Admin moderation and company verification items
                </caption>
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Entity
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Type
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Submitted
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Inspect
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {SAMPLE_ADMIN_QUEUE.map((item) => (
                    <tr
                      key={item.id}
                      className={
                        selectedQueue.id === item.id ? "bg-[#EFF6FF]" : ""
                      }
                    >
                      <th scope="row" className="px-4 py-3 font-medium">
                        {item.entity}
                      </th>
                      <td data-label="Type" className="px-4 py-3 text-xs text-[#475569]">
                        {item.type}
                      </td>
                      <td
                        data-label="Submitted"
                        className="tabular-nums px-4 py-3 text-xs text-[#475569]"
                      >
                        {item.submittedAt}
                      </td>
                      <td data-label="Action" className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedQueue(item);
                            setInspectorOpen(true);
                          }}
                          className="rounded-[6px] border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {inspectorOpen ? (
            <aside
              aria-label="Audit inspector drawer"
              className="rounded-[6px] border border-[#0F172A] bg-white p-5 lg:col-span-5"
            >
              <div className="flex items-start justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    {selectedQueue.entity}
                  </h2>
                  <p className="text-xs text-[#475569]">
                    {selectedQueue.type} &middot; {selectedQueue.detail}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectorOpen(false)}
                  aria-label="Close audit inspector"
                  className="rounded-[6px] p-1 text-[#475569] hover:bg-[#F1F5F9]"
                >
                  <XMarkIcon className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  className="min-h-9 flex-1 rounded-[6px] bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Verify &amp; Approve
                </button>
                <button
                  type="button"
                  className="min-h-9 flex-1 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#B91C1C]"
                >
                  Flag / Reject
                </button>
              </div>

              <div className="mt-5 border-t border-[#E2E8F0] pt-4">
                <h3 className="flex items-center gap-1.5 font-display text-xs font-bold text-[#0F172A]">
                  <ShieldExclamationIcon className="h-4 w-4" aria-hidden="true" />
                  <span>Recent Audit Log Events</span>
                </h3>
                <ul className="mt-3 space-y-2.5 text-xs">
                  {SAMPLE_AUDIT_LOGS.map((log) => (
                    <li
                      key={log.id}
                      className="rounded-[6px] bg-[#F8FAFC] p-2.5"
                    >
                      <div className="flex justify-between gap-2 font-semibold text-[#0F172A]">
                        <span>{log.action}</span>
                        <span className="tabular-nums font-normal text-[#475569]">
                          {log.timestamp}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[#475569]">{log.target}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          ) : null}
        </div>
      </main>
    </div>
  );
}

export function StudioMonolithConcept({ surface }) {
  if (surface === "student") return <MonolithStudent />;
  if (surface === "industry") return <MonolithIndustry />;
  if (surface === "admin") return <MonolithAdmin />;
  return <MonolithLanding />;
}
