import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import axios from "axios";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProtectedRoute from "../app/ProtectedRoute";
import RoleRoute from "../app/RoleRoute";
import ForgotPassword from "../features/auth/ForgotPassword";
import Login from "../features/auth/Login";
import Register from "../features/auth/Register";
import ResetPassword from "../features/auth/ResetPassword";
import apiClient, {
  clearSessionTokens,
  extractApiError,
  getAccessToken,
  getRefreshToken,
  onAuthExpired,
  setSessionTokens,
} from "../lib/apiClient";
import { AuthProvider } from "../lib/authContext";

describe("apiClient & extractApiError", () => {
  beforeEach(() => {
    clearSessionTokens();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    clearSessionTokens();
    vi.restoreAllMocks();
  });

  it("extracts standardized API error envelopes and network errors safely", () => {
    expect(
      extractApiError({
        response: {
          data: {
            error: {
              code: "VALIDATION_ERROR",
              message: "Invalid email",
              details: [{ path: "email", message: "Invalid email" }],
            },
          },
        },
      })
    ).toEqual({
      code: "VALIDATION_ERROR",
      message: "Invalid email",
      details: [{ path: "email", message: "Invalid email" }],
    });

    expect(extractApiError({ request: {} })).toEqual({
      code: "NETWORK_ERROR",
      message:
        "Unable to reach the server. Please check your connection and try again.",
    });
  });

  it("uses a single-flight refreshPromise mutex for concurrent 401 responses", async () => {
    setSessionTokens({
      accessToken: "expired-access",
      refreshToken: "valid-refresh",
    });

    const postSpy = vi.spyOn(axios, "post").mockResolvedValueOnce({
      data: {
        accessToken: "fresh-access",
        refreshToken: "fresh-refresh",
      },
    });

    let attempts = 0;
    apiClient.defaults.adapter = async (config) => {
      attempts += 1;
      if (config.headers.Authorization === "Bearer expired-access") {
        const err = new Error("Unauthorized");
        err.config = config;
        err.response = { status: 401, data: { error: { code: "UNAUTHORIZED", message: "Expired" } } };
        throw err;
      }
      return {
        status: 200,
        data: { ok: true, url: config.url },
        headers: {},
        config,
      };
    };

    const [res1, res2] = await Promise.all([
      apiClient.get("/student/profile"),
      apiClient.get("/student/dashboard"),
    ]);

    expect(res1.data.ok).toBe(true);
    expect(res2.data.ok).toBe(true);
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBe("fresh-access");
    expect(getRefreshToken()).toBe("fresh-refresh");
    expect(attempts).toBe(4);
  });

  it("clears sessionStorage and notifies listeners when refresh fails", async () => {
    setSessionTokens({
      accessToken: "expired-access",
      refreshToken: "revoked-refresh",
    });

    const expiredListener = vi.fn();
    const unsubscribe = onAuthExpired(expiredListener);

    vi.spyOn(axios, "post").mockRejectedValueOnce(new Error("Refresh rejected"));

    apiClient.defaults.adapter = async (config) => {
      const err = new Error("Unauthorized");
      err.config = config;
      err.response = { status: 401, data: {} };
      throw err;
    };

    await expect(apiClient.get("/auth/me")).rejects.toThrow("Refresh rejected");
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(expiredListener).toHaveBeenCalledTimes(1);

    unsubscribe();
  });
});

describe("Route guards and Auth forms", () => {
  beforeEach(() => {
    clearSessionTokens();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    clearSessionTokens();
    vi.restoreAllMocks();
  });

  it("ProtectedRoute redirects unauthenticated visitors to /login with state.from", async () => {
    function LoginProbe() {
      const location = useLocation();
      return (
        <div data-testid="login-probe">
          From: {location.state?.from?.pathname || "none"}
        </div>
      );
    }

    render(
      <MemoryRouter initialEntries={["/admin/reports"]}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginProbe />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/admin/reports" element={<div>Secret Reports</div>} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId("login-probe")).toHaveTextContent(
        "From: /admin/reports"
      );
    });
  });

  it("RoleRoute redirects unauthorized role to its own home portal", async () => {
    setSessionTokens({
      accessToken: "student-access",
      refreshToken: "student-refresh",
    });

    vi.spyOn(apiClient, "get").mockResolvedValueOnce({
      data: {
        user: { id: "u1", email: "s@example.com", name: "Student", role: "student" },
        profile: null,
      },
    });

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <AuthProvider>
          <Routes>
            <Route path="/dashboard" element={<div>Student Home</div>} />
            <Route element={<ProtectedRoute />}>
              <Route element={<RoleRoute allowedRoles={["admin"]} />}>
                <Route path="/admin" element={<div>Admin Console</div>} />
              </Route>
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Student Home")).toBeInTheDocument();
    });
    expect(screen.queryByText("Admin Console")).not.toBeInTheDocument();
  });

  it("Login rejects legacy hardcoded admin bypass and calls /auth/login", async () => {
    const postSpy = vi.spyOn(apiClient, "post").mockRejectedValueOnce({
      response: {
        status: 401,
        data: { error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } },
      },
    });

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/admin" element={<div>Admin Console</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /^admin$/i }));
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "admin@prashikshan.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "admin123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/auth/login", {
        email: "admin@prashikshan.com",
        password: "admin123",
      });
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Invalid email or password");
    expect(screen.queryByText("Admin Console")).not.toBeInTheDocument();
  });

  it("Register exposes only student and industry roles and omits admin", () => {
    render(
      <MemoryRouter initialEntries={["/register"]}>
        <AuthProvider>
          <Register />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole("button", { name: /^student$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^industry$/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /admin/i })).not.toBeInTheDocument();
  });

  it("ForgotPassword and ResetPassword submit expected payloads", async () => {
    const postSpy = vi
      .spyOn(apiClient, "post")
      .mockResolvedValueOnce({
        data: { message: "If an account exists for that email, a password reset link has been sent." },
      })
      .mockResolvedValueOnce({
        data: { message: "Password reset complete." },
      });

    render(
      <MemoryRouter initialEntries={["/forgot-password"]}>
        <ForgotPassword />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "user@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/auth/forgot-password", {
        email: "user@example.com",
      });
    });
    expect(screen.getByRole("status")).toHaveTextContent(/if an account exists/i);

    cleanup();

    render(
      <MemoryRouter initialEntries={["/reset-password?token=reset-id.secret-123"]}>
        <Routes>
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/^new password$/i), {
      target: { value: "StrongPass1" },
    });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: "StrongPass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: /reset password/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/auth/reset-password", {
        token: "reset-id.secret-123",
        password: "StrongPass1",
      });
    });
  });
});
