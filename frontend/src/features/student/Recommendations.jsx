import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../../lib/apiClient";
import { Badge, Button, Card, EmptyState, Skeleton } from "../../components/ui";

export default function Recommendations() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const { data } = await apiClient.get("/recommendations");
        if (active) setItems(Array.isArray(data) ? data : []);
      } catch (err) {
        if (active) {
          setError(
            err?.response?.data?.error?.message || "Unable to load recommendations right now."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#182230]">
          Recommended Opportunities
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Deterministic skill-overlap matching across open, approved, and non-expired opportunities.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            title="No open recommendations yet"
            description="Add skills to your profile or complete platform-assessed skill checks to improve matching as new opportunities are published."
            action={
              <Link to="/student/profile">
                <Button size="sm">Update profile</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map(({ opportunity, matchedSkills = [], missingSkills = [], explanation }) => (
            <Card key={opportunity.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[#182230]">
                      {opportunity.title}
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      {opportunity.companyName || "Organization"}
                      {opportunity.location ? ` · ${opportunity.location}` : ""}
                    </p>
                  </div>
                  <Badge variant="neutral">{opportunity.type || "internship"}</Badge>
                </div>

                {explanation && (
                  <p className="mt-3 text-sm text-[#182230]">{explanation}</p>
                )}

                {matchedSkills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {matchedSkills.map((skill) => (
                      <Badge key={`m-${skill}`} variant="success">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                )}

                {missingSkills.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {missingSkills.map((skill) => (
                      <Badge key={`x-${skill}`} variant="neutral">
                        Missing: {skill}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3">
                <span className="text-xs text-[#64748B]">
                  {opportunity.deadline
                    ? `Deadline ${new Date(opportunity.deadline).toLocaleDateString()}`
                    : "Open deadline"}
                </span>
                <Link to={`/student/opportunities/${opportunity.id}`}>
                  <Button size="sm">View Details</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
