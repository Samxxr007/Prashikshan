import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CheckIcon, EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { PrashikshanLogo } from "../../components/brand/PrashikshanLogo";
import { Button, Card, CardBody, Input } from "../../components/ui";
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
      setError(
        "Missing or invalid password reset token. Please request a new reset link."
      );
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
      setError(
        apiErr.message || "Unable to reset password. The link may have expired."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F7F8FA] px-4 py-10 text-[#182230]">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <PrashikshanLogo subtitle="Account Recovery" />
        </div>

        <Card>
          <CardBody className="p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
                Choose a New Password
              </h1>
              <p className="mt-1.5 text-sm text-[#475569]">
                Set a strong password for your Prashikshan account.
              </p>
            </div>

            {!token && !success && (
              <div
                role="alert"
                className="mb-5 rounded-[6px] border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-3 text-sm font-medium text-[#B45309]"
              >
                Reset token is missing from this URL.{" "}
                <Link to="/forgot-password" className="font-semibold underline">
                  Request a new reset link
                </Link>
                .
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-sm font-medium text-[#B91C1C]"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                aria-live="polite"
                className="mb-5 rounded-[6px] border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-3 text-sm font-medium text-[#15803D]"
              >
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="reset-password"
                  className="mb-1.5 block text-sm font-medium text-[#182230]"
                >
                  New Password
                </label>
                <ul
                  id="reset-password-rules"
                  className={`mb-2 space-y-1 text-xs ${
                    showPasswordError ? "text-[#B91C1C]" : "text-[#475569]"
                  }`}
                >
                  {PASSWORD_RULES.map((rule) => {
                    const passed = rule.test(password);
                    return (
                      <li
                        key={rule.id}
                        className={`flex items-center gap-1.5 ${
                          passed ? "font-medium text-[#15803D]" : ""
                        }`}
                      >
                        {passed ? (
                          <CheckIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="inline-block h-1.5 w-1.5 rounded-full bg-current"
                          />
                        )}
                        <span>{rule.label}</span>
                      </li>
                    );
                  })}
                </ul>
                <Input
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
                  className={
                    showPasswordError
                      ? "border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]/20"
                      : ""
                  }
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

              <Input
                id="reset-confirm-password"
                name="confirmPassword"
                label="Confirm New Password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                enterKeyHint="done"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onBlur={() => setConfirmTouched(true)}
                error={showConfirmError ? "Passwords do not match." : undefined}
              />

              <Button
                type="submit"
                loading={loading}
                disabled={!token || Boolean(success)}
                size="lg"
                className="w-full"
              >
                {loading ? "Updating Password..." : "Reset Password"}
              </Button>
            </form>

            <div className="mt-6 border-t border-[#E2E8F0] pt-5 text-center">
              <Link
                to="/login"
                className="text-sm font-semibold text-[#2457D6] hover:underline"
              >
                Back to Sign In
              </Link>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
