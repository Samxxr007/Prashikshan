import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "../components/ui";
import LearningWorkspace from "../features/learning/LearningWorkspace";
import Recommendations from "../features/student/Recommendations";
import apiClient from "../lib/apiClient";

vi.mock("../lib/apiClient", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe("Phase 6 Learning Workspace & Recommendations UI", () => {
  afterEach(() => cleanup());
  beforeEach(() => vi.clearAllMocks());

  it("renders Learning Workspace with server-graded assessment catalog", async () => {
    apiClient.get.mockImplementation((url) => {
      if (url === "/ai/assessments/catalog") {
        return Promise.resolve({
          data: {
            items: [
              {
                slug: "javascript",
                skill: "JavaScript",
                version: "v2.1",
                questionCount: 4,
                passThresholdPercent: 70,
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { items: [] } });
    });

    render(
      <ToastProvider>
        <MemoryRouter>
          <LearningWorkspace />
        </MemoryRouter>
      </ToastProvider>
    );

    await waitFor(() => expect(screen.getByText("JavaScript")).toBeInTheDocument());
    expect(screen.getAllByText(/platform-assessed skills/i).length).toBeGreaterThanOrEqual(1);
  });

  it("renders explainable Recommendations with working View Details link", async () => {
    apiClient.get.mockResolvedValue({
      data: [
        {
          opportunity: {
            id: "opp-42",
            title: "Frontend Intern",
            companyName: "Northwind",
            type: "internship",
          },
          matchedSkills: ["React"],
          missingSkills: ["TypeScript"],
          explanation: "Matches 1 of 2 required skills.",
        },
      ],
    });

    render(
      <MemoryRouter>
        <Recommendations />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText("Frontend Intern")).toBeInTheDocument());
    expect(screen.getByText("Matches 1 of 2 required skills.")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /view details/i });
    expect(link).toHaveAttribute("href", "/student/opportunities/opp-42");
  });
});
