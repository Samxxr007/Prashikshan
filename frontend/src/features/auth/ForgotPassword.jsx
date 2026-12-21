import { useState } from "react";
import { Link } from "react-router-dom";
import apiClient, { extractApiError } from "../../lib/apiClient";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setConfirmation("");
    setLoading(true);

    try {
      const { data } = await apiClient.post("/auth/forgot-password", {
        email: email.trim(),
      });
      setConfirmation(
        data?.message ||
          "If an account exists for that email, a password reset link has been sent."
      );
    } catch (err) {
      const apiErr = extractApiError(err);
      setError(apiErr.message || "Unable to process request right now.");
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
              Reset Your Password
            </h1>
            <p className="text-sm text-slate-400">
              Enter your account email address and we will send reset instructions if an account exists.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm font-medium"
            >
              {error}
            </div>
          )}

          {confirmation && (
            <div
              role="status"
              aria-live="polite"
              className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm font-medium"
            >
              {confirmation}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-xs uppercase tracking-wider font-bold text-slate-400 mb-2"
              >
                Email Address
              </label>
              <input
                id="forgot-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                enterKeyHint="done"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-all font-medium placeholder:text-slate-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-4 rounded-2xl font-bold text-sm uppercase tracking-wider text-white transition-all duration-200 shadow-xl ${
                loading
                  ? "bg-slate-700 opacity-60 cursor-not-allowed"
                  : "bg-gradient-to-br from-blue-600 to-indigo-700 hover:shadow-blue-500/20 active:scale-[0.99]"
              }`}
            >
              {loading ? "Sending Request..." : "Send Reset Link"}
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
