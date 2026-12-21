import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { Button, Card, CardBody, SkeletonCard, useToast } from "../../components/ui";
import apiClient, { extractApiError } from "../../lib/apiClient";
import { OpportunityDetailPanel } from "./OpportunityDetailPanel";
import { normalizeOpportunityDetail } from "./studentUtils";

export default function OpportunityDetailPage() {
  const { id } = useParams();
  const { addToast } = useToast();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingBookmark, setSavingBookmark] = useState(false);
  const [applying, setApplying] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await apiClient.get(`/opportunities/${id}`);
      setDetail(normalizeOpportunityDetail(data));
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleToggleSave(oppId, currentlySaved) {
    setSavingBookmark(true);
    try {
      if (currentlySaved) {
        await apiClient.delete(`/opportunities/${oppId}/save`);
      } else {
        await apiClient.post(`/opportunities/${oppId}/save`);
      }
      setDetail((prev) => (prev ? { ...prev, isSaved: !currentlySaved } : prev));
      addToast({
        title: currentlySaved ? "Removed from saved" : "Saved opportunity",
        tone: "info",
      });
    } catch (err) {
      addToast({
        title: "Bookmark update failed",
        description: extractApiError(err).message,
        tone: "error",
      });
    } finally {
      setSavingBookmark(false);
    }
  }

  async function handleApply(oppId, coverNote) {
    setApplying(true);
    try {
      const { data } = await apiClient.post(`/opportunities/${oppId}/apply`, {
        coverNote,
      });
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              hasApplied: true,
              applicationId: data?.application?.id || prev.applicationId,
              applicationStatus: data?.application?.status || "Submitted",
            }
          : prev
      );
      addToast({
        title: "Application submitted",
        description: "Your application has been recorded.",
        tone: "success",
      });
      return { ok: true };
    } catch (err) {
      const msg = extractApiError(err).message;
      addToast({
        title: "Application failed",
        description: msg,
        tone: "error",
      });
      return { ok: false, error: msg };
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/student/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#182230]"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          <span>Back to Opportunity Explorer</span>
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
          Opportunity Specification
        </h1>
      </div>

      {loading ? (
        <SkeletonCard lines={6} />
      ) : error ? (
        <Card>
          <CardBody className="flex flex-col items-start gap-3">
            <p role="alert" className="text-sm text-[#B91C1C]">
              {error}
            </p>
            <Button variant="secondary" onClick={loadDetail}>
              Retry
            </Button>
          </CardBody>
        </Card>
      ) : (
        <OpportunityDetailPanel
          detail={detail}
          onToggleSave={handleToggleSave}
          savingBookmark={savingBookmark}
          onApply={handleApply}
          applying={applying}
        />
      )}
    </div>
  );
}
