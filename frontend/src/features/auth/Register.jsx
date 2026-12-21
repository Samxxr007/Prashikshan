import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckIcon, EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { PrashikshanLogo } from "../../components/brand/PrashikshanLogo";
import { Button, Card, CardBody, Input } from "../../components/ui";
import { extractApiError } from "../../lib/apiClient";
import { useAuth } from "../../lib/authContext";
import { getHomePathForRole } from "../../lib/authUtils";
import { isPasswordValid, PASSWORD_RULES } from "./passwordUtils";

const ROLE_LABELS = {
  student: "Create a student account",
  industry: "Create an employer account",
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
    <div className="flex min-h-screen flex-col justify-center bg-[#F7F8FA] px-4 py-10 text-[#182230]">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <PrashikshanLogo subtitle="Student &amp; Industry Talent Platform" />
        </div>

        <Card>
          <CardBody className="p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
                Join Prashikshan
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                {ROLE_LABELS[role] || ROLE_LABELS.student}
              </p>
            </div>

            <div
              className="mb-6 grid grid-cols-2 gap-1 rounded-[6px] border border-[#E2E8F0] bg-[#F7F8FA] p-1"
              role="group"
              aria-label="Account role"
            >
              {Object.keys(ROLE_LABELS).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`min-h-9 rounded-[5px] text-xs font-semibold capitalize ui-transition ${
                    role === r
                      ? "bg-white text-[#182230] shadow-xs ring-1 ring-[#CBD5E1]"
                      : "text-[#475569] hover:text-[#182230]"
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
                className="mb-5 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-sm font-medium text-[#B91C1C]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <Input
                id="register-name"
                name="name"
                label="Full Name"
                type="text"
                required
                autoComplete="name"
                enterKeyHint="next"
                placeholder="Aarav Kumar"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />

              {role === "industry" && (
                <Input
                  id="register-company"
                  name="companyName"
                  label="Company Name"
                  type="text"
                  autoComplete="organization"
                  enterKeyHint="next"
                  placeholder="Kaveri Systems Pvt. Ltd."
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              )}

              <Input
                id="register-email"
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
                <label
                  className="mb-1.5 block text-sm font-medium text-[#182230]"
                  htmlFor="register-password"
                >
                  Password
                </label>
                <ul
                  id="register-password-rules"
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

              <Button
                type="submit"
                loading={loading}
                size="lg"
                className="mt-2 w-full"
              >
                {loading ? "Creating Account..." : "Create Account"}
              </Button>
            </form>

            <div className="mt-6 border-t border-[#E2E8F0] pt-5 text-center text-sm text-[#475569]">
              Already have an account?{" "}
              <Link
                className="font-semibold text-[#2457D6] hover:underline"
                to="/login"
              >
                Sign in
              </Link>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
