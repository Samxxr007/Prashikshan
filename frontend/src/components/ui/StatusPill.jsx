import { Badge } from "./Badge";

const STATUS_MAP = {
  // Application states
  Submitted: { tone: "neutral", label: "Submitted" },
  "Under review": { tone: "warning", label: "Under review" },
  Shortlisted: { tone: "primary", label: "Shortlisted" },
  Accepted: { tone: "success", label: "Accepted" },
  Rejected: { tone: "danger", label: "Rejected" },
  Withdrawn: { tone: "neutral", label: "Withdrawn" },

  // Opportunity lifecycle & moderation
  draft: { tone: "neutral", label: "Draft" },
  published: { tone: "success", label: "Published" },
  closed: { tone: "warning", label: "Closed" },
  archived: { tone: "neutral", label: "Archived" },
  approved: { tone: "success", label: "Approved" },
  flagged: { tone: "warning", label: "Flagged" },
  removed: { tone: "danger", label: "Removed" },

  // Verification & user statuses
  platform_assessed: { tone: "success", label: "Platform assessed" },
  unverified_legacy: { tone: "warning", label: "Legacy unverified" },
  verified: { tone: "success", label: "Verified" },
  pending: { tone: "warning", label: "Pending" },
  rejected: { tone: "danger", label: "Rejected" },
  active: { tone: "success", label: "Active" },
  suspended: { tone: "danger", label: "Suspended" },
};

export function StatusPill({ status, label, className = "" }) {
  const entry = STATUS_MAP[status] || {
    tone: "neutral",
    label: status || "Unknown",
  };

  return (
    <Badge tone={entry.tone} className={className}>
      {label || entry.label}
    </Badge>
  );
}
