import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { extractApiError } from "../../lib/apiClient";
import { useAuth } from "../../lib/authContext";
import { getHomePathForRole } from "../../lib/authUtils";

const ROLE_THEMES = {
  student: {
    label: "Learner Gateway",
    accentText: "text-blue-400",
    glowPrimary: "bg-blue-500",
    glowSecondary: "bg-indigo-500",
    submitButton:
      "bg-gradient-to-br from-blue-600 to-indigo-700 hover:shadow-blue-500/20",
  },
  industry: {
    label: "Industry Portal",
    accentText: "text-emerald-400",
    glowPrimary: "bg-emerald-500",
    glowSecondary: "bg-blue-500",
    submitButton:
      "bg-gradient-to-br from-emerald-600 to-teal-700 hover:shadow-emerald-500/20",
  },
  admin: {
    label: "Admin Control",
    accentText: "text-indigo-400",
    glowPrimary: "bg-indigo-500",
    glowSecondary: "bg-emerald-500",
    submitButton:
      "bg-gradient-to-br from-indigo-600 to-purple-700 hover:shadow-indigo-500/20",
  },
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

  const theme = ROLE_THEMES[roleView] || ROLE_THEMES.student;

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
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-slate-950 font-sans px-4 py-10">
      <div
        className={`pointer-events-none absolute top-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full blur-[120px] opacity-20 transition-colors duration-700 ${theme.glowPrimary}`}
      />
      <div
        className={`pointer-events-none absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] rounded-full blur-[100px] opacity-20 transition-colors duration-700 ${theme.glowSecondary}`}
      />

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-slate-900/60 backdrop-blur-2xl border border-slate-800/70 p-8 rounded-3xl shadow-2xl shadow-black/50">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-black tracking-tight text-white mb-2">
              PRASHIKSHAN
            </h1>
            <p
              className={`text-xs uppercase tracking-[0.25em] font-bold ${theme.accentText}`}
            >
              {theme.label}
            </p>
          </div>

          <div
            className="flex p-1 bg-slate-950/60 rounded-2xl mb-7 border border-slate-800/50"
            role="group"
            aria-label="Portal theme"
          >
            {Object.keys(ROLE_THEMES).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRoleView(key)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 capitalize ${
                  roleView === key
                    ? "bg-slate-800 text-white shadow border border-slate-700/60"
                    : "text-slate-400 hover:text-slate-200"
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
              className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm font-medium"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5" noValidate={false}>
            <div>
              <label
                className="block text-xs uppercase tracking-wider font-bold text-slate-400 mb-2"
                htmlFor="login-email"
              >
                Email Address
              </label>
              <input
                id="login-email"
                name="email"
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
                className="w-full px-4 py-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-all font-medium placeholder:text-slate-600"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label
                  className="block text-xs uppercase tracking-wider font-bold text-slate-400"
                  htmlFor="login-password"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  enterKeyHint="done"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3.5 pr-12 rounded-2xl bg-slate-950/70 border border-slate-800 text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-all font-medium placeholder:text-slate-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-blue-500"
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <EyeIcon className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-4 rounded-2xl font-bold text-sm uppercase tracking-wider text-white transition-all duration-200 shadow-xl ${
                loading
                  ? "bg-slate-700 opacity-60 cursor-not-allowed"
                  : `${theme.submitButton} active:scale-[0.99]`
              }`}
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <div className="mt-8 text-center border-t border-slate-800 pt-6">
            <p className="text-slate-400 text-sm">
              New to the platform?{" "}
              <Link
                className={`${theme.accentText} font-bold hover:underline`}
                to="/register"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
