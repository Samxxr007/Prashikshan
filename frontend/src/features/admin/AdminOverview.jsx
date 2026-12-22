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

export default function AdminOverview({ usersOnly = false }) {
  const { addToast } = useToast();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState(usersOnly ? "student" : "");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [pendingAction, setPendingAction] = useState(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 15 };
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.q = search.trim();

      const [statsRes, usersRes] = await Promise.all([
        usersOnly ? Promise.resolve(null) : apiClient.get("/admin/stats"),
        apiClient.get("/admin/users", { params }),
      ]);
      if (statsRes) setStats(statsRes.data);
      setUsers(usersRes.data?.items || []);
      setPagination(usersRes.data?.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.response?.data?.error?.message || "Unable to load administration data.");
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, statusFilter, search, usersOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleConfirmStatus() {
    if (!pendingAction) return;
    setSubmitting(true);
    try {
      await apiClient.patch(`/admin/users/${pendingAction.user.id}/status`, {
        status: pendingAction.nextStatus,
        reason: reason.trim(),
      });
      addToast({
        tone: "success",
        title: "Account status updated",
        description: `${pendingAction.user.name} is now ${pendingAction.nextStatus}.`,
      });
      setPendingAction(null);
      setReason("");
      await loadData();
    } catch (err) {
      addToast({
        tone: "error",
        title: "Update failed",
        description: err?.response?.data?.error?.message || "Could not update account status.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const statItems = stats
    ? [
        { label: "Registered students", value: stats.totalStudents ?? 0 },
        { label: "Registered companies", value: stats.totalCompanies ?? 0 },
        { label: "Pending company approvals", value: stats.pendingApprovals ?? 0 },
        { label: "Published opportunities", value: stats.publishedOpportunities ?? 0 },
        { label: "Pending opportunities", value: stats.pendingOpportunities ?? 0 },
        { label: "Active applications", value: stats.activeApplications ?? 0 },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#182230]">
          {usersOnly ? "Students & Accounts" : "Governance Overview"}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {usersOnly
            ? "Inspect registered accounts and suspend, archive, or reactivate access with audit logging."
            : "Live platform totals and account governance across students, companies, and opportunities."}
        </p>
      </div>

      {!usersOnly && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {loading && !stats
            ? Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="p-4">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="mt-3 h-7 w-12" />
                </Card>
              ))
            : statItems.map((item) => (
                <Card key={item.label} className="p-4">
                  <p className="text-xs font-medium text-[#64748B]">{item.label}</p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-[#182230]">
                    {item.value}
                  </p>
                </Card>
              ))}
        </div>
      )}

      <Card className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#182230]">Account Directory</h2>
            <p className="text-xs text-[#64748B]">
              Suspending or archiving an account revokes all active sessions immediately.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              aria-label="Search accounts"
              placeholder="Search name or email"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="sm:w-56"
            />
            <Select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All roles</option>
              <option value="student">Students</option>
              <option value="industry">Industry</option>
              <option value="admin">Admins</option>
            </Select>
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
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
              {Array.from({ length: 5 }).map((_, idx) => (
                <Skeleton key={idx} className="h-12 w-full" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <EmptyState
              title="No matching accounts"
              description="Try clearing filters or searching with a different name or email."
            />
          ) : (
            <TableRegion label="Account directory">
              <Table caption="Registered accounts">
                <TableHead>
                  <TableRow>
                    <Th>Account</Th>
                    <Th>Role</Th>
                    <Th>Status</Th>
                    <Th>Joined</Th>
                    <Th className="text-right">Actions</Th>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id}>
                      <Td label="Account">
                        <p className="font-medium text-[#182230]">{u.name || "Unnamed user"}</p>
                        <p className="text-xs text-[#64748B]">{u.email}</p>
                      </Td>
                      <Td label="Role">
                        <Badge variant="neutral">{u.role}</Badge>
                      </Td>
                      <Td label="Status">
                        <StatusPill status={u.status || "active"} />
                      </Td>
                      <Td label="Joined">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                      </Td>
                      <Td label="Actions" className="text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                          {u.status !== "active" ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setPendingAction({ user: u, nextStatus: "active" })}
                            >
                              Reactivate
                            </Button>
                          ) : (
                            <>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setPendingAction({ user: u, nextStatus: "suspended" })}
                              >
                                Suspend
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => setPendingAction({ user: u, nextStatus: "archived" })}
                              >
                                Archive
                              </Button>
                            </>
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
        onConfirm={handleConfirmStatus}
        loading={submitting}
        title={
          pendingAction
            ? `Set ${pendingAction.user.name} to ${pendingAction.nextStatus}?`
            : "Confirm action"
        }
        description={
          pendingAction?.nextStatus === "active"
            ? "This restores sign-in access for the account."
            : "Active sessions for this account will be revoked immediately. This action is recorded in the audit log."
        }
        confirmLabel={
          pendingAction?.nextStatus === "active" ? "Reactivate account" : `Confirm ${pendingAction?.nextStatus}`
        }
        variant={pendingAction?.nextStatus === "archived" ? "danger" : "primary"}
      >
        <div className="mt-3">
          <Textarea
            label="Audit reason (optional)"
            placeholder="Document why this account status is changing"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
