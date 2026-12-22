import { Link } from "react-router-dom";
import {
  AcademicCapIcon,
  ArrowRightIcon,
  BriefcaseIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import { PrashikshanLogo } from "../../components/brand/PrashikshanLogo";
import { Button } from "../../components/ui";

const WORKSPACES = [
  {
    icon: AcademicCapIcon,
    role: "For Students",
    title: "Discover internships and build verified skills",
    points: [
      "Search open, approved internships and industry projects with clear eligibility and deadlines.",
      "Apply once with your profile and PDF/DOCX resume, then track status from Submitted to Accepted.",
      "Complete server-graded skill assessments labeled honestly as platform-assessed skills.",
    ],
  },
  {
    icon: BriefcaseIcon,
    role: "For Industry Partners",
    title: "Publish roles and manage candidate pipelines",
    points: [
      "Draft, preview, publish, close, and archive opportunities owned strictly by your organization.",
      "Review applicants with transparent skill-overlap explanations and authorized resume access.",
      "Record shortlists, decisions, and recruitment notes synced straight to each student's dashboard.",
    ],
  },
  {
    icon: ShieldCheckIcon,
    role: "For Administrators",
    title: "Govern trust, verification, and platform reporting",
    points: [
      "Verify industry organizations and moderate opportunity listings before publication.",
      "Suspend or archive accounts with immediate session revocation and immutable audit logs.",
      "Inspect live platform metrics and export sanitized CSV reports—zero invented statistics.",
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Build a truthful profile",
    detail:
      "Students list self-reported skills, academic details, and optional privacy-controlled resumes; companies submit verification details.",
  },
  {
    step: "02",
    title: "Match & apply",
    detail:
      "Deterministic skill-overlap matching surfaces open, non-expired roles with clear matched and missing skill explanations.",
  },
  {
    step: "03",
    title: "Review & collaborate",
    detail:
      "Recruiters track applicants across clear states while administrators keep listings verified and audited.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#182230]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link to="/" className="focus-visible:rounded-[6px]">
            <PrashikshanLogo />
          </Link>
          <nav aria-label="Primary navigation" className="flex items-center gap-2 sm:gap-3">
            <Link to="/login">
              <Button variant="secondary" size="sm">
                Sign in
              </Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Create account</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-[#E2E8F0] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.08em] text-[#2457D6] uppercase">
                Student-to-Industry Collaboration Platform
              </p>
              <h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-[#182230] sm:text-5xl sm:leading-[1.1]">
                Find industry projects. Build relevant skills. <span className="brand-hero-emphasis">Get hired.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#475569]">
                Prashikshan connects students, verified companies, and academic administrators
                around real internships, structured applications, explainable skill matching, and
                server-graded assessments.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/register?role=student">
                  <Button size="md">
                    Join as a student
                    <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link to="/register?role=industry">
                  <Button variant="secondary" size="md">
                    Partner as a company
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#182230]">
              A straightforward path from learning to hiring
            </h2>
            <p className="mt-2 text-sm text-[#64748B]">
              Every workflow is backed by server-enforced permissions and persisted records—no
              placeholder counts or opaque scoring.
            </p>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-[8px] border border-[#E2E8F0] bg-white p-6"
              >
                <span className="brand-accent-text font-mono text-xs font-semibold">
                  STEP {item.step}
                </span>
                <h3 className="mt-3 text-base font-semibold text-[#182230]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Three Role Workspaces */}
        <section className="border-t border-[#E2E8F0] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#182230]">
              Three dedicated workspaces, one coherent system
            </h2>
            <div className="mt-8 grid gap-6 lg:grid-cols-3">
              {WORKSPACES.map((ws) => (
                <article
                  key={ws.role}
                  className="flex flex-col rounded-[8px] border border-[#E2E8F0] bg-[#F7F8FA] p-6"
                >
                  <div className="flex items-center gap-2 text-[#2457D6]">
                    <ws.icon className="h-5 w-5" aria-hidden="true" />
                    <span className="text-xs font-semibold tracking-wide uppercase">{ws.role}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-[#182230]">{ws.title}</h3>
                  <ul className="mt-4 space-y-2.5 text-sm text-[#475569]">
                    {ws.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <span
                          className="brand-accent-fill mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                          aria-hidden="true"
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-[#F7F8FA]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-[#64748B] sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-medium text-[#182230]">Prashikshan</p>
            <p className="text-xs">Student-to-industry talent, projects, and skill verification.</p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-medium">
            <Link to="/login" className="hover:text-[#182230]">
              Sign in
            </Link>
            <Link to="/register?role=student" className="hover:text-[#182230]">
              Student registration
            </Link>
            <Link to="/register?role=industry" className="hover:text-[#182230]">
              Company registration
            </Link>
            <Link to="/design-concepts" className="hover:text-[#182230]">
              Design concepts
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
