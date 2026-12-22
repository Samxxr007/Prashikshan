export const PASSWORD_RULES = [
  {
    id: "length",
    label: "At least 8 characters",
    test: (value) => value.length >= 8,
  },
  {
    id: "uppercase",
    label: "At least 1 uppercase letter (A-Z)",
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: "lowercase",
    label: "At least 1 lowercase letter (a-z)",
    test: (value) => /[a-z]/.test(value),
  },
  {
    id: "digit",
    label: "At least 1 number (0-9)",
    test: (value) => /\d/.test(value),
  },
];

export function isPasswordValid(value) {
  if (typeof value !== "string") return false;
  return PASSWORD_RULES.every((rule) => rule.test(value));
}
