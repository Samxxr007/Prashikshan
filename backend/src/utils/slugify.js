export function normalizeSkillName(skill) {
  if (typeof skill !== "string") return "";
  return skill
    .trim()
    .toLowerCase()
    .replace(/\.js\b/g, "js")
    .replace(/\s+/g, " ");
}

export function slugify(input) {
  if (typeof input !== "string") return "";
  return input
    .trim()
    .toLowerCase()
    .replace(/c\+\+/g, "cpp")
    .replace(/c#/g, "csharp")
    .replace(/\.js\b/g, "js")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default slugify;
