import { useCallback, useEffect, useState } from "react";
import apiClient from "../../lib/apiClient";
import {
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

export default function AdminCompanies() {
  const { addToast } = useToast();
  const [companies, setCompanies] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [pendingAction, setPendingAction] = useState(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 15 };
      if (statusFilter) params.verificationStatus = statusFilter;
      if (search.trim()) params.q = search.trim();
      const { data } = await apiClient.get("/admin/companies", { params });
      setCompanies(data?.items || []);
      setPagination(data?.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.response?.data?.error?.message || "Unable to load companies.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  async function handleConfirmVerification() {
    if (!pendingAction) return;
    setSubmitting(true);
    try {
      await apiClient.patch(`/admin/companies/${pendingAction.company.id}/verification`, {
        verificationStatus: pendingAction.nextStatus,
        moderationNote: note.trim(),
      });
      addToast({
        tone: "success",
        title: "Verification updated",
        description: `${pendingAction.company.companyName || "Company"} marked as ${pendingAction.nextStatus}.`,
      });
      setPendingAction(null);
      setNote("");
      await loadCompanies();
    } catch (err) {
      addToast({
        tone: "error",
        title: "Update failed",
        description: err?.response?.data?.error?.message || "Could not update company verification.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#182230]">
          Company Verification
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Review industry accounts before approving their recruitment presence on Prashikshan.
        </p>
      </div>

      <Card className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            aria-label="Search companies"
            placeholder="Search company, sector, or contact"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="sm:w-72"
          />
          <Select
            aria-label="Filter by verification status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All verification states</option>
            <option value="pending">Pending review</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </Select>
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
          ) : companies.length === 0 ? (
            <EmptyState
              title="No companies found"
              description="Companies registered through onboarding will appear here for review."
            />
          ) : (
            <TableRegion label="Company verification queue">
              <Table caption="Companies pending or completed verification">
                <TableHead>
                  <TableRow>
                    <Th>Company</Th>
                    <Th>Sector</Th>
                    <Th>Contact</Th>
                    <Th>Verification</Th>
                    <Th className="text-right">Actions</Th>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {companies.map((c) => (
                    <TableRow key={c.id}>
                      <Td label="Company">
                        <p className="font-medium text-[#182230]">
                          {c.companyName || "Unnamed organization"}
                        </p>
                        {c.website ? (
                          <a
                            href={c.website}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-[#2457D6] hover:underline"
                          >
                            {c.website}
                          </a>
                        ) : (
                          <span className="text-xs text-[#94A3B8]">No website provided</span>
                        )}
                      </Td>
                      <Td label="Sector">{c.sector || "—"}</Td>
                      <Td label="Contact">{c.contactEmail || "—"}</Td>
                      <Td label="Verification">
                        <StatusPill status={c.verificationStatus || "pending"} />
                      </Td>
                      <Td label="Actions" className="text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                          {c.verificationStatus !== "verified" && (
                            <Button
                              size="sm"
                              onClick={() => setPendingAction({ company: c, nextStatus: "verified" })}
                            >
                              Verify
                            </Button>
                          )}
                          {c.verificationStatus !== "rejected" && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => setPendingAction({ company: c, nextStatus: "rejected" })}
                            >
                              Reject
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
          setNote("");
        }}
        onConfirm={handleConfirmVerification}
        loading={submitting}
        title={
          pendingAction
            ? `Mark ${pendingAction.company.companyName || "company"} as ${pendingAction.nextStatus}?`
            : "Confirm verification"
        }
        description="The company receives a notification and this decision is logged in the audit trail."
        confirmLabel={pendingAction?.nextStatus === "verified" ? "Verify company" : "Reject company"}
        variant={pendingAction?.nextStatus === "rejected" ? "danger" : "primary"}
      >
        <div className="mt-3">
          <Textarea
            label="Moderation note (optional)"
            placeholder="Add context for this verification decision"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
