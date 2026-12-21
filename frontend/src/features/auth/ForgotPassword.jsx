import { useState } from "react";
import { Link } from "react-router-dom";
import { PrashikshanLogo } from "../../components/brand/PrashikshanLogo";
import { Button, Card, CardBody, Input } from "../../components/ui";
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
    <div className="flex min-h-screen flex-col justify-center bg-[#F7F8FA] px-4 py-10 text-[#182230]">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <PrashikshanLogo subtitle="Account Recovery" />
        </div>

        <Card>
          <CardBody className="p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
                Reset Your Password
              </h1>
              <p className="mt-1.5 text-sm text-[#475569]">
                Enter your account email address and we will send reset
                instructions if an account exists.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-sm font-medium text-[#B91C1C]"
              >
                {error}
              </div>
            )}

            {confirmation && (
              <div
                role="status"
                aria-live="polite"
                className="mb-5 rounded-[6px] border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-3 text-sm font-medium text-[#15803D]"
              >
                {confirmation}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                id="forgot-email"
                name="email"
                label="Email Address"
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
              />

              <Button
                type="submit"
                loading={loading}
                size="lg"
                className="w-full"
              >
                {loading ? "Sending Request..." : "Send Reset Link"}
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
