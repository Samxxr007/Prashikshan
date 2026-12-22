import { useEffect, useState } from "react";
import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import apiClient from "../../lib/apiClient";
import { Button, Card, EmptyState, Skeleton, useToast } from "../../components/ui";

const EXPORT_DATASETS = [
  { id: "summary", label: "Summary CSV" },
  { id: "opportunities", label: "Opportunities CSV" },
  { id: "applications", label: "Applications CSV" },
  { id: "companies", label: "Companies CSV" },
];

export default function AdminReports() {
  const { addToast } = useToast();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const { data } = await apiClient.get("/admin/reports");
        if (active) setReport(data);
      } catch (err) {
        if (active) {
          setError(err?.response?.data?.error?.message || "Unable to load report metrics.");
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

  async function handleExport(dataset) {
    setExporting(dataset);
    try {
      const response = await apiClient.get("/admin/reports/export", {
        params: { dataset },
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `prashikshan-${dataset}-report.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      addToast({ tone: "success", title: "Export ready", description: `Downloaded ${dataset} CSV.` });
    } catch (err) {
      addToast({
        tone: "error",
        title: "Export failed",
        description: err?.response?.data?.error?.message || "Unable to export CSV report.",
      });
    } finally {
      setExporting("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#182230]">
            Platform Reports
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Computed exclusively from live Firestore records. Rates appear only when sufficient data exists.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {EXPORT_DATASETS.map((ds) => (
            <Button
              key={ds.id}
              variant="secondary"
              size="sm"
              loading={exporting === ds.id}
              onClick={() => handleExport(ds.id)}
            >
              <ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" />
              <span>{ds.label}</span>
            </Button>
          ))}
        </div>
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
            <Card key={i} className="p-5">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="mt-4 h-24 w-full" />
            </Card>
          ))}
        </div>
      ) : !report || !report.hasData ? (
        <Card className="p-8">
          <EmptyState
            title="Insufficient data for reports"
            description="No student, company, opportunity, or application records exist yet. Metrics will appear automatically once platform activity begins."
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-5">
            <h2 className="text-base font-semibold text-[#182230]">Participation</h2>
            <p className="text-xs text-[#64748B]">Unique students and verified industry partners</p>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-[#64748B]">Registered students</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-[#182230]">
                  {report.participation.totalStudents}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Students with applications</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-[#182230]">
                  {report.participation.studentsWithApplications}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Registered companies</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-[#182230]">
                  {report.participation.totalCompanies}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Verified companies</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-[#182230]">
                  {report.participation.verifiedCompanies}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-semibold text-[#182230]">Application Conversion</h2>
            <p className="text-xs text-[#64748B]">
              Denominator excludes withdrawn applications ({report.applications.nonWithdrawn} active/decided).
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-[#64748B]">Total applications</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-[#182230]">
                  {report.applications.total}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Shortlist + accepted rate</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-[#182230]">
                  {report.applications.shortlistRate !== null
                    ? `${report.applications.shortlistRate}%`
                    : "Not enough data"}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Acceptance rate</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-[#182230]">
                  {report.applications.acceptanceRate !== null
                    ? `${report.applications.acceptanceRate}%`
                    : "Not enough data"}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Withdrawn</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-[#182230]">
                  {report.applications.byStatus.Withdrawn}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-semibold text-[#182230]">Applications by Status</h2>
            <div className="mt-4 space-y-2 text-sm">
              {Object.entries(report.applications.byStatus).map(([label, count]) => (
                <div
                  key={label}
                  className="flex items-center justify-between border-b border-[#F1F5F9] py-1.5 last:border-0"
                >
                  <span className="text-[#475569]">{label}</span>
                  <span className="font-semibold tabular-nums text-[#182230]">{count}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-semibold text-[#182230]">Opportunities Breakdown</h2>
            <div className="mt-4 space-y-2 text-sm">
              {Object.entries(report.opportunities.byStatus).map(([label, count]) => (
                <div
                  key={label}
                  className="flex items-center justify-between border-b border-[#F1F5F9] py-1.5"
                >
                  <span className="capitalize text-[#475569]">{label} listings</span>
                  <span className="font-semibold tabular-nums text-[#182230]">{count}</span>
                </div>
              ))}
              {Object.entries(report.opportunities.byModeration).map(([label, count]) => (
                <div
                  key={`mod-${label}`}
                  className="flex items-center justify-between border-b border-[#F1F5F9] py-1.5 last:border-0"
                >
                  <span className="capitalize text-[#475569]">Moderation: {label}</span>
                  <span className="font-semibold tabular-nums text-[#182230]">{count}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
