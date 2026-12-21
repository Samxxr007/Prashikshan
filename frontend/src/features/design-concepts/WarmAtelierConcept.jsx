import { useState } from "react";
import {
  Bars3Icon,
  CheckIcon,
  ClipboardDocumentCheckIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon } from "@heroicons/react/20/solid";
import { PrashikshanWordmark } from "./PrashikshanBrand";
import { ConceptDrawer } from "./ConceptDrawer";
import {
  SAMPLE_ADMIN_QUEUE,
  SAMPLE_APPLICANTS,
  SAMPLE_APPLICATIONS,
  SAMPLE_OPPORTUNITIES,
  SAMPLE_STUDENT,
} from "./conceptData";

function AtelierLanding() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#1E242B]">
      <header className="border-b border-[#E5E2DC] bg-[#F6F5F1]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <a href="#atelier-main" className="focus-visible:rounded-lg">
            <PrashikshanWordmark
              accentColor="#0F766E"
              inkColor="#1E242B"
              subtitle="Academic &amp; Industry Studio"
              subtitleColor="#525C66"
            />
          </a>
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-[#525C66] md:flex"
          >
            <a href="#atelier-dossier" className="hover:text-[#1E242B]">
              Readiness Dossier
            </a>
            <a href="#atelier-overview" className="hover:text-[#1E242B]">
              How matching works
            </a>
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              className="min-h-10 rounded-[10px] border border-[#D6D1C7] bg-white px-4 py-2 text-sm font-medium text-[#1E242B] hover:bg-[#FAF9F6]"
            >
              Sign in
            </button>
            <button
              type="button"
              className="min-h-10 rounded-[10px] bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D655E]"
            >
              Start learning path
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#D6D1C7] bg-white text-[#1E242B] md:hidden"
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
            href="#atelier-dossier"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1E242B] hover:bg-[#F6F5F1]"
          >
            Readiness Dossier
          </a>
          <a
            href="#atelier-overview"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1E242B] hover:bg-[#F6F5F1]"
          >
            How matching works
          </a>
          <hr className="my-2 border-[#E5E2DC]" />
          <button
            type="button"
            className="min-h-11 rounded-[10px] border border-[#D6D1C7] px-4 py-2.5 text-sm font-medium text-[#1E242B]"
          >
            Sign in
          </button>
          <button
            type="button"
            className="min-h-11 rounded-[10px] bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Start learning path
          </button>
        </nav>
      </ConceptDrawer>

      <main id="atelier-main" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-[#1E242B] sm:text-5xl sm:leading-[1.12]">
              Where academic preparation meets verified industry roles.
            </h1>
            <p className="mt-5 max-w-[60ch] text-base leading-relaxed text-[#525C66] sm:text-lg">
              Prashikshan replaces unverified skill claims with calm, structured
              preparation. Students complete guided roadmaps, pass server-graded
              assessments, and apply transparently to verified engineering teams.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                className="min-h-11 rounded-[10px] bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D655E]"
              >
                Explore open roles
              </button>
              <button
                type="button"
                className="min-h-11 rounded-[10px] border border-[#D6D1C7] bg-white px-5 py-2.5 text-sm font-semibold text-[#1E242B] hover:bg-[#FAF9F6]"
              >
                For hiring teams
              </button>
            </div>
          </div>

          <section
            id="atelier-dossier"
            aria-labelledby="atelier-dossier-title"
            className="rounded-xl border border-[#E5E2DC] bg-white p-6 lg:col-span-5"
          >
            <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-3.5">
              <h2
                id="atelier-dossier-title"
                className="font-display text-base font-bold text-[#1E242B]"
              >
                Readiness Dossier Preview
              </h2>
              <span className="rounded-full bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-semibold text-[#0F766E]">
                Illustrative
              </span>
            </div>
            <ol className="mt-4 space-y-3">
              {SAMPLE_STUDENT.roadmap.steps.map((step, i) => (
                <li key={step.id} className="flex items-start gap-3 text-sm">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      step.done
                        ? "bg-[#0F766E] text-white"
                        : "border border-[#D6D1C7] bg-[#F6F5F1] text-[#525C66]"
                    }`}
                  >
                    {step.done ? (
                      <CheckIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span
                    className={
                      step.done ? "font-medium text-[#1E242B]" : "text-[#525C66]"
                    }
                  >
                    {step.title}
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-5 flex items-center justify-between rounded-[10px] bg-[#F6F5F1] px-4 py-3 text-xs">
              <span className="text-[#525C66]">Verified skill badge</span>
              <span className="tabular-nums font-semibold text-[#0F766E]">
                React &middot; 86% (v2.0)
              </span>
            </div>
          </section>
        </div>

        <section
          id="atelier-overview"
          aria-labelledby="atelier-overview-heading"
          className="mt-16 grid grid-cols-1 gap-8 border-t border-[#E5E2DC] pt-10 md:grid-cols-3"
        >
          <h2 id="atelier-overview-heading" className="sr-only">
            Core Platform Principles
          </h2>
          <div>
            <h3 className="font-display text-base font-bold text-[#1E242B]">
              Calm, Focused Preparation
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#525C66]">
              Study one technical skill at a time with persisted roadmap milestones
              and curated fallback curricula when offline.
            </p>
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#1E242B]">
              Explainable Skill Matching
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#525C66]">
              Every role card lists exact matched and missing skills rather than
              opaque numerical rankings.
            </p>
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#1E242B]">
              Protected Candidate Privacy
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#525C66]">
              Students control employer visibility, email disclosure, and whether
              resumes are shared only with active applications.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

function AtelierStudent() {
  const milestones = [
    {
      title: "Profile & Resume Attached",
      detail: `${SAMPLE_STUDENT.resume.fileName} (${SAMPLE_STUDENT.resume.sizeLabel})`,
      state: "done",
    },
    {
      title: "Verified Skill Credentials",
      detail: "React (86%), TypeScript (82%) — Platform assessed",
      state: "done",
    },
    {
      title: "Active Roadmap: Node.js API Architecture",
      detail: "3 of 5 milestones completed",
      state: "current",
    },
    {
      title: "Application Pipeline",
      detail: `${SAMPLE_APPLICATIONS.length} active applications submitted`,
      state: "upcoming",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#1E242B]">
      <header className="border-b border-[#E5E2DC] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <PrashikshanWordmark
            accentColor="#0F766E"
            inkColor="#1E242B"
            subtitle="Student Journey"
            subtitleColor="#525C66"
          />
          <nav
            aria-label="Student workspace navigation"
            className="flex flex-wrap items-center gap-4 text-sm font-medium text-[#525C66]"
          >
            <a href="#journey" className="font-semibold text-[#0F766E]">
              Journey
            </a>
            <a href="#roles" className="hover:text-[#1E242B]">
              Opportunities
            </a>
            <a href="#learning" className="hover:text-[#1E242B]">
              Roadmaps
            </a>
            <a href="#profile" className="hover:text-[#1E242B]">
              Profile
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8">
          <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#1E242B] sm:text-3xl">
            Welcome back, {SAMPLE_STUDENT.name}
          </h1>
          <p className="mt-1 text-sm text-[#525C66]">
            {SAMPLE_STUDENT.college} &middot; {SAMPLE_STUDENT.course}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section
            id="journey"
            aria-labelledby="atelier-journey-heading"
            className="rounded-xl border border-[#E5E2DC] bg-white p-6 lg:col-span-5"
          >
            <h2
              id="atelier-journey-heading"
              className="font-display text-base font-bold text-[#1E242B]"
            >
              Readiness Timeline
            </h2>
            <ol className="mt-5 space-y-5 border-l border-[#E5E2DC] pl-5">
              {milestones.map((m) => (
                <li key={m.title} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute top-1 -left-[25px] h-2.5 w-2.5 rounded-full ${
                      m.state === "done"
                        ? "bg-[#0F766E]"
                        : m.state === "current"
                        ? "bg-[#B45309]"
                        : "bg-[#D6D1C7]"
                    }`}
                  />
                  <h3 className="text-sm font-semibold text-[#1E242B]">
                    {m.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#525C66]">{m.detail}</p>
                </li>
              ))}
            </ol>
          </section>

          <section
            id="roles"
            aria-labelledby="atelier-roles-heading"
            className="space-y-4 lg:col-span-7"
          >
            <div className="flex items-center justify-between">
              <h2
                id="atelier-roles-heading"
                className="font-display text-base font-bold text-[#1E242B]"
              >
                Recommended Opportunities
              </h2>
              <span className="text-xs text-[#525C66]">
                Sorted by verified skill overlap
              </span>
            </div>

            {SAMPLE_OPPORTUNITIES.map((opp) => (
              <article
                key={opp.id}
                className="rounded-xl border border-[#E5E2DC] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#1E242B]">
                      {opp.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#525C66]">
                      {opp.company} &middot; {opp.workMode} &middot;{" "}
                      <span className="tabular-nums">{opp.stipend}</span>
                    </p>
                  </div>
                  <span className="tabular-nums rounded-full bg-[#F0FDFA] px-3 py-1 text-xs font-semibold text-[#0F766E]">
                    {opp.matchScore}% skill match
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#525C66]">
                  {opp.description}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2DC] pt-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    {opp.matchedSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-[#F0FDFA] px-2 py-0.5 text-xs font-medium text-[#0F766E]"
                      >
                        {s}
                      </span>
                    ))}
                    {opp.missingSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-xs font-medium text-[#B45309]"
                      >
                        Gap: {s}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="min-h-9 rounded-[10px] bg-[#0F766E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0D655E]"
                  >
                    Review &amp; apply
                  </button>
                </div>
              </article>
            ))}
          </section>
        </div>
      </main>
    </div>
  );
}

function AtelierIndustry() {
  const [selectedRole, setSelectedRole] = useState("Frontend Engineering Intern");
  const roles = [
    { title: "Frontend Engineering Intern", status: "Published", applicants: 3 },
    { title: "QA Automation Intern", status: "Published", applicants: 0 },
    { title: "Design Systems Apprentice", status: "Draft", applicants: 0 },
  ];

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#1E242B]">
      <header className="border-b border-[#E5E2DC] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <PrashikshanWordmark
            accentColor="#0F766E"
            inkColor="#1E242B"
            subtitle="Hiring Studio"
            subtitleColor="#525C66"
          />
          <button
            type="button"
            className="min-h-10 rounded-[10px] bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D655E]"
          >
            Create opportunity
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="font-display text-2xl font-bold tracking-[-0.025em]">
          Split-Desk Applicant Review
        </h1>
        <p className="mt-1 text-sm text-[#525C66]">
          Kaveri Systems Pvt. Ltd. &middot; Verified employer workspace
        </p>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside
            aria-label="Opportunity switcher"
            className="space-y-2.5 lg:col-span-4"
          >
            {roles.map((r) => (
              <button
                key={r.title}
                type="button"
                onClick={() => setSelectedRole(r.title)}
                className={`w-full rounded-xl border p-4 text-left ui-transition ${
                  selectedRole === r.title
                    ? "border-[#0F766E] bg-white ring-1 ring-[#0F766E]"
                    : "border-[#E5E2DC] bg-white hover:border-[#D6D1C7]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#1E242B]">
                    {r.title}
                  </span>
                  <span className="tabular-nums text-xs font-semibold text-[#0F766E]">
                    {r.applicants}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#525C66]">{r.status}</p>
              </button>
            ))}
          </aside>

          <section
            aria-label="Applicants for selected role"
            className="space-y-3 lg:col-span-8"
          >
            {SAMPLE_APPLICANTS.map((cand) => (
              <article
                key={cand.id}
                className="rounded-xl border border-[#E5E2DC] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#1E242B]">
                      {cand.name}
                    </h2>
                    <p className="text-xs text-[#525C66]">{cand.college}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums rounded-full bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-semibold text-[#0F766E]">
                      {cand.matchScore}% match
                    </span>
                    <span className="rounded-full border border-[#E5E2DC] bg-[#F6F5F1] px-2.5 py-0.5 text-xs font-medium text-[#1E242B]">
                      {cand.status}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2DC] pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {cand.verifiedSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-[#F6F5F1] px-2.5 py-1 text-xs font-medium text-[#1E242B]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-[10px] border border-[#D6D1C7] px-3 py-1.5 text-xs font-medium text-[#1E242B] hover:bg-[#FAF9F6]"
                    >
                      <DocumentTextIcon className="h-4 w-4" aria-hidden="true" />
                      <span>Resume</span>
                    </button>
                    <button
                      type="button"
                      className="min-h-9 rounded-[10px] bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D655E]"
                    >
                      Shortlist
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        </div>
      </main>
    </div>
  );
}

function AtelierAdmin() {
  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#1E242B]">
      <header className="border-b border-[#E5E2DC] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <PrashikshanWordmark
            accentColor="#0F766E"
            inkColor="#1E242B"
            subtitle="Trust &amp; Governance"
            subtitleColor="#525C66"
          />
          <button
            type="button"
            className="min-h-10 rounded-[10px] border border-[#D6D1C7] bg-white px-4 py-2 text-xs font-semibold text-[#1E242B]"
          >
            Export governance report
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-[-0.025em]">
              Verification Checklist
            </h1>
            <p className="mt-1 text-sm text-[#525C66]">
              Review employer credentials and flagged listings before they reach
              student feeds.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-[#1E242B] ring-1 ring-[#E5E2DC]">
            <ClipboardDocumentCheckIcon
              className="h-4 w-4 text-[#0F766E]"
              aria-hidden="true"
            />
            <span className="tabular-nums">3 actions awaiting review</span>
          </span>
        </div>

        <div className="space-y-3">
          {SAMPLE_ADMIN_QUEUE.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-4 rounded-xl border border-[#E5E2DC] bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <CheckCircleIcon
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="font-display text-base font-bold text-[#1E242B]">
                    {item.entity}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#525C66]">
                    {item.type} &middot; {item.detail} &middot; Submitted{" "}
                    <span className="tabular-nums">{item.submittedAt}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="min-h-10 rounded-[10px] bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D655E]"
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="min-h-10 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-xs font-semibold text-[#B91C1C]"
                >
                  Decline
                </button>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

export function WarmAtelierConcept({ surface }) {
  if (surface === "student") return <AtelierStudent />;
  if (surface === "industry") return <AtelierIndustry />;
  if (surface === "admin") return <AtelierAdmin />;
  return <AtelierLanding />;
}
