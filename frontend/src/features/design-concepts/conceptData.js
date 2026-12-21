export const CONCEPT_METADATA = [
  {
    id: "civic-ledger",
    name: "Civic Ledger",
    summary:
      "Institutional light-first clarity (#F7F8FA / #FFFFFF / #2457D6) with hairline rules and tabular numerals.",
  },
  {
    id: "studio-monolith",
    name: "Studio Monolith",
    summary:
      "Anchored #0F172A structural navigation frame paired with crisp #F8FAFC work surfaces and 6px architectural geometry.",
  },
  {
    id: "warm-atelier",
    name: "Warm Atelier",
    summary:
      "Warm stone #F6F5F1 canvas, deep mineral teal #0F766E accents, 12px radii, and calm editorial hierarchy.",
  },
];

export const SURFACE_METADATA = [
  { id: "landing", label: "Landing" },
  { id: "student", label: "Student Workspace" },
  { id: "industry", label: "Industry Workspace" },
  { id: "admin", label: "Admin Console" },
];

export const SAMPLE_STUDENT = {
  name: "Aarav Kulkarni",
  college: "Pune Institute of Engineering",
  course: "B.Tech Computer Science, Sem 6",
  profileCompletion: 85,
  resume: {
    fileName: "Aarav_Kulkarni_Resume.pdf",
    sizeLabel: "412 KB",
    uploadedAt: "2026-12-18",
  },
  verifiedSkills: [
    {
      skill: "React",
      score: 86,
      threshold: 80,
      version: "v2.0",
      verifiedAt: "2026-12-14",
      status: "Platform assessed",
    },
    {
      skill: "TypeScript",
      score: 82,
      threshold: 80,
      version: "v2.0",
      verifiedAt: "2026-12-16",
      status: "Platform assessed",
    },
  ],
  roadmap: {
    skill: "Node.js API Architecture",
    completedSteps: 3,
    totalSteps: 5,
    steps: [
      { id: "s1", title: "HTTP Lifecycle & Express Middleware", done: true },
      { id: "s2", title: "Schema Validation with Zod", done: true },
      { id: "s3", title: "Transactional Data Modeling", done: true },
      { id: "s4", title: "JWT Session Revocation Patterns", done: false },
      { id: "s5", title: "Readiness Assessment (80% pass)", done: false },
    ],
  },
};

export const SAMPLE_OPPORTUNITIES = [
  {
    id: "opp-1",
    title: "Frontend Engineering Intern",
    company: "Kaveri Systems Pvt. Ltd.",
    companyVerified: true,
    type: "Internship",
    workMode: "Hybrid · Pune",
    duration: "16 weeks",
    stipend: "INR 22,000 / mo",
    deadline: "2027-01-18",
    matchScore: 67,
    matchedSkills: ["React", "TypeScript"],
    missingSkills: ["Accessibility Testing"],
    requiredSkills: ["React", "TypeScript", "Accessibility Testing"],
    description:
      "Work alongside the product engineering team to build accessible data tables, form workflows, and unit-tested React interfaces.",
  },
  {
    id: "opp-2",
    title: "Full-Stack Product Fellowship",
    company: "Narmada Civic Tech",
    companyVerified: true,
    type: "Fellowship",
    workMode: "Remote · India",
    duration: "12 weeks",
    stipend: "INR 18,000 / mo",
    deadline: "2027-01-25",
    matchScore: 100,
    matchedSkills: ["React", "TypeScript"],
    missingSkills: [],
    requiredSkills: ["React", "TypeScript"],
    description:
      "Build public-interest procurement dashboards with clean REST API contracts, semantic HTML, and automated test coverage.",
  },
  {
    id: "opp-3",
    title: "Backend API Reliability Intern",
    company: "Sahyadri Cloud Labs",
    companyVerified: false,
    type: "Internship",
    workMode: "Onsite · Bengaluru",
    duration: "24 weeks",
    stipend: "INR 25,000 / mo",
    deadline: "2027-02-02",
    matchScore: 33,
    matchedSkills: ["TypeScript"],
    missingSkills: ["Node.js", "SQL"],
    requiredSkills: ["TypeScript", "Node.js", "SQL"],
    description:
      "Assist with Firestore repository patterns, rate limiting middleware, and server-side validation pipelines.",
  },
];

export const SAMPLE_APPLICATIONS = [
  {
    id: "app-1",
    role: "Full-Stack Product Fellowship",
    company: "Narmada Civic Tech",
    submittedAt: "2026-12-17",
    matchScore: 100,
    status: "Shortlisted",
  },
  {
    id: "app-2",
    role: "Frontend Engineering Intern",
    company: "Kaveri Systems Pvt. Ltd.",
    submittedAt: "2026-12-19",
    matchScore: 67,
    status: "Under review",
  },
];

export const SAMPLE_APPLICANTS = [
  {
    id: "cand-1",
    name: "Aarav Kulkarni",
    college: "Pune Institute of Engineering",
    role: "Frontend Engineering Intern",
    verifiedSkills: ["React (86%)", "TypeScript (82%)"],
    matchScore: 100,
    submittedAt: "2026-12-17",
    status: "Shortlisted",
    resumeFile: "Aarav_Kulkarni_Resume.pdf",
  },
  {
    id: "cand-2",
    name: "Meera Deshmukh",
    college: "COEP Technological University",
    role: "Frontend Engineering Intern",
    verifiedSkills: ["React (91%)", "Accessibility Testing (84%)"],
    matchScore: 100,
    submittedAt: "2026-12-18",
    status: "Under review",
    resumeFile: "Meera_Deshmukh_CV.pdf",
  },
  {
    id: "cand-3",
    name: "Rohan Nair",
    college: "NIT Calicut",
    role: "Frontend Engineering Intern",
    verifiedSkills: ["React (81%)"],
    matchScore: 67,
    submittedAt: "2026-12-19",
    status: "Submitted",
    resumeFile: "Rohan_Nair_Resume.pdf",
  },
];

export const SAMPLE_ADMIN_QUEUE = [
  {
    id: "cmp-101",
    entity: "Sahyadri Cloud Labs",
    type: "Company KYB",
    detail: "bengaluru · sahyadricloud.in",
    submittedAt: "2026-12-20",
    status: "Pending review",
  },
  {
    id: "opp-204",
    entity: "Data Annotation Contractor",
    type: "Opportunity Flag",
    detail: "Missing stipend range & deadline",
    submittedAt: "2026-12-20",
    status: "Flagged",
  },
  {
    id: "cmp-102",
    entity: "Deccan Grid Analytics",
    type: "Company KYB",
    detail: "hyderabad · deccangrid.org",
    submittedAt: "2026-12-19",
    status: "Pending review",
  },
];

export const SAMPLE_AUDIT_LOGS = [
  {
    id: "log-1",
    actor: "admin@governance",
    action: "COMPANY_VERIFIED",
    target: "Narmada Civic Tech",
    timestamp: "2026-12-20 11:42 UTC",
  },
  {
    id: "log-2",
    actor: "admin@governance",
    action: "OPPORTUNITY_FLAGGED",
    target: "opp-204",
    timestamp: "2026-12-20 10:15 UTC",
  },
  {
    id: "log-3",
    actor: "system.grader",
    action: "ASSESSMENT_VERIFIED",
    target: "React v2.0 (86%)",
    timestamp: "2026-12-19 18:04 UTC",
  },
];
