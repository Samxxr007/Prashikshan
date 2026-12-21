export function formatShortDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function isDeadlinePast(deadline) {
  if (!deadline) return false;
  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() < Date.now();
}

export function formatFileSize(bytes) {
  if (typeof bytes !== "number" || Number.isNaN(bytes) || bytes <= 0) {
    return "0 KB";
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function validateResumeFile(file) {
  if (!file) return "Please choose a PDF or DOCX file.";
  const allowedMimes = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];
  const lowerName = (file.name || "").toLowerCase();
  const hasAllowedExt = lowerName.endsWith(".pdf") || lowerName.endsWith(".docx");
  const hasAllowedMime = !file.type || allowedMimes.includes(file.type);

  if (!hasAllowedExt || !hasAllowedMime) {
    return "Only PDF and DOCX resume files are supported.";
  }

  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    return "Resume file size must be 5 MB or smaller.";
  }

  return null;
}

export function normalizeOpportunityDetail(data) {
  const opp = data?.opportunity;
  if (!opp) return null;

  const matchObj =
    data?.matchExplanation && typeof data.matchExplanation === "object"
      ? data.matchExplanation
      : {
          matchScore: opp.matchScore,
          matchedSkills: opp.matchedSkills || [],
          verifiedMatches: opp.verifiedMatches || [],
          selfReportedMatches: opp.selfReportedMatches || [],
          missingSkills: opp.missingSkills || [],
          explanation:
            typeof opp.matchExplanation === "string" ? opp.matchExplanation : "",
        };

  return {
    opportunity: opp,
    hasApplied: Boolean(data?.hasApplied ?? opp.hasApplied),
    applicationId: data?.applicationId ?? opp.applicationId ?? null,
    applicationStatus: data?.applicationStatus ?? opp.applicationStatus ?? null,
    isSaved: Boolean(data?.isSaved ?? opp.isSaved),
    matchExplanation: {
      matchScore: matchObj.matchScore ?? opp.matchScore,
      matchedSkills: matchObj.matchedSkills || opp.matchedSkills || [],
      verifiedMatches: matchObj.verifiedMatches || opp.verifiedMatches || [],
      selfReportedMatches:
        matchObj.selfReportedMatches || opp.selfReportedMatches || [],
      missingSkills: matchObj.missingSkills || opp.missingSkills || [],
      explanation:
        matchObj.explanation ||
        (typeof opp.matchExplanation === "string" ? opp.matchExplanation : ""),
    },
  };
}
