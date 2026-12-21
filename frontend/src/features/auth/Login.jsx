import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { PrashikshanLogo } from "../../components/brand/PrashikshanLogo";
import { Button, Card, CardBody, Input } from "../../components/ui";
import { extractApiError } from "../../lib/apiClient";
import { useAuth } from "../../lib/authContext";
import { getHomePathForRole } from "../../lib/authUtils";

const ROLE_LABELS = {
  student: "Student account sign-in",
  industry: "Industry recruitment sign-in",
  admin: "Platform governance sign-in",
};

const ROLE_ALLOWED_PREFIXES = {
  student: [
    "/dashboard",
    "/student",
    "/projects",
    "/recommendations",
    "/gemini-hub",
    "/learning",
  ],
  industry: ["/industry"],
  admin: ["/admin"],
};

function resolvePostLoginDestination(role, fromLocation) {
  const defaultPath = getHomePathForRole(role);
  const candidate = fromLocation?.pathname;
  if (!candidate) return defaultPath;

  const allowedPrefixes = ROLE_ALLOWED_PREFIXES[role] || [];
  const isAllowed = allowedPrefixes.some(
    (prefix) => candidate === prefix || candidate.startsWith(`${prefix}/`)
  );

  if (!isAllowed) return defaultPath;
  return `${candidate}${fromLocation.search || ""}`;
}

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [roleView, setRoleView] = useState("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await login({
        email: email.trim(),
        password,
      });

      const authoritativeRole = data?.user?.role;
      const destination = resolvePostLoginDestination(
        authoritativeRole,
        location.state?.from
      );
      navigate(destination, { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err);
      setError(apiErr.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F7F8FA] px-4 py-10 text-[#182230]">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <PrashikshanLogo subtitle="Student &amp; Industry Talent Platform" />
        </div>

        <Card>
          <CardBody className="p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
                Sign in to Prashikshan
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                {ROLE_LABELS[roleView] || ROLE_LABELS.student}
              </p>
            </div>

            <div
              className="mb-6 grid grid-cols-3 gap-1 rounded-[6px] border border-[#E2E8F0] bg-[#F7F8FA] p-1"
              role="group"
              aria-label="Portal view"
            >
              {Object.keys(ROLE_LABELS).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRoleView(key)}
                  className={`min-h-9 rounded-[5px] text-xs font-semibold capitalize ui-transition ${
                    roleView === key
                      ? "bg-white text-[#182230] shadow-xs ring-1 ring-[#CBD5E1]"
                      : "text-[#475569] hover:text-[#182230]"
                  }`}
                  aria-pressed={roleView === key}
                >
                  {key}
                </button>
              ))}
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-sm font-medium text-[#B91C1C]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                id="login-email"
                name="email"
                label="Email Address"
                type="email"
                required
                autoComplete="username"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                enterKeyHint="next"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    className="block text-sm font-medium text-[#182230]"
                    htmlFor="login-password"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[#2457D6] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  enterKeyHint="done"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-pressed={showPassword}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] text-[#475569] hover:bg-[#F8FAFC] hover:text-[#182230]"
                    >
                      {showPassword ? (
                        <EyeSlashIcon className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <EyeIcon className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  }
                />
              </div>

              <Button
                type="submit"
                loading={loading}
                size="lg"
                className="mt-2 w-full"
              >
                {loading ? "Signing In..." : "Sign In"}
              </Button>
            </form>

            <div className="mt-6 border-t border-[#E2E8F0] pt-5 text-center text-sm text-[#475569]">
              New to the platform?{" "}
              <Link
                className="font-semibold text-[#2457D6] hover:underline"
                to="/register"
              >
                Create an account
              </Link>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
