import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "../components/ui";
import AdminOverview from "../features/admin/AdminOverview";
import AdminReports from "../features/admin/AdminReports";
import AdminSettings from "../features/admin/AdminSettings";
import apiClient from "../lib/apiClient";

vi.mock("../lib/apiClient", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

describe("Phase 5 Admin Portal UI", () => {
  afterEach(() => {
    cleanup();
  });
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders live stats and account rows without fake growth trends", async () => {
    apiClient.get.mockImplementation((url) => {
      if (url === "/admin/stats") {
        return Promise.resolve({
          data: {
            totalStudents: 4,
            totalCompanies: 2,
            pendingApprovals: 1,
            publishedOpportunities: 3,
            pendingOpportunities: 1,
            activeApplications: 5,
          },
        });
      }
      return Promise.resolve({
        data: {
          items: [
            { id: "u1", name: "Riya Verma", email: "riya@uni.edu", role: "student", status: "active" },
          ],
          pagination: { page: 1, limit: 15, total: 1, totalPages: 1 },
        },
      });
    });

    render(
      <ToastProvider>
        <MemoryRouter>
          <AdminOverview />
        </MemoryRouter>
      </ToastProvider>
    );

    await waitFor(() => expect(screen.getByText("Riya Verma")).toBeInTheDocument());
    expect(screen.getByText("Registered students")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.queryByText(/↑ 12%/i)).not.toBeInTheDocument();
  });

  it("renders honest empty state on AdminReports when hasData is false", async () => {
    apiClient.get.mockResolvedValue({
      data: { hasData: false },
    });

    render(
      <ToastProvider>
        <MemoryRouter>
          <AdminReports />
        </MemoryRouter>
      </ToastProvider>
    );

    await waitFor(() =>
      expect(screen.getByText("Insufficient data for reports")).toBeInTheDocument()
    );
  });

  it("does not expose destructive Reset All Data button in AdminSettings", async () => {
    apiClient.get.mockResolvedValue({
      data: { items: [], pagination: { page: 1, limit: 15, total: 0, totalPages: 1 } },
    });

    render(
      <ToastProvider>
        <MemoryRouter>
          <AdminSettings />
        </MemoryRouter>
      </ToastProvider>
    );

    await waitFor(() => expect(screen.getByText("Provision Administrator")).toBeInTheDocument());
    expect(screen.queryByText(/reset all data/i)).not.toBeInTheDocument();
  });
});
