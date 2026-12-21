import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { extractApiError } from "../../lib/apiClient";
import { useAuth } from "../../lib/authContext";
import { getHomePathForRole } from "../../lib/authUtils";
import { isPasswordValid, PASSWORD_RULES } from "./passwordUtils";

const ROLE_THEMES = {
  student: {
    label: "Learner Registration",
    accentText: "text-blue-400",
    glowPrimary: "bg-blue-500",
    glowSecondary: "bg-indigo-500",
    submitButton:
      "bg-gradient-to-br from-blue-600 to-indigo-700 hover:shadow-blue-500/20",
  },
  industry: {
    label: "Industry Registration",
    accentText: "text-emerald-400",
    glowPrimary: "bg-emerald-500",
    glowSecondary: "bg-teal-500",
    submitButton:
      "bg-gradient-to-br from-emerald-600 to-teal-700 hover:shadow-emerald-500/20",
  },
};

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [role, setRole] = useState("student");
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const theme = ROLE_THEMES[role] || ROLE_THEMES.student;
  const passwordValid = isPasswordValid(password);
  const showPasswordError = (passwordTouched || submitted) && !passwordValid;

  const handleRegister = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setError("");

    if (!passwordValid) {
      setError("Please ensure your password meets all listed requirements.");
      return;
    }

    setLoading(true);
    try {
      const data = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        ...(role === "industry" && companyName.trim()
          ? { companyName: companyName.trim() }
          : {}),
      });

      const assignedRole = data?.user?.role || role;
      navigate(getHomePathForRole(assignedRole), { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err);
      setError(apiErr.message || "Registration failed. Please check your details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-slate-950 font-sans px-4 py-10">
      <div
        className={`pointer-events-none absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full blur-[120px] opacity-20 transition-colors duration-700 ${theme.glowPrimary}`}
      />
      <div
        className={`pointer-events-none absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full blur-[100px] opacity-20 transition-colors duration-700 ${theme.glowSecondary}`}
      />

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-slate-900/60 backdrop-blur-2xl border border-slate-800/70 p-8 rounded-3xl shadow-2xl shadow-black/50">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-black tracking-tight text-white mb-2">
              JOIN PRASHIKSHAN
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
            aria-label="Account role"
          >
            {Object.keys(ROLE_THEMES).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 capitalize ${
                  role === r
                    ? "bg-slate-800 text-white shadow border border-slate-700/60"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                aria-pressed={role === r}
              >
                {r}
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

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label
                className="block text-xs uppercase tracking-wider font-bold text-slate-400 mb-1.5"
                htmlFor="register-name"
              >
                Full Name
              </label>
              <input
                id="register-name"
                name="name"
                type="text"
                required
                autoComplete="name"
                enterKeyHint="next"
                placeholder="Aarav Kumar"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-slate-950/70 border border-slate-800 text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-all font-medium placeholder:text-slate-600"
              />
            </div>

            {role === "industry" && (
              <div>
                <label
                  className="block text-xs uppercase tracking-wider font-bold text-slate-400 mb-1.5"
                  htmlFor="register-company"
                >
                  Company Name
                </label>
                <input
                  id="register-company"
                  name="companyName"
                  type="text"
                  autoComplete="organization"
                  enterKeyHint="next"
                  placeholder="Acme Engineering Pvt. Ltd."
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-950/70 border border-slate-800 text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all font-medium placeholder:text-slate-600"
                />
              </div>
            )}

            <div>
              <label
                className="block text-xs uppercase tracking-wider font-bold text-slate-400 mb-1.5"
                htmlFor="register-email"
              >
                Email Address
              </label>
              <input
                id="register-email"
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
                className="w-full px-4 py-3 rounded-2xl bg-slate-950/70 border border-slate-800 text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-all font-medium placeholder:text-slate-600"
              />
            </div>

            <div>
              <label
                className="block text-xs uppercase tracking-wider font-bold text-slate-400 mb-1.5"
                htmlFor="register-password"
              >
                Password
              </label>
              <ul
                id="register-password-rules"
                className={`mb-2 space-y-1 text-xs ${
                  showPasswordError ? "text-rose-300" : "text-slate-400"
                }`}
              >
                {PASSWORD_RULES.map((rule) => {
                  const passed = rule.test(password);
                  return (
                    <li
                      key={rule.id}
                      className={passed ? "text-emerald-400" : undefined}
                    >
                      {passed ? "✓ " : "• "}
                      {rule.label}
                    </li>
                  );
                })}
              </ul>
              <div className="relative">
                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  enterKeyHint="done"
                  aria-describedby="register-password-rules"
                  aria-invalid={showPasswordError ? "true" : "false"}
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setPasswordTouched(true)}
                  className={`w-full px-4 py-3 pr-12 rounded-2xl bg-slate-950/70 border text-white outline-none focus:ring-2 transition-all font-medium placeholder:text-slate-600 ${
                    showPasswordError
                      ? "border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/30"
                      : "border-slate-800 focus:border-blue-500 focus:ring-blue-500/30"
                  }`}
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
              className={`w-full py-4 rounded-2xl font-bold text-sm uppercase tracking-wider text-white transition-all duration-200 shadow-xl mt-2 ${
                loading
                  ? "bg-slate-700 opacity-60 cursor-not-allowed"
                  : `${theme.submitButton} active:scale-[0.99]`
              }`}
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <div className="mt-8 text-center border-t border-slate-800 pt-6">
            <p className="text-slate-400 text-sm">
              Already have an account?{" "}
              <Link
                className={`${theme.accentText} font-bold hover:underline`}
                to="/login"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
