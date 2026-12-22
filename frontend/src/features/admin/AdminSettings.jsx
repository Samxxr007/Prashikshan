import { useCallback, useEffect, useState } from "react";
import apiClient from "../../lib/apiClient";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Pagination,
  Skeleton,
  Table,
  TableBody,
  TableHead,
  TableRegion,
  TableRow,
  Td,
  Th,
  useToast,
} from "../../components/ui";

export default function AdminSettings() {
  const { addToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [actionFilter, setActionFilter] = useState("");
  const [page, setPage] = useState(1);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [provisioning, setProvisioning] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const params = { page, limit: 15 };
      if (actionFilter.trim()) params.action = actionFilter.trim();
      const { data } = await apiClient.get("/admin/audit-logs", { params });
      setLogs(data?.items || []);
      setPagination(data?.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 });
    } catch {
      setLogs([]);
    } finally {
      setLoadingLogs(false);
    }
  }, [page, actionFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  async function handleProvisionAdmin(e) {
    e.preventDefault();
    setProvisioning(true);
    try {
      await apiClient.post("/admin/admins", { name, email, password });
      addToast({
        tone: "success",
        title: "Administrator provisioned",
        description: `${email} now has audited administrator access.`,
      });
      setName("");
      setEmail("");
      setPassword("");
      await loadLogs();
    } catch (err) {
      addToast({
        tone: "error",
        title: "Provisioning failed",
        description: err?.response?.data?.error?.message || "Check fields and password policy.",
      });
    } finally {
      setProvisioning(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#182230]">
          Audit Log & Governance Settings
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Review immutable administrative records and provision new administrators securely. Destructive database resets are disabled by policy.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-1">
          <h2 className="text-base font-semibold text-[#182230]">Provision Administrator</h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Public registration cannot create admin accounts. New admins are added only here or via CLI.
          </p>
          <form onSubmit={handleProvisionAdmin} className="mt-4 space-y-3">
            <Input
              label="Full name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ada Lovelace"
            />
            <Input
              label="Email address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@institution.edu"
            />
            <Input
              label="Initial password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, mixed case & number"
            />
            <Button type="submit" loading={provisioning} className="w-full">
              Create administrator
            </Button>
          </form>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#182230]">Audit Trail</h2>
              <p className="text-xs text-[#64748B]">
                Every privileged action, verification change, and status update.
              </p>
            </div>
            <Input
              aria-label="Filter by action"
              placeholder="Filter action (e.g. admin.update)"
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="sm:w-64"
            />
          </div>

          <div className="mt-4">
            {loadingLogs ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-11 w-full" />
                ))}
              </div>
            ) : logs.length === 0 ? (
              <EmptyState
                title="No audit events found"
                description="Administrative actions will appear here automatically."
              />
            ) : (
              <TableRegion label="Audit trail table">
                <Table caption="Administrative audit log">
                  <TableHead>
                    <TableRow>
                      <Th>Action</Th>
                      <Th>Actor</Th>
                      <Th>Target</Th>
                      <Th>Timestamp</Th>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id}>
                        <Td label="Action">
                          <Badge variant="neutral">{log.action}</Badge>
                        </Td>
                        <Td label="Actor">
                          <span className="text-xs text-[#475569]">
                            {log.actorRole} · {String(log.actorId || "").slice(0, 8)}
                          </span>
                        </Td>
                        <Td label="Target">
                          <span className="text-xs text-[#475569]">
                            {log.targetType}: {String(log.targetId || "").slice(0, 10)}
                          </span>
                        </Td>
                        <Td label="Timestamp">
                          {log.createdAt ? new Date(log.createdAt).toLocaleString() : "—"}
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
      </div>
    </div>
  );
}
