import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "../components/ui";
import MyApplications from "../features/student/MyApplications";
import OpportunityExplorer from "../features/student/OpportunityExplorer";
import SavedOpportunities from "../features/student/SavedOpportunities";
import StudentDashboard from "../features/student/StudentDashboard";
import StudentProfile from "../features/student/StudentProfile";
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

describe("Phase 3B Student Portal", () => {
  beforeEach(() => {
    clearSessionTokens();
    vi.restoreAllMocks();
    HTMLDialogElement.prototype.showModal = vi.fn(function () {
      this.setAttribute("open", "");
    });
    HTMLDialogElement.prototype.close = vi.fn(function () {
      this.removeAttribute("open");
    });
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query.includes("1024px"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  });

  afterEach(() => {
    cleanup();
    clearSessionTokens();
    vi.restoreAllMocks();
  });

  it("StudentDashboard renders real API metrics, missing profile progress, and recent applications", async () => {
    setSessionTokens({ accessToken: "t1", refreshToken: "r1" });
    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/auth/me") {
        return {
          data: { user: { id: "stu-1", name: "Aarav", role: "student" }, profile: null },
        };
      }
      if (url === "/student/dashboard") {
        return {
          data: {
            profileCompletion: 70,
            missingProfileFields: ["bio", "resume"],
            counts: {
              applicationsTotal: 2,
              activeApplications: 1,
              shortlisted: 1,
              accepted: 0,
              savedOpportunities: 3,
              roadmaps: 1,
              verifiedSkills: 2,
              unreadNotifications: 1,
            },
            nextAction: {
              title: "Upload your PDF or DOCX resume",
              description: "Employers review attached resumes when screening.",
              ctaLink: "/student/profile",
              ctaLabel: "Upload resume",
            },
            recentApplications: [
              {
                id: "opp-1__stu-1",
                opportunityId: "opp-1",
                opportunityTitle: "Frontend Engineering Intern",
                companyName: "Kaveri Systems",
                matchScoreSnapshot: 85,
                status: "Shortlisted",
                createdAt: "2026-12-18T10:00:00.000Z",
              },
            ],
          },
        };
      }
      return { data: {} };
    });

    renderWithProviders(<StudentDashboard />);

    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Aarav/i)).toBeInTheDocument();
    });
    expect(screen.getByText("70% complete")).toBeInTheDocument();
    expect(screen.getByText(/Missing: bio, resume/i)).toBeInTheDocument();
    expect(screen.getByText("Upload your PDF or DOCX resume")).toBeInTheDocument();
    expect(screen.getByText("Frontend Engineering Intern")).toBeInTheDocument();
    expect(screen.getAllByText("Shortlisted")).toHaveLength(2);
  });

  it("OpportunityExplorer loads nested detail contract, saves bookmark, and submits application", async () => {
    const getSpy = vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/opportunities") {
        return {
          data: {
            items: [
              {
                id: "opp-1",
                title: "React UI Intern",
                companyName: "Kaveri Systems",
                type: "internship",
                workMode: "remote",
                location: "India",
                stipend: "INR 20,000/mo",
                durationWeeks: 12,
                requiredSkills: ["React", "TypeScript"],
                deadline: "2028-01-15T00:00:00.000Z",
                hasApplied: false,
                isSaved: false,
                matchScore: 50,
              },
            ],
            pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
          },
        };
      }
      if (url === "/opportunities/opp-1") {
        return {
          data: {
            opportunity: {
              id: "opp-1",
              title: "React UI Intern",
              companyName: "Kaveri Systems",
              status: "published",
              type: "internship",
              workMode: "remote",
              location: "India",
              stipend: "INR 20,000/mo",
              durationWeeks: 12,
              description: "Build accessible React components.",
              requiredSkills: ["React", "TypeScript"],
              deadline: "2028-01-15T00:00:00.000Z",
              hasApplied: false,
              isSaved: false,
              matchScore: 50,
              verifiedMatches: ["React"],
              selfReportedMatches: [],
              missingSkills: ["TypeScript"],
              matchExplanation: "1 of 2 required skills matched.",
            },
          },
        };
      }
      return { data: {} };
    });

    const postSpy = vi.spyOn(apiClient, "post").mockImplementation(async (url) => {
      if (url === "/opportunities/opp-1/save") {
        return { data: { saved: true } };
      }
      if (url === "/opportunities/opp-1/apply") {
        return {
          data: { application: { id: "opp-1__stu-1", status: "Submitted" } },
        };
      }
      return { data: {} };
    });

    renderWithProviders(
      <Routes>
        <Route path="/student/opportunities" element={<OpportunityExplorer />} />
        <Route path="/student/opportunities/:id" element={<div>Detail</div>} />
      </Routes>,
      ["/student/opportunities"]
    );

    await waitFor(() => {
      expect(screen.getByText("Build accessible React components.")).toBeInTheDocument();
    });
    expect(getSpy).toHaveBeenCalledWith("/opportunities", {
      params: { page: 1, limit: 10, sort: "newest", openOnly: "true" },
    });
    expect(getSpy).toHaveBeenCalledWith("/opportunities/opp-1");
    expect(screen.getByText("Verified match: React")).toBeInTheDocument();
    expect(screen.getByText("Missing: TypeScript")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Open deadlines only/i));
    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith("/opportunities", {
        params: { page: 1, limit: 10, sort: "newest", openOnly: "false" },
      });
    });

    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/opportunities/opp-1/save");
    });

    fireEvent.click(screen.getByRole("button", { name: /Apply now/i }));
    fireEvent.change(screen.getByLabelText(/Cover Note/i), {
      target: { value: "Interested in accessible UI work." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Submit application/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/opportunities/opp-1/apply", {
        coverNote: "Interested in accessible UI work.",
      });
    });
  });

  it("MyApplications reads { items } and withdraws via native ConfirmDialog", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValueOnce({
      data: {
        items: [
          {
            id: "opp-1__stu-1",
            opportunityId: "opp-1",
            opportunityTitle: "Backend API Intern",
            companyName: "Narmada Tech",
            matchScoreSnapshot: 80,
            status: "Submitted",
            createdAt: "2026-12-19T00:00:00.000Z",
          },
        ],
      },
    });
    const patchSpy = vi.spyOn(apiClient, "patch").mockResolvedValueOnce({
      data: {
        application: {
          id: "opp-1__stu-1",
          status: "Withdrawn",
        },
      },
    });

    renderWithProviders(<MyApplications />);

    await waitFor(() => {
      expect(screen.getByText("Backend API Intern")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^Withdraw$/i }));
    expect(screen.getByText("Withdraw application?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Withdraw application/i }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith("/applications/opp-1__stu-1/withdraw");
    });
    expect(screen.getAllByText("Withdrawn").length).toBeGreaterThanOrEqual(1);
  });

  it("SavedOpportunities removes bookmark via DELETE /opportunities/:id/save", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValueOnce({
      data: {
        items: [
          {
            opportunityId: "opp-2",
            title: "Data Engineering Fellow",
            companyName: "Deccan Grid",
            workMode: "hybrid",
            location: "Pune",
            deadline: "2027-02-01T00:00:00.000Z",
          },
        ],
      },
    });
    const deleteSpy = vi.spyOn(apiClient, "delete").mockResolvedValueOnce({
      data: { removed: true },
    });

    renderWithProviders(<SavedOpportunities />);

    await waitFor(() => {
      expect(screen.getByText("Data Engineering Fellow")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Remove/i }));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith("/opportunities/opp-2/save");
    });
    expect(screen.getByText("No saved opportunities")).toBeInTheDocument();
  });

  it("StudentProfile distinguishes verified vs self-reported skills, updates privacy, and handles resume", async () => {
    setSessionTokens({ accessToken: "t1", refreshToken: "r1" });
    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/auth/me") {
        return {
          data: { user: { id: "stu-1", name: "Aarav", role: "student" }, profile: null },
        };
      }
      if (url === "/student/profile") {
        return {
          data: {
            profile: {
              userId: "stu-1",
              name: "Aarav",
              college: "Pune Engineering",
              course: "B.Tech CS",
              semester: "6",
              graduationYear: 2027,
              bio: "Focused on web systems.",
              skills: ["React"],
              verifiedSkills: [
                {
                  skill: "JavaScript",
                  score: 9,
                  maxScore: 10,
                  percentage: 90,
                  version: "v2.0",
                  verifiedAt: "2026-12-15T00:00:00.000Z",
                  verificationStatus: "platform_assessed",
                },
              ],
              resume: {
                fileName: "Aarav_Resume.pdf",
                sizeBytes: 204800,
                uploadedAt: "2026-12-18T00:00:00.000Z",
              },
              privacy: {
                profileVisibility: "employers",
                showEmailToIndustry: false,
                showResumeToApplicantsOnly: true,
              },
              profileCompletion: 95,
            },
          },
        };
      }
      return { data: {} };
    });

    const putSpy = vi.spyOn(apiClient, "put").mockResolvedValueOnce({
      data: {
        profile: {
          userId: "stu-1",
          name: "Aarav",
          college: "Pune Engineering",
          course: "B.Tech CS",
          semester: "6",
          graduationYear: 2027,
          bio: "Focused on web systems.",
          skills: ["React", "TypeScript"],
          verifiedSkills: [],
          resume: null,
          privacy: {
            profileVisibility: "private",
            showEmailToIndustry: false,
            showResumeToApplicantsOnly: true,
          },
          profileCompletion: 90,
        },
      },
    });

    renderWithProviders(<StudentProfile />);

    await waitFor(() => {
      expect(screen.getByText("Platform-Assessed Skills")).toBeInTheDocument();
    });
    expect(screen.getByText(/Score: 9 \/ 10 \(90%\)/i)).toBeInTheDocument();
    expect(screen.getByText("Platform assessed")).toBeInTheDocument();
    expect(screen.getByText("Aarav_Resume.pdf")).toBeInTheDocument();

    // Add self-reported skill tag (and ignore blank entries)
    const skillInput = screen.getByLabelText(/Self-Reported Skills/i);
    fireEvent.change(skillInput, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: /^Add$/i }));
    fireEvent.change(skillInput, { target: { value: "TypeScript" } });
    fireEvent.click(screen.getByRole("button", { name: /^Add$/i }));

    fireEvent.change(screen.getByLabelText(/Profile Visibility/i), {
      target: { value: "private" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Save Profile/i }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledWith(
        "/student/profile",
        expect.objectContaining({
          skills: ["React", "TypeScript"],
          privacy: expect.objectContaining({ profileVisibility: "private" }),
        })
      );
    });
  });
});
