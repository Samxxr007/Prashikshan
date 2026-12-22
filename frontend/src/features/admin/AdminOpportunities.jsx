import { useCallback, useEffect, useState } from "react";
import apiClient from "../../lib/apiClient";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Pagination,
  Select,
  Skeleton,
  StatusPill,
  Table,
  TableBody,
  TableHead,
  TableRegion,
  TableRow,
  Td,
  Textarea,
  Th,
  useToast,
} from "../../components/ui";

export default function AdminOpportunities() {
  const { addToast } = useToast();
  const [opportunities, setOpportunities] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [moderationFilter, setModerationFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [pendingAction, setPendingAction] = useState(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadOpportunities = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 15 };
      if (moderationFilter) params.moderationStatus = moderationFilter;
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.q = search.trim();
      const { data } = await apiClient.get("/admin/opportunities", { params });
      setOpportunities(data?.items || []);
      setPagination(data?.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.response?.data?.error?.message || "Unable to load opportunities.");
    } finally {
      setLoading(false);
    }
  }, [page, moderationFilter, statusFilter, search]);

  useEffect(() => {
    loadOpportunities();
  }, [loadOpportunities]);

  async function handleConfirmModeration() {
    if (!pendingAction) return;
    setSubmitting(true);
    try {
      await apiClient.patch(`/admin/opportunities/${pendingAction.opp.id}/moderation`, {
        moderationStatus: pendingAction.moderationStatus,
        ...(pendingAction.status ? { status: pendingAction.status } : {}),
        reason: reason.trim(),
      });
      addToast({
        tone: "success",
        title: "Moderation saved",
        description: `"${pendingAction.opp.title}" updated to ${pendingAction.moderationStatus}.`,
      });
      setPendingAction(null);
      setReason("");
      await loadOpportunities();
    } catch (err) {
      addToast({
        tone: "error",
        title: "Moderation failed",
        description: err?.response?.data?.error?.message || "Could not moderate opportunity.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#182230]">
          Opportunity Moderation
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Approve, reject, or archive listings before they become visible to students.
        </p>
      </div>

      <Card className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            aria-label="Search opportunities"
            placeholder="Search title, company, or location"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="sm:w-72"
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select
              aria-label="Filter by moderation status"
              value={moderationFilter}
              onChange={(e) => {
                setModerationFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All moderation states</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </Select>
            <Select
              aria-label="Filter by publication status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All publication states</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="closed">Closed</option>
              <option value="archived">Archived</option>
            </Select>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
          >
            {error}
          </div>
        )}

        <div className="mt-4">
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-12 w-full" />
              ))}
            </div>
          ) : opportunities.length === 0 ? (
            <EmptyState
              title="No opportunities to review"
              description="Submitted internships and industry projects will appear here."
            />
          ) : (
            <TableRegion label="Opportunity moderation table">
              <Table caption="Opportunities requiring or completed moderation">
                <TableHead>
                  <TableRow>
                    <Th>Opportunity</Th>
                    <Th>Type</Th>
                    <Th>Listing</Th>
                    <Th>Moderation</Th>
                    <Th>Applicants</Th>
                    <Th className="text-right">Actions</Th>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {opportunities.map((o) => (
                    <TableRow key={o.id}>
                      <Td label="Opportunity">
                        <p className="font-medium text-[#182230]">{o.title || "Untitled"}</p>
                        <p className="text-xs text-[#64748B]">
                          {o.companyName || "—"} {o.location ? `· ${o.location}` : ""}
                        </p>
                      </Td>
                      <Td label="Type">
                        <Badge variant="neutral">{o.type || "internship"}</Badge>
                      </Td>
                      <Td label="Listing">
                        <StatusPill status={o.status || "draft"} />
                      </Td>
                      <Td label="Moderation">
                        <StatusPill status={o.moderationStatus || "pending"} />
                      </Td>
                      <Td label="Applicants" numeric>
                        {Number(o.applicantCount || 0)}
                      </Td>
                      <Td label="Actions" className="text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                          {o.moderationStatus !== "approved" && (
                            <Button
                              size="sm"
                              onClick={() =>
                                setPendingAction({ opp: o, moderationStatus: "approved" })
                              }
                            >
                              Approve
                            </Button>
                          )}
                          {o.moderationStatus !== "rejected" && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() =>
                                setPendingAction({ opp: o, moderationStatus: "rejected" })
                              }
                            >
                              Reject
                            </Button>
                          )}
                          {o.status !== "archived" && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                setPendingAction({
                                  opp: o,
                                  moderationStatus: o.moderationStatus || "approved",
                                  status: "archived",
                                })
                              }
                            >
                              Archive
                            </Button>
                          )}
                        </div>
                      </Td>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableRegion>
          )}
        </div>

        {pagination.totalPages > 1 && (
          <div className="mt-4">
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={() => {
          setPendingAction(null);
          setReason("");
        }}
        onConfirm={handleConfirmModeration}
        loading={submitting}
        title={
          pendingAction?.status === "archived"
            ? `Archive "${pendingAction.opp.title}"?`
            : `Set moderation to ${pendingAction?.moderationStatus}?`
        }
        description="The company owner is notified and this decision is logged in the audit trail."
        confirmLabel="Confirm decision"
        variant={pendingAction?.moderationStatus === "rejected" ? "danger" : "primary"}
      >
        <div className="mt-3">
          <Textarea
            label="Reason (optional)"
            placeholder="Document moderation feedback"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
