import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import apiClient, { extractApiError } from "../../lib/apiClient";
import { isPasswordValid, PASSWORD_RULES } from "./passwordUtils";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const passwordValid = isPasswordValid(password);
  const passwordsMatch = password === confirmPassword;
  const showPasswordError = (passwordTouched || submitted) && !passwordValid;
  const showConfirmError =
    (confirmTouched || submitted) && confirmPassword.length > 0 && !passwordsMatch;

  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => {
      navigate("/login", { replace: true });
    }, 1500);
    return () => clearTimeout(timer);
  }, [success, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setError("");
    setSuccess("");

    if (!token) {
      setError("Missing or invalid password reset token. Please request a new reset link.");
      return;
    }

    if (!passwordValid) {
      setError("Password does not meet all complexity requirements.");
      return;
    }

    if (!passwordsMatch) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await apiClient.post("/auth/reset-password", {
        token,
        password,
      });
      setSuccess(
        data?.message || "Password reset successfully. Redirecting to sign in..."
      );
    } catch (err) {
      const apiErr = extractApiError(err);
      setError(apiErr.message || "Unable to reset password. The link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-slate-950 font-sans px-4 py-10">
      <div className="pointer-events-none absolute top-[-10%] right-[-10%] w-[450px] h-[450px] rounded-full blur-[120px] opacity-20 bg-blue-500" />
      <div className="pointer-events-none absolute bottom-[-10%] left-[-10%] w-[380px] h-[380px] rounded-full blur-[100px] opacity-20 bg-indigo-500" />

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-slate-900/60 backdrop-blur-2xl border border-slate-800/70 p-8 rounded-3xl shadow-2xl shadow-black/50">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-black tracking-tight text-white mb-2">
              Choose a New Password
            </h1>
            <p className="text-sm text-slate-400">
              Set a strong password for your Prashikshan account.
            </p>
          </div>

          {!token && !success && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm font-medium"
            >
              Reset token is missing from this URL.{" "}
              <Link to="/forgot-password" className="underline font-semibold">
                Request a new reset link
              </Link>
              .
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm font-medium"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              aria-live="polite"
              className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm font-medium"
            >
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="reset-password"
                className="block text-xs uppercase tracking-wider font-bold text-slate-400 mb-1.5"
              >
                New Password
              </label>
              <ul
                id="reset-password-rules"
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
                  id="reset-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  enterKeyHint="next"
                  aria-describedby="reset-password-rules"
                  aria-invalid={showPasswordError ? "true" : "false"}
                  placeholder="Enter new password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setPasswordTouched(true)}
                  className={`w-full px-4 py-3.5 pr-12 rounded-2xl bg-slate-950/70 border text-white outline-none focus:ring-2 transition-all font-medium placeholder:text-slate-600 ${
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

            <div>
              <label
                htmlFor="reset-confirm-password"
                className="block text-xs uppercase tracking-wider font-bold text-slate-400 mb-1.5"
              >
                Confirm New Password
              </label>
              <input
                id="reset-confirm-password"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                enterKeyHint="done"
                aria-invalid={showConfirmError ? "true" : "false"}
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onBlur={() => setConfirmTouched(true)}
                className={`w-full px-4 py-3.5 rounded-2xl bg-slate-950/70 border text-white outline-none focus:ring-2 transition-all font-medium placeholder:text-slate-600 ${
                  showConfirmError
                    ? "border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/30"
                    : "border-slate-800 focus:border-blue-500 focus:ring-blue-500/30"
                }`}
              />
              {showConfirmError && (
                <p className="mt-1.5 text-xs text-rose-300">
                  Passwords do not match.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !token || Boolean(success)}
              className={`w-full py-4 rounded-2xl font-bold text-sm uppercase tracking-wider text-white transition-all duration-200 shadow-xl ${
                loading || !token || Boolean(success)
                  ? "bg-slate-700 opacity-60 cursor-not-allowed"
                  : "bg-gradient-to-br from-blue-600 to-indigo-700 hover:shadow-blue-500/20 active:scale-[0.99]"
              }`}
            >
              {loading ? "Updating Password..." : "Reset Password"}
            </button>
          </form>

          <div className="mt-8 text-center border-t border-slate-800 pt-6">
            <Link
              to="/login"
              className="text-sm font-semibold text-blue-400 hover:text-blue-300 hover:underline"
            >
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
