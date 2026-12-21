import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookmarkIcon as BookmarkOutline,
  BriefcaseIcon,
} from "@heroicons/react/24/outline";
import { BookmarkIcon as BookmarkSolid } from "@heroicons/react/20/solid";
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  Input,
  Pagination,
  Select,
  SkeletonCard,
  StatusPill,
  useToast,
} from "../../components/ui";
import apiClient, { extractApiError } from "../../lib/apiClient";
import { OpportunityDetailPanel } from "./OpportunityDetailPanel";
import { formatShortDate, normalizeOpportunityDetail } from "./studentUtils";

const TYPE_OPTIONS = [
  { value: "", label: "All types" },
  { value: "internship", label: "Internship" },
  { value: "project", label: "Project" },
  { value: "fellowship", label: "Fellowship" },
];

const WORK_MODE_OPTIONS = [
  { value: "", label: "All work modes" },
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "Onsite" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "deadline", label: "Earliest deadline" },
  { value: "match", label: "Highest match" },
];

export default function OpportunityExplorer() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [workMode, setWorkMode] = useState("");
  const [skill, setSkill] = useState("");
  const [openOnly, setOpenOnly] = useState(true);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [savingBookmarkId, setSavingBookmarkId] = useState("");
  const [applying, setApplying] = useState(false);

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 10, sort };
      if (query.trim()) params.q = query.trim();
      if (type) params.type = type;
      if (workMode) params.workMode = workMode;
      if (skill.trim()) params.skill = skill.trim();
      params.openOnly = openOnly ? "true" : "false";

      const { data } = await apiClient.get("/opportunities", { params });
      const list = Array.isArray(data?.items) ? data.items : [];
      setItems(list);
      setPagination(
        data?.pagination || {
          page,
          limit: 10,
          total: list.length,
          totalPages: 1,
        }
      );

      if (list.length > 0) {
        setSelectedId((prev) =>
          list.some((item) => item.id === prev) ? prev : list[0].id
        );
      } else {
        setSelectedId("");
        setDetail(null);
      }
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [page, sort, query, type, workMode, skill, openOnly]);

  useEffect(() => {
    fetchOpportunities();
  }, [fetchOpportunities]);

  const fetchDetail = useCallback(async (id) => {
    if (!id) return;
    setDetailLoading(true);
    setDetailError("");
    try {
      const { data } = await apiClient.get(`/opportunities/${id}`);
      setDetail(normalizeOpportunityDetail(data));
    } catch (err) {
      setDetailError(extractApiError(err).message);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      fetchDetail(selectedId);
    }
  }, [selectedId, fetchDetail]);

  async function handleToggleSave(id, currentlySaved) {
    setSavingBookmarkId(id);
    try {
      if (currentlySaved) {
        await apiClient.delete(`/opportunities/${id}/save`);
      } else {
        await apiClient.post(`/opportunities/${id}/save`);
      }

      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, isSaved: !currentlySaved } : item
        )
      );
      setDetail((prev) =>
        prev?.opportunity?.id === id
          ? { ...prev, isSaved: !currentlySaved }
          : prev
      );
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
      setSavingBookmarkId("");
    }
  }

  async function handleApply(id, coverNote) {
    setApplying(true);
    try {
      const { data } = await apiClient.post(`/opportunities/${id}/apply`, {
        coverNote,
      });
      const nextStatus = data?.application?.status || "Submitted";
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, hasApplied: true, applicationStatus: nextStatus }
            : item
        )
      );
      setDetail((prev) =>
        prev?.opportunity?.id === id
          ? {
              ...prev,
              hasApplied: true,
              applicationId: data?.application?.id || prev.applicationId,
              applicationStatus: nextStatus,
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

  function handleSelectItem(id) {
    const isDesktop =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(min-width: 1024px)").matches;

    if (!isDesktop && typeof window !== "undefined" && window.innerWidth < 1024) {
      navigate(`/student/opportunities/${id}`);
      return;
    }
    setSelectedId(id);
  }

  function resetFilters() {
    setQuery("");
    setType("");
    setWorkMode("");
    setSkill("");
    setOpenOnly(true);
    setSort("newest");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
          Opportunity Explorer
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Search internships, fellowships, and technical projects ranked against
          your verified profile.
        </p>
      </div>

      <Card>
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              label="Search roles"
              type="search"
              placeholder="Title or company"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
            <Select
              label="Type"
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPage(1);
              }}
              options={TYPE_OPTIONS}
            />
            <Select
              label="Work mode"
              value={workMode}
              onChange={(e) => {
                setWorkMode(e.target.value);
                setPage(1);
              }}
              options={WORK_MODE_OPTIONS}
            />
            <Input
              label="Skill filter"
              type="text"
              placeholder="e.g. React"
              value={skill}
              onChange={(e) => {
                setSkill(e.target.value);
                setPage(1);
              }}
            />
            <Select
              label="Sort by"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              options={SORT_OPTIONS}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#182230]">
              <input
                type="checkbox"
                checked={openOnly}
                onChange={(e) => {
                  setOpenOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 accent-[#2457D6]"
              />
              <span>Open deadlines only</span>
            </label>

            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
          </div>
          <div className="lg:col-span-7">
            <SkeletonCard lines={5} />
          </div>
        </div>
      ) : error ? (
        <Card>
          <CardBody className="flex flex-col items-start gap-3">
            <p role="alert" className="text-sm text-[#B91C1C]">
              {error}
            </p>
            <Button variant="secondary" onClick={fetchOpportunities}>
              Retry
            </Button>
          </CardBody>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={BriefcaseIcon}
          title="No matching opportunities found"
          description="Try broadening your search terms or clearing active skill and work-mode filters."
          action={
            <Button variant="secondary" onClick={resetFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            {items.map((opp) => {
              const isSelected = opp.id === selectedId;
              return (
                <div
                  key={opp.id}
                  className={`rounded-[8px] border bg-white p-4 ui-transition ${
                    isSelected
                      ? "border-[#2457D6] ring-1 ring-[#2457D6]"
                      : "border-[#E2E8F0] hover:border-[#CBD5E1]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectItem(opp.id)}
                      className="min-w-0 flex-1 text-left focus-visible:rounded"
                    >
                      <h2 className="font-display text-sm font-bold text-[#182230]">
                        {opp.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#475569]">
                        {opp.companyName} &middot; {opp.workMode}
                      </p>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {typeof opp.matchScore === "number" ? (
                        <Badge tone="primary" className="tabular-nums">
                          {opp.matchScore}% match
                        </Badge>
                      ) : null}
                      <button
                        type="button"
                        disabled={savingBookmarkId === opp.id}
                        onClick={() => handleToggleSave(opp.id, opp.isSaved)}
                        aria-label={
                          opp.isSaved
                            ? `Remove ${opp.title} from saved`
                            : `Save ${opp.title}`
                        }
                        aria-pressed={Boolean(opp.isSaved)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC] hover:text-[#182230]"
                      >
                        {opp.isSaved ? (
                          <BookmarkSolid
                            className="h-4 w-4 text-[#2457D6]"
                            aria-hidden="true"
                          />
                        ) : (
                          <BookmarkOutline className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                    <span className="tabular-nums">
                      {opp.stipend || "Stipend unlisted"} &middot; Due{" "}
                      {formatShortDate(opp.deadline)}
                    </span>
                    {opp.hasApplied && opp.applicationStatus ? (
                      <StatusPill status={opp.applicationStatus} />
                    ) : null}
                  </div>
                </div>
              );
            })}

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.total}
              onPageChange={setPage}
            />
          </div>

          <div className="hidden lg:col-span-7 lg:block">
            {detailLoading ? (
              <SkeletonCard lines={6} />
            ) : detailError ? (
              <Card>
                <CardBody className="flex flex-col items-start gap-3">
                  <p role="alert" className="text-sm text-[#B91C1C]">
                    {detailError}
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() => fetchDetail(selectedId)}
                  >
                    Retry
                  </Button>
                </CardBody>
              </Card>
            ) : (
              <OpportunityDetailPanel
                detail={detail}
                onToggleSave={handleToggleSave}
                savingBookmark={savingBookmarkId === detail?.opportunity?.id}
                onApply={handleApply}
                applying={applying}
                showFullPageLink
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
