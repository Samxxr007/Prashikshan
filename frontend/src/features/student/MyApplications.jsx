import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardDocumentCheckIcon } from "@heroicons/react/24/outline";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Select,
  SkeletonCard,
  StatusPill,
  Table,
  TableBody,
  TableHead,
  TableRegion,
  TableRow,
  Td,
  Th,
  useToast,
} from "../../components/ui";
import apiClient, { extractApiError } from "../../lib/apiClient";
import { formatShortDate } from "./studentUtils";

const WITHDRAWABLE_STATUSES = new Set(["Submitted", "Under review", "Shortlisted"]);

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "Submitted", label: "Submitted" },
  { value: "Under review", label: "Under review" },
  { value: "Shortlisted", label: "Shortlisted" },
  { value: "Accepted", label: "Accepted" },
  { value: "Rejected", label: "Rejected" },
  { value: "Withdrawn", label: "Withdrawn" },
];

export default function MyApplications() {
  const { addToast } = useToast();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await apiClient.get("/applications/mine");
      const list = Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data?.applications)
        ? data.applications
        : [];
      setApplications(list);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return applications;
    return applications.filter((app) => app.status === statusFilter);
  }, [applications, statusFilter]);

  async function handleConfirmWithdraw() {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      const { data } = await apiClient.patch(
        `/applications/${withdrawTarget.id}/withdraw`
      );
      const updated = data?.application || {
        ...withdrawTarget,
        status: "Withdrawn",
      };
      setApplications((prev) =>
        prev.map((a) => (a.id === withdrawTarget.id ? { ...a, ...updated } : a))
      );
      addToast({
        title: "Application withdrawn",
        description: `Your application for ${
          withdrawTarget.opportunityTitle || "this role"
        } has been withdrawn.`,
        tone: "info",
      });
      setWithdrawTarget(null);
    } catch (err) {
      addToast({
        title: "Could not withdraw application",
        description: extractApiError(err).message,
        tone: "error",
      });
    } finally {
      setWithdrawing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
            My Applications
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Monitor application review stages or withdraw active submissions.
          </p>
        </div>

        <div className="w-full sm:w-56">
          <Select
            label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={STATUS_OPTIONS}
          />
        </div>
      </div>

      {loading ? (
        <SkeletonCard lines={4} />
      ) : error ? (
        <Card>
          <CardBody className="flex flex-col items-start gap-3">
            <p role="alert" className="text-sm text-[#B91C1C]">
              {error}
            </p>
            <Button variant="secondary" onClick={loadApplications}>
              Retry
            </Button>
          </CardBody>
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardDocumentCheckIcon}
          title={
            applications.length === 0
              ? "No applications yet"
              : "No applications match this status"
          }
          description={
            applications.length === 0
              ? "Apply to published opportunities to track your progress here."
              : "Select another status filter to view your remaining submissions."
          }
          action={
            applications.length === 0 ? (
              <Link
                to="/student/opportunities"
                className="inline-flex min-h-10 items-center rounded-[6px] bg-[#2457D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D46B0]"
              >
                Explore opportunities
              </Link>
            ) : (
              <Button variant="secondary" onClick={() => setStatusFilter("all")}>
                Show all applications
              </Button>
            )
          }
        />
      ) : (
        <Card>
          <CardHeader>
            <h2
              id="my-applications-heading"
              className="font-display text-base font-semibold text-[#182230]"
            >
              Application History ({filtered.length})
            </h2>
          </CardHeader>
          <TableRegion labelledBy="my-applications-heading">
            <Table caption="Your submitted applications and statuses">
              <TableHead>
                <TableRow>
                  <Th>Opportunity</Th>
                  <Th>Match Score</Th>
                  <Th>Applied</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Action</Th>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((app) => {
                  const canWithdraw = WITHDRAWABLE_STATUSES.has(app.status);
                  return (
                    <TableRow key={app.id}>
                      <Th scope="row" className="font-medium text-[#182230]">
                        <Link
                          to={`/student/opportunities/${app.opportunityId}`}
                          className="hover:text-[#2457D6] hover:underline"
                        >
                          {app.opportunityTitle || app.title || "Opportunity"}
                        </Link>
                        <div className="mt-0.5 text-xs font-normal text-[#475569]">
                          {app.companyName || "Employer"}
                        </div>
                      </Th>
                      <Td label="Match Score" numeric className="font-semibold text-[#2457D6]">
                        {typeof app.matchScoreSnapshot === "number"
                          ? `${app.matchScoreSnapshot}%`
                          : "—"}
                      </Td>
                      <Td label="Applied" numeric className="text-xs text-[#475569]">
                        {formatShortDate(app.createdAt)}
                      </Td>
                      <Td label="Status">
                        <StatusPill status={app.status} />
                      </Td>
                      <Td label="Action" className="text-right">
                        {canWithdraw ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setWithdrawTarget(app)}
                          >
                            Withdraw
                          </Button>
                        ) : (
                          <span className="text-xs text-[#64748B]">Finalized</span>
                        )}
                      </Td>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableRegion>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        onClose={() => !withdrawing && setWithdrawTarget(null)}
        onConfirm={handleConfirmWithdraw}
        loading={withdrawing}
        tone="danger"
        title="Withdraw application?"
        description={`Withdrawing "${
          withdrawTarget?.opportunityTitle || "this application"
        }" is permanent and you cannot re-apply to the same opportunity.`}
        confirmLabel="Withdraw application"
        cancelLabel="Keep application"
      />
    </div>
  );
}
