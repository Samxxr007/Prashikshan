import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookmarkIcon } from "@heroicons/react/24/outline";
import {
  Button,
  Card,
  CardBody,
  EmptyState,
  SkeletonCard,
  StatusPill,
  useToast,
} from "../../components/ui";
import apiClient, { extractApiError } from "../../lib/apiClient";
import { formatShortDate } from "./studentUtils";

export default function SavedOpportunities() {
  const { addToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState("");

  const loadSaved = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await apiClient.get("/saved-opportunities");
      setItems(Array.isArray(data?.items) ? data.items : []);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  async function handleUnsave(opportunityId) {
    setRemovingId(opportunityId);
    try {
      await apiClient.delete(`/opportunities/${opportunityId}/save`);
      setItems((prev) =>
        prev.filter((item) => (item.opportunityId || item.id) !== opportunityId)
      );
      addToast({
        title: "Bookmark removed",
        tone: "info",
      });
    } catch (err) {
      addToast({
        title: "Could not remove bookmark",
        description: extractApiError(err).message,
        tone: "error",
      });
    } finally {
      setRemovingId("");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
          Saved Opportunities
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Bookmarked roles you plan to review or apply to before their deadlines.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      ) : error ? (
        <Card>
          <CardBody className="flex flex-col items-start gap-3">
            <p role="alert" className="text-sm text-[#B91C1C]">
              {error}
            </p>
            <Button variant="secondary" onClick={loadSaved}>
              Retry
            </Button>
          </CardBody>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={BookmarkIcon}
          title="No saved opportunities"
          description="Save roles from the Opportunity Explorer to compare requirements and deadlines later."
          action={
            <Link
              to="/student/opportunities"
              className="inline-flex min-h-10 items-center rounded-[6px] bg-[#2457D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D46B0]"
            >
              Browse opportunities
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const opp = item.opportunity || item;
            const oppId = opp.id || item.opportunityId;
            return (
              <Card key={oppId}>
                <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/student/opportunities/${oppId}`}
                        className="font-display text-base font-bold text-[#182230] hover:text-[#2457D6] hover:underline"
                      >
                        {opp.title}
                      </Link>
                      {item.applicationStatus || opp.applicationStatus ? (
                        <StatusPill
                          status={item.applicationStatus || opp.applicationStatus}
                        />
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-[#475569]">
                      {opp.companyName} &middot; {opp.workMode} &middot;{" "}
                      {opp.location || "India"} &middot; Deadline{" "}
                      <span className="tabular-nums">
                        {formatShortDate(opp.deadline)}
                      </span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      to={`/student/opportunities/${oppId}`}
                      className="inline-flex min-h-9 items-center rounded-[6px] bg-[#2457D6] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D46B0]"
                    >
                      View details
                    </Link>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={removingId === oppId}
                      onClick={() => handleUnsave(oppId)}
                    >
                      Remove
                    </Button>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
