import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BriefcaseIcon,
  EyeIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  Badge,
  Button,
  Card,
  CardBody,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Input,
  Select,
  SkeletonCard,
  StatusPill,
  Table,
  TableBody,
  TableHead,
  TableRegion,
  TableRow,
  Tabs,
  Td,
  Textarea,
  Th,
  useToast,
} from "../../components/ui";
import apiClient, { extractApiError } from "../../lib/apiClient";
import { formatShortDate, toDateInputValue } from "./industryUtils";

const STATUS_TABS = [
  { id: "all", label: "All" },
  { id: "draft", label: "Drafts" },
  { id: "published", label: "Published" },
  { id: "closed", label: "Closed" },
  { id: "archived", label: "Archived" },
];

const TYPE_OPTIONS = [
  { value: "internship", label: "Internship" },
  { value: "project", label: "Project" },
  { value: "fellowship", label: "Fellowship" },
];

const WORK_MODE_OPTIONS = [
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "Onsite" },
];

const EMPTY_FORM = {
  title: "",
  description: "",
  type: "internship",
  workMode: "remote",
  location: "",
  stipend: "",
  durationWeeks: "12",
  deadline: "",
  requiredSkills: [],
  status: "draft",
};

function hydrateOpportunityForm(opp) {
  if (!opp) return { ...EMPTY_FORM };
  return {
    title: opp.title || "",
    description: opp.description || "",
    type: opp.type || "internship",
    workMode: opp.workMode || "remote",
    location: opp.location || "",
    stipend: opp.stipend || "",
    durationWeeks:
      opp.durationWeeks !== null && opp.durationWeeks !== undefined
        ? String(opp.durationWeeks)
        : "12",
    deadline: toDateInputValue(opp.deadline),
    requiredSkills: Array.isArray(opp.requiredSkills) ? opp.requiredSkills : [],
    status: opp.status || "draft",
  };
}

export default function OpportunityManager({ initialCreateOpen = false }) {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState("all");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editorOpen, setEditorOpen] = useState(initialCreateOpen);
  const [editingOpp, setEditingOpp] = useState(null);
  const [form, setForm] = useState(() => ({ ...EMPTY_FORM }));
  const [skillDraft, setSkillDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [previewOpp, setPreviewOpp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [transitioningId, setTransitioningId] = useState("");

  const loadOpportunities = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = activeTab !== "all" ? { status: activeTab } : {};
      const { data } = await apiClient.get("/opportunities/mine", { params });
      setItems(Array.isArray(data?.items) ? data.items : []);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadOpportunities();
  }, [loadOpportunities]);

  useEffect(() => {
    if (initialCreateOpen) {
      setEditingOpp(null);
      setForm({ ...EMPTY_FORM });
      setFormError("");
      setEditorOpen(true);
    }
  }, [initialCreateOpen]);

  function openCreateDialog() {
    setEditingOpp(null);
    setForm({ ...EMPTY_FORM });
    setSkillDraft("");
    setFormError("");
    setEditorOpen(true);
  }

  function openEditDialog(opp) {
    setEditingOpp(opp);
    setForm(hydrateOpportunityForm(opp));
    setSkillDraft("");
    setFormError("");
    setEditorOpen(true);
  }

  function addRequiredSkill() {
    const cleaned = skillDraft.trim();
    if (!cleaned) return;
    if (form.requiredSkills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setSkillDraft("");
      return;
    }
    setForm((prev) => ({
      ...prev,
      requiredSkills: [...prev.requiredSkills, cleaned],
    }));
    setSkillDraft("");
  }

  function removeRequiredSkill(skillToRemove) {
    setForm((prev) => ({
      ...prev,
      requiredSkills: prev.requiredSkills.filter((s) => s !== skillToRemove),
    }));
  }

  async function handleSaveOpportunity(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      type: form.type,
      workMode: form.workMode,
      location: form.location.trim(),
      stipend: form.stipend.trim(),
      durationWeeks: form.durationWeeks ? Number(form.durationWeeks) : undefined,
      requiredSkills: form.requiredSkills.filter(Boolean),
      deadline: form.deadline ? new Date(`${form.deadline}T23:59:59.000Z`).toISOString() : undefined,
      status: form.status,
    };

    try {
      if (editingOpp) {
        await apiClient.patch(`/opportunities/${editingOpp.id}`, payload);
        addToast({
          title: "Opportunity updated",
          tone: "success",
        });
      } else {
        await apiClient.post("/opportunities", payload);
        addToast({
          title:
            form.status === "published"
              ? "Opportunity published"
              : "Opportunity saved as draft",
          tone: "success",
        });
      }
      setEditorOpen(false);
      await loadOpportunities();
    } catch (err) {
      const msg = extractApiError(err).message;
      setFormError(msg);
      addToast({
        title: "Save failed",
        description: msg,
        tone: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusTransition(opp, nextStatus) {
    setTransitioningId(opp.id);
    try {
      const { data } = await apiClient.patch(`/opportunities/${opp.id}`, {
        status: nextStatus,
      });
      const updated = data?.opportunity || { ...opp, status: nextStatus };
      setItems((prev) =>
        prev.map((item) => (item.id === opp.id ? { ...item, ...updated } : item))
      );
      addToast({
        title: `Opportunity ${nextStatus}`,
        tone: "success",
      });
    } catch (err) {
      addToast({
        title: "Status update failed",
        description: extractApiError(err).message,
        tone: "error",
      });
    } finally {
      setTransitioningId("");
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/opportunities/${deleteTarget.id}`);
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      addToast({
        title: "Draft deleted",
        tone: "info",
      });
    } catch (err) {
      addToast({
        title: "Could not delete opportunity",
        description: extractApiError(err).message,
        tone: "error",
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
            Opportunities Manager
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Create, preview, publish, and manage lifecycle states for your
            company&apos;s open roles.
          </p>
        </div>

        <Button onClick={openCreateDialog}>
          <PlusIcon className="h-4 w-4" aria-hidden="true" />
          <span>Create opportunity</span>
        </Button>
      </div>

      <Tabs
        tabs={STATUS_TABS}
        activeTab={activeTab}
        onChange={setActiveTab}
        ariaLabel="Filter opportunities by status"
      />

      {loading ? (
        <SkeletonCard lines={4} />
      ) : error ? (
        <Card>
          <CardBody className="flex flex-col items-start gap-3">
            <p role="alert" className="text-sm text-[#B91C1C]">
              {error}
            </p>
            <Button variant="secondary" onClick={loadOpportunities}>
              Retry
            </Button>
          </CardBody>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={BriefcaseIcon}
          title={
            activeTab === "all"
              ? "No opportunities created yet"
              : `No ${activeTab} opportunities`
          }
          description="Create an opportunity draft, preview how students see it, and publish when ready."
          action={
            <Button onClick={openCreateDialog}>Create opportunity</Button>
          }
        />
      ) : (
        <Card>
          <TableRegion label="Owned opportunities table">
            <Table caption="Company opportunities with applicant counts and lifecycle actions">
              <TableHead>
                <TableRow>
                  <Th>Opportunity</Th>
                  <Th>Mode &amp; Deadline</Th>
                  <Th>Applicants</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((opp) => (
                  <TableRow key={opp.id}>
                    <Th scope="row" className="font-medium text-[#182230]">
                      <div>{opp.title}</div>
                      <div className="mt-0.5 text-xs font-normal capitalize text-[#475569]">
                        {opp.type} &middot; {opp.stipend || "Stipend unlisted"}
                      </div>
                    </Th>
                    <Td label="Mode & Deadline" className="text-xs text-[#475569]">
                      <div className="capitalize">{opp.workMode}</div>
                      <div className="tabular-nums">
                        Due {formatShortDate(opp.deadline)}
                      </div>
                    </Td>
                    <Td label="Applicants" numeric>
                      <Link
                        to={`/industry/opportunities/${opp.id}/applications`}
                        className="font-semibold text-[#2457D6] hover:underline"
                      >
                        Review applicants ({opp.applicantCount ?? 0})
                      </Link>
                    </Td>
                    <Td label="Status">
                      <StatusPill status={opp.status} />
                    </Td>
                    <Td label="Actions" className="text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPreviewOpp(opp)}
                          aria-label={`Preview ${opp.title}`}
                        >
                          <EyeIcon className="h-4 w-4" aria-hidden="true" />
                          <span>Preview</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(opp)}
                          aria-label={`Edit ${opp.title}`}
                        >
                          <PencilSquareIcon className="h-4 w-4" aria-hidden="true" />
                          <span>Edit</span>
                        </Button>
                        {opp.status === "draft" ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={transitioningId === opp.id}
                            onClick={() => handleStatusTransition(opp, "published")}
                          >
                            Publish
                          </Button>
                        ) : null}
                        {opp.status === "published" ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={transitioningId === opp.id}
                            onClick={() => handleStatusTransition(opp, "closed")}
                          >
                            Close
                          </Button>
                        ) : null}
                        {opp.status === "closed" ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={transitioningId === opp.id}
                            onClick={() => handleStatusTransition(opp, "archived")}
                          >
                            Archive
                          </Button>
                        ) : null}
                        {opp.status === "draft" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete draft ${opp.title}`}
                            onClick={() => setDeleteTarget(opp)}
                          >
                            <TrashIcon
                              className="h-4 w-4 text-[#B91C1C]"
                              aria-hidden="true"
                            />
                          </Button>
                        ) : null}
                      </div>
                    </Td>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableRegion>
        </Card>
      )}

      <Dialog
        open={editorOpen}
        onClose={() => !saving && setEditorOpen(false)}
        title={editingOpp ? `Edit ${editingOpp.title}` : "Create Opportunity"}
        description="Define role scope, deadline, and required skills for candidate matching."
        size="lg"
      >
        <form onSubmit={handleSaveOpportunity} className="space-y-4">
          {formError ? (
            <p
              role="alert"
              className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
            >
              {formError}
            </p>
          ) : null}

          <Input
            label="Role Title"
            required
            placeholder="e.g. Frontend Engineering Intern"
            value={form.title}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, title: e.target.value }))
            }
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select
              label="Type"
              value={form.type}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, type: e.target.value }))
              }
              options={TYPE_OPTIONS}
            />
            <Select
              label="Work Mode"
              value={form.workMode}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, workMode: e.target.value }))
              }
              options={WORK_MODE_OPTIONS}
            />
            <Input
              label="Deadline"
              type="date"
              required
              value={form.deadline}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, deadline: e.target.value }))
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Location"
              placeholder="e.g. Pune / India"
              value={form.location}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, location: e.target.value }))
              }
            />
            <Input
              label="Stipend"
              placeholder="e.g. INR 20,000 / mo"
              value={form.stipend}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, stipend: e.target.value }))
              }
            />
            <Input
              label="Duration (weeks)"
              type="number"
              min={1}
              max={104}
              value={form.durationWeeks}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, durationWeeks: e.target.value }))
              }
            />
          </div>

          <div>
            <div className="flex items-end gap-2">
              <Input
                containerClassName="flex-1"
                label="Required Skills"
                placeholder="e.g. React, TypeScript"
                value={skillDraft}
                onChange={(e) => setSkillDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.isComposing &&
                    !e.nativeEvent?.isComposing &&
                    e.keyCode !== 229
                  ) {
                    e.preventDefault();
                    addRequiredSkill();
                  }
                }}
              />
              <Button variant="secondary" onClick={addRequiredSkill}>
                Add skill
              </Button>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {form.requiredSkills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-[6px] border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-xs font-medium text-[#2457D6]"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => removeRequiredSkill(skill)}
                    aria-label={`Remove ${skill}`}
                    className="rounded p-0.5 hover:bg-[#DBEAFE]"
                  >
                    <XMarkIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <Textarea
            label="Role Description"
            required
            rows={4}
            placeholder="Describe project responsibilities, expected deliverables, and mentorship."
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
          />

          {!editingOpp ? (
            <Select
              label="Initial Status"
              value={form.status}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, status: e.target.value }))
              }
              options={[
                { value: "draft", label: "Save as Draft" },
                { value: "published", label: "Publish Immediately" },
              ]}
            />
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
            <Button
              variant="secondary"
              onClick={() =>
                setPreviewOpp({
                  ...form,
                  companyName: editingOpp?.companyName || "Your Company",
                  durationWeeks: Number(form.durationWeeks) || 12,
                })
              }
            >
              <EyeIcon className="h-4 w-4" aria-hidden="true" />
              <span>Preview student view</span>
            </Button>

            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={saving}
                onClick={() => setEditorOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                {saving
                  ? "Saving..."
                  : editingOpp
                  ? "Save changes"
                  : form.status === "published"
                  ? "Publish opportunity"
                  : "Save draft"}
              </Button>
            </div>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(previewOpp)}
        onClose={() => setPreviewOpp(null)}
        title="Student View Preview"
        description="Preview how this role appears to students in Opportunity Explorer."
        size="lg"
      >
        {previewOpp ? (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#182230]">
                  {previewOpp.title || "Untitled Opportunity"}
                </h2>
                <p className="mt-0.5 text-xs text-[#475569]">
                  {previewOpp.companyName || "Your Company"} &middot;{" "}
                  <span className="capitalize">{previewOpp.workMode}</span>
                  {previewOpp.location ? ` · ${previewOpp.location}` : ""}
                </p>
              </div>
              <Button variant="primary" size="sm" disabled>
                Apply now (Student preview)
              </Button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-[#475569]">Type</dt>
                <dd className="mt-0.5 font-semibold capitalize text-[#182230]">
                  {previewOpp.type}
                </dd>
              </div>
              <div>
                <dt className="text-[#475569]">Duration</dt>
                <dd className="mt-0.5 tabular-nums font-semibold text-[#182230]">
                  {previewOpp.durationWeeks ? `${previewOpp.durationWeeks} weeks` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[#475569]">Stipend</dt>
                <dd className="mt-0.5 tabular-nums font-semibold text-[#182230]">
                  {previewOpp.stipend || "Unlisted"}
                </dd>
              </div>
              <div>
                <dt className="text-[#475569]">Deadline</dt>
                <dd className="mt-0.5 tabular-nums font-semibold text-[#182230]">
                  {formatShortDate(previewOpp.deadline)}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="font-display text-xs font-semibold text-[#475569]">
                Required Skills
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Array.isArray(previewOpp.requiredSkills) &&
                previewOpp.requiredSkills.length > 0 ? (
                  previewOpp.requiredSkills.map((s) => (
                    <Badge key={s} tone="primary">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-[#64748B]">None specified</span>
                )}
              </div>
            </div>

            <div>
              <h3 className="font-display text-xs font-semibold text-[#475569]">
                Description
              </h3>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#182230]">
                {previewOpp.description || "No description provided."}
              </p>
            </div>
          </div>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        tone="danger"
        title="Delete draft opportunity?"
        description={`"${deleteTarget?.title || "This draft"}" will be permanently removed.`}
        confirmLabel="Delete draft"
        cancelLabel="Keep draft"
      />
    </div>
  );
}
