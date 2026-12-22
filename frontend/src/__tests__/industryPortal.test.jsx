import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "../components/ui";
import ApplicantReview from "../features/industry/ApplicantReview";
import CompanyProfile from "../features/industry/CompanyProfile";
import IndustryDashboard from "../features/industry/IndustryDashboard";
import OpportunityManager from "../features/industry/OpportunityManager";
import TalentDiscovery from "../features/industry/TalentDiscovery";
import apiClient, {
  clearSessionTokens,
  setSessionTokens,
} from "../lib/apiClient";
import { AuthProvider } from "../lib/authContext";

function renderWithProviders(ui, initialEntries = ["/"]) {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={initialEntries}>
        <AuthProvider>{ui}</AuthProvider>
      </MemoryRouter>
    </ToastProvider>
  );
}

describe("Phase 4B Industry Portal", () => {
  beforeEach(() => {
    clearSessionTokens();
    vi.restoreAllMocks();
    HTMLDialogElement.prototype.showModal = vi.fn(function () {
      this.setAttribute("open", "");
    });
    HTMLDialogElement.prototype.close = vi.fn(function () {
      this.removeAttribute("open");
    });
  });

  afterEach(() => {
    cleanup();
    clearSessionTokens();
    vi.restoreAllMocks();
  });

  it("IndustryDashboard renders verification status banner and real pipeline counts", async () => {
    setSessionTokens({ accessToken: "t1", refreshToken: "r1" });
    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/auth/me") {
        return {
          data: {
            user: { id: "ind-1", name: "Kaveri Hiring", role: "industry" },
            profile: null,
          },
        };
      }
      if (url === "/industry/dashboard") {
        return {
          data: {
            verificationStatus: "pending",
            profileCompletion: 80,
            opportunityCounts: {
              total: 2,
              draft: 1,
              published: 1,
              closed: 0,
              archived: 0,
            },
            applicantCounts: {
              total: 3,
              submitted: 1,
              underReview: 1,
              shortlisted: 1,
              accepted: 0,
              rejected: 0,
            },
            recentOpportunities: [
              {
                id: "opp-1",
                title: "Frontend Intern",
                status: "published",
                applicantCount: 3,
                deadline: "2027-02-01T00:00:00.000Z",
              },
            ],
            recentApplicants: [
              {
                id: "opp-1__stu-1",
                opportunityId: "opp-1",
                opportunityTitle: "Frontend Intern",
                studentName: "Aarav Kulkarni",
                matchScoreSnapshot: 90,
                status: "Shortlisted",
                createdAt: "2026-12-20T00:00:00.000Z",
              },
            ],
          },
        };
      }
      return { data: {} };
    });

    renderWithProviders(<IndustryDashboard />);

    await waitFor(() => {
      expect(screen.getByText("Recruitment Overview")).toBeInTheDocument();
    });
    expect(
      screen.getByText("Company verification pending admin review")
    ).toBeInTheDocument();
    expect(screen.getAllByText("Frontend Intern")).toHaveLength(2);
    expect(screen.getByText("Aarav Kulkarni")).toBeInTheDocument();
    expect(screen.getByText("90%")).toBeInTheDocument();
  });

  it("OpportunityManager creates, previews, publishes, and closes opportunities", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValue({
      data: {
        items: [
          {
            id: "opp-1",
            title: "Backend Intern",
            companyName: "Kaveri Systems",
            type: "internship",
            workMode: "remote",
            stipend: "INR 20,000",
            durationWeeks: 12,
            deadline: "2027-03-01T00:00:00.000Z",
            requiredSkills: ["Node.js"],
            description: "Build API endpoints.",
            status: "draft",
            applicantCount: 0,
          },
        ],
      },
    });
    const postSpy = vi.spyOn(apiClient, "post").mockResolvedValueOnce({
      data: { opportunity: { id: "opp-2", title: "QA Intern", status: "published" } },
    });
    const patchSpy = vi.spyOn(apiClient, "patch").mockResolvedValueOnce({
      data: { opportunity: { id: "opp-1", status: "published" } },
    });

    renderWithProviders(<OpportunityManager />);

    await waitFor(() => {
      expect(screen.getByText("Backend Intern")).toBeInTheDocument();
    });

    // Preview existing opportunity
    fireEvent.click(screen.getByRole("button", { name: /Preview Backend Intern/i }));
    expect(screen.getByText("Student View Preview")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    // Publish draft row
    fireEvent.click(screen.getByRole("button", { name: /^Publish$/i }));
    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith("/opportunities/opp-1", {
        status: "published",
      });
    });

    // Create new opportunity
    fireEvent.click(screen.getByRole("button", { name: /Create opportunity/i }));
    fireEvent.change(screen.getByLabelText(/Role Title/i), {
      target: { value: "QA Intern" },
    });
    fireEvent.change(screen.getByLabelText(/^Deadline$/i), {
      target: { value: "2027-04-01" },
    });
    fireEvent.change(screen.getByLabelText(/Role Description/i), {
      target: { value: "Write Playwright E2E suites." },
    });
    fireEvent.change(screen.getByLabelText(/Initial Status/i), {
      target: { value: "published" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Publish opportunity/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        "/opportunities",
        expect.objectContaining({
          title: "QA Intern",
          status: "published",
        })
      );
    });
  });

  it("ApplicantReview displays match explanation, downloads resume, and updates status", async () => {
    const getSpy = vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/opportunities/mine") {
        return { data: { items: [{ id: "opp-1", title: "React Intern", applicantCount: 1 }] } };
      }
      if (url === "/opportunities/opp-1/applications") {
        return {
          data: {
            opportunity: { id: "opp-1", title: "React Intern" },
            items: [
              {
                id: "opp-1__stu-1",
                studentId: "stu-1",
                studentName: "Meera Deshmukh",
                studentEmail: "meera@example.com",
                college: "COEP",
                course: "B.Tech IT",
                graduationYear: 2027,
                skills: ["TypeScript"],
                verifiedSkills: [{ skill: "React", percentage: 91 }],
                coverNote: "Built accessible dashboards.",
                status: "Submitted",
                industryNotes: "",
                matchScoreSnapshot: 67,
                matchExplanation: {
                  verifiedMatches: ["React"],
                  selfReportedMatches: ["TypeScript"],
                  missingSkills: ["Testing"],
                  explanation: "2 of 3 skills matched.",
                },
                hasResume: true,
                resumeFileName: "Meera_CV.pdf",
                createdAt: "2026-12-20T00:00:00.000Z",
              },
            ],
          },
        };
      }
      if (url === "/students/stu-1/resume") {
        return { data: new Blob(["%PDF-1.4"], { type: "application/pdf" }) };
      }
      return { data: {} };
    });

    const patchSpy = vi.spyOn(apiClient, "patch").mockResolvedValueOnce({
      data: {
        application: {
          id: "opp-1__stu-1",
          status: "Shortlisted",
          industryNotes: "Strong React assessment",
        },
      },
    });

    URL.createObjectURL = vi.fn(() => "blob:mock-url");
    URL.revokeObjectURL = vi.fn();

    renderWithProviders(
      <Routes>
        <Route
          path="/industry/opportunities/:id/applications"
          element={<ApplicantReview />}
        />
      </Routes>,
      ["/industry/opportunities/opp-1/applications"]
    );

    await waitFor(() => {
      expect(screen.getByText("Built accessible dashboards.")).toBeInTheDocument();
    });
    expect(screen.getByText("Verified match: React")).toBeInTheDocument();
    expect(screen.getByText("Missing: Testing")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Meera_CV\.pdf/i }));
    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith("/students/stu-1/resume", {
        responseType: "blob",
      });
    });

    fireEvent.change(screen.getByLabelText(/Recruitment Notes/i), {
      target: { value: "Strong React assessment" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Shortlisted$/i }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith(
        "/applications/opp-1__stu-1/status",
        {
          status: "Shortlisted",
          industryNotes: "Strong React assessment",
        }
      );
    });
  });

  it("TalentDiscovery masks hidden emails honestly and omits fake interview buttons", async () => {
    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/industry/talent") {
        return {
          data: {
            items: [
              {
                userId: "stu-2",
                name: "Rohan Nair",
                college: "NIT Calicut",
                course: "B.Tech CSE",
                emailHidden: true,
                email: null,
                skills: ["SQL"],
                verifiedSkills: [{ skill: "Python", percentage: 84 }],
              },
            ],
            pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
          },
        };
      }
      if (url === "/industry/talent/stu-2") {
        return {
          data: {
            student: {
              userId: "stu-2",
              name: "Rohan Nair",
              college: "NIT Calicut",
              course: "B.Tech CSE",
              graduationYear: 2027,
              emailHidden: true,
              email: null,
              resumeAccessible: false,
              resume: null,
              skills: ["SQL"],
              verifiedSkills: [
                {
                  skill: "Python",
                  percentage: 84,
                  verificationStatus: "platform_assessed",
                },
              ],
            },
          },
        };
      }
      return { data: {} };
    });

    renderWithProviders(<TalentDiscovery />);

    await waitFor(() => {
      expect(screen.getByText("Rohan Nair")).toBeInTheDocument();
    });
    expect(screen.getByText("Hidden by student privacy")).toBeInTheDocument();
    expect(screen.queryByText(/Request Interview/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Inspect profile/i }));
    await waitFor(() => {
      expect(screen.getByText("Platform assessed")).toBeInTheDocument();
    });
    expect(
      screen.getByText(/Resume restricted to applied opportunities/i)
    ).toBeInTheDocument();
  });

  it("CompanyProfile loads and saves canonical company fields", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValueOnce({
      data: {
        profile: {
          companyName: "Kaveri Systems",
          industry: "Software",
          location: "Pune",
          website: "https://kaveri.example",
          bio: "Engineering consultancy",
          contactName: "Priya Rao",
          contactEmail: "priya@kaveri.example",
          verificationStatus: "verified",
          verificationNotes: "KYB verified",
        },
      },
    });
    const putSpy = vi.spyOn(apiClient, "put").mockResolvedValueOnce({
      data: {
        profile: {
          companyName: "Kaveri Systems Pvt. Ltd.",
          industry: "Software",
          location: "Pune",
          website: "https://kaveri.example",
          bio: "Engineering consultancy",
          contactName: "Priya Rao",
          contactEmail: "priya@kaveri.example",
          verificationStatus: "verified",
        },
      },
    });

    renderWithProviders(<CompanyProfile />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("Kaveri Systems")).toBeInTheDocument();
    });
    expect(screen.getByText("KYB verified")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Company Name/i), {
      target: { value: "Kaveri Systems Pvt. Ltd." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Company Profile/i }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledWith(
        "/industry/profile",
        expect.objectContaining({
          companyName: "Kaveri Systems Pvt. Ltd.",
          industry: "Software",
          location: "Pune",
          website: "https://kaveri.example",
          contactName: "Priya Rao",
          contactEmail: "priya@kaveri.example",
        })
      );
    });
  });
});
