import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  DocumentTextIcon,
  PlusIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Input,
  Select,
  SkeletonCard,
  StatusPill,
  Textarea,
  useToast,
} from "../../components/ui";
import apiClient, { extractApiError } from "../../lib/apiClient";
import { useAuth } from "../../lib/authContext";
import {
  formatFileSize,
  formatShortDate,
  validateResumeFile,
} from "./studentUtils";

const VISIBILITY_OPTIONS = [
  {
    value: "employers",
    label: "Visible to verified employers in Talent Discovery",
  },
  {
    value: "private",
    label: "Private (visible only on opportunities you apply to)",
  },
];

function hydrateForm(profile) {
  return {
    name: profile?.name || "",
    college: profile?.college || "",
    course: profile?.course || "",
    semester: profile?.semester || "",
    graduationYear:
      profile?.graduationYear !== null && profile?.graduationYear !== undefined
        ? String(profile.graduationYear)
        : "",
    bio: profile?.bio || "",
    skills: Array.isArray(profile?.skills)
      ? profile.skills.filter((s) => typeof s === "string" && s.trim().length > 0)
      : [],
    privacy: {
      profileVisibility: profile?.privacy?.profileVisibility || "employers",
      showEmailToIndustry: Boolean(profile?.privacy?.showEmailToIndustry),
      showResumeToApplicantsOnly:
        profile?.privacy?.showResumeToApplicantsOnly ?? true,
    },
  };
}

export default function StudentProfile() {
  const { user, refreshUser } = useAuth();
  const { addToast } = useToast();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(() => hydrateForm(null));
  const [skillDraft, setSkillDraft] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeError, setResumeError] = useState("");
  const [downloadingResume, setDownloadingResume] = useState(false);
  const [confirmDeleteResume, setConfirmDeleteResume] = useState(false);
  const [deletingResume, setDeletingResume] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await apiClient.get("/student/profile");
      const fetched = data?.profile || data || null;
      setProfile(fetched);
      setForm(hydrateForm(fetched));
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  function addSkillTag() {
    const cleaned = skillDraft.trim();
    if (!cleaned) return;
    const exists = form.skills.some(
      (existing) => existing.toLowerCase() === cleaned.toLowerCase()
    );
    if (exists) {
      setSkillDraft("");
      return;
    }
    setForm((prev) => ({ ...prev, skills: [...prev.skills, cleaned] }));
    setSkillDraft("");
  }

  function removeSkillTag(skillToRemove) {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((item) => item !== skillToRemove),
    }));
  }

  async function handleSaveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setSaveError("");

    const payload = {
      name: form.name.trim(),
      college: form.college.trim(),
      course: form.course.trim(),
      semester: form.semester.trim(),
      bio: form.bio.trim(),
      skills: form.skills.map((s) => s.trim()).filter(Boolean),
      privacy: form.privacy,
    };

    if (form.graduationYear.trim()) {
      const parsedYear = Number(form.graduationYear.trim());
      if (!Number.isNaN(parsedYear)) {
        payload.graduationYear = parsedYear;
      }
    }

    try {
      const { data } = await apiClient.put("/student/profile", payload);
      const updated = data?.profile || data;
      setProfile(updated);
      setForm(hydrateForm(updated));
      await refreshUser?.();
      addToast({
        title: "Profile saved",
        description: "Your student profile and privacy settings are updated.",
        tone: "success",
      });
    } catch (err) {
      const msg = extractApiError(err).message;
      setSaveError(msg);
      addToast({
        title: "Could not save profile",
        description: msg,
        tone: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleResumeSelected(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setResumeError("");
    const validationErr = validateResumeFile(file);
    if (validationErr) {
      setResumeError(validationErr);
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);

    setUploadingResume(true);
    try {
      const { data } = await apiClient.post("/student/resume", formData);
      const nextProfile = data?.profile
        ? data.profile
        : { ...profile, resume: data?.resume || profile?.resume };
      setProfile(nextProfile);
      addToast({
        title: "Resume uploaded",
        description: `${file.name} is attached to your profile.`,
        tone: "success",
      });
    } catch (err) {
      const msg = extractApiError(err).message;
      setResumeError(msg);
      addToast({
        title: "Resume upload failed",
        description: msg,
        tone: "error",
      });
    } finally {
      setUploadingResume(false);
    }
  }

  async function handleDownloadResume() {
    const studentId = profile?.userId || user?.id;
    if (!studentId || !profile?.resume) return;

    setDownloadingResume(true);
    setResumeError("");
    try {
      const response = await apiClient.get(`/students/${studentId}/resume`, {
        responseType: "blob",
      });
      const blobUrl = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = profile.resume.fileName || "resume.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      const msg = extractApiError(err).message;
      setResumeError(msg);
      addToast({
        title: "Could not download resume",
        description: msg,
        tone: "error",
      });
    } finally {
      setDownloadingResume(false);
    }
  }

  async function handleDeleteResume() {
    setDeletingResume(true);
    setResumeError("");
    try {
      const { data } = await apiClient.delete("/student/resume");
      const nextProfile = data?.profile
        ? data.profile
        : { ...profile, resume: null };
      setProfile(nextProfile);
      setConfirmDeleteResume(false);
      addToast({
        title: "Resume removed",
        tone: "info",
      });
    } catch (err) {
      const msg = extractApiError(err).message;
      setResumeError(msg);
      addToast({
        title: "Could not delete resume",
        description: msg,
        tone: "error",
      });
    } finally {
      setDeletingResume(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard lines={3} />
        <SkeletonCard lines={5} />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardBody className="flex flex-col items-start gap-3">
          <h1 className="font-display text-xl font-bold text-[#182230]">
            Profile &amp; Resume
          </h1>
          <p role="alert" className="text-sm text-[#B91C1C]">
            {error}
          </p>
          <Button variant="secondary" onClick={loadProfile}>
            Retry
          </Button>
        </CardBody>
      </Card>
    );
  }

  const profileCompletion = profile?.profileCompletion ?? 0;
  const verifiedSkills = Array.isArray(profile?.verifiedSkills)
    ? profile.verifiedSkills
    : [];
  const resume = profile?.resume || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
            Student Profile &amp; Resume
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Manage academic details, verified credentials, resume attachment, and
            employer privacy preferences.
          </p>
        </div>

        <div className="min-w-48 rounded-[8px] border border-[#E2E8F0] bg-white px-4 py-2.5">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-medium text-[#475569]">Profile readiness</span>
            <span className="tabular-nums font-bold text-[#2457D6]">
              {profileCompletion}%
            </span>
          </div>
          <div
            className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
            role="progressbar"
            aria-valuenow={profileCompletion}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Profile readiness"
          >
            <div
              className="h-full bg-[#2457D6]"
              style={{ width: `${Math.min(100, Math.max(0, profileCompletion))}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <form onSubmit={handleSaveProfile} className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <h2 className="font-display text-base font-semibold text-[#182230]">
                Academic &amp; Personal Details
              </h2>
            </CardHeader>
            <CardBody className="space-y-4">
              {saveError ? (
                <p
                  role="alert"
                  className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm font-medium text-[#B91C1C]"
                >
                  {saveError}
                </p>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  required
                />
                <Input
                  label="College / Institution"
                  placeholder="e.g. Pune Institute of Engineering"
                  value={form.college}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, college: e.target.value }))
                  }
                />
                <Input
                  label="Course / Program"
                  placeholder="e.g. B.Tech Computer Science"
                  value={form.course}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, course: e.target.value }))
                  }
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Semester"
                    placeholder="e.g. 6"
                    value={form.semester}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, semester: e.target.value }))
                    }
                  />
                  <Input
                    label="Graduation Year"
                    type="number"
                    min={2020}
                    max={2035}
                    placeholder="2027"
                    value={form.graduationYear}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        graduationYear: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <Textarea
                label="Short Bio"
                placeholder="Summarize your technical focus, coursework, or project experience."
                value={form.bio}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, bio: e.target.value }))
                }
                rows={3}
              />

              <div>
                <div className="flex items-end gap-2">
                  <Input
                    containerClassName="flex-1"
                    label="Self-Reported Skills"
                    helperText="Add individual skills (distinct from platform-assessed credentials)."
                    placeholder="e.g. React, PostgreSQL"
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
                        addSkillTag();
                      }
                    }}
                  />
                  <Button variant="secondary" onClick={addSkillTag}>
                    <PlusIcon className="h-4 w-4" aria-hidden="true" />
                    <span>Add</span>
                  </Button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {form.skills.length === 0 ? (
                    <span className="text-xs text-[#64748B]">
                      No self-reported skills added yet.
                    </span>
                  ) : (
                    form.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-xs font-medium text-[#2457D6]"
                      >
                        <span>{skill}</span>
                        <button
                          type="button"
                          onClick={() => removeSkillTag(skill)}
                          aria-label={`Remove ${skill}`}
                          className="rounded p-0.5 hover:bg-[#DBEAFE]"
                        >
                          <XMarkIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-display text-base font-semibold text-[#182230]">
                Employer Privacy Controls
              </h2>
            </CardHeader>
            <CardBody>
              <fieldset className="space-y-4">
                <legend className="sr-only">Employer visibility and contact controls</legend>

                <Select
                  label="Profile Visibility"
                  value={form.privacy.profileVisibility}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      privacy: {
                        ...prev.privacy,
                        profileVisibility: e.target.value,
                      },
                    }))
                  }
                  options={VISIBILITY_OPTIONS}
                />

                <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#182230]">
                  <input
                    type="checkbox"
                    checked={form.privacy.showEmailToIndustry}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        privacy: {
                          ...prev.privacy,
                          showEmailToIndustry: e.target.checked,
                        },
                      }))
                    }
                    className="mt-0.5 h-4 w-4 accent-[#2457D6]"
                  />
                  <span>
                    Allow verified industry teams to view my email address in
                    Talent Discovery
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#182230]">
                  <input
                    type="checkbox"
                    checked={form.privacy.showResumeToApplicantsOnly}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        privacy: {
                          ...prev.privacy,
                          showResumeToApplicantsOnly: e.target.checked,
                        },
                      }))
                    }
                    className="mt-0.5 h-4 w-4 accent-[#2457D6]"
                  />
                  <span>
                    Restrict resume downloads strictly to employers I have
                    applied to
                  </span>
                </label>
              </fieldset>

              <div className="mt-5 flex justify-end border-t border-[#E2E8F0] pt-4">
                <Button type="submit" loading={saving}>
                  {saving ? "Saving..." : "Save Profile"}
                </Button>
              </div>
            </CardBody>
          </Card>
        </form>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <h2 className="font-display text-base font-semibold text-[#182230]">
                Resume Attachment
              </h2>
            </CardHeader>
            <CardBody className="space-y-4">
              {resumeError ? (
                <p
                  role="alert"
                  className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
                >
                  {resumeError}
                </p>
              ) : null}

              {resume ? (
                <div className="rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="flex items-start gap-3">
                    <DocumentTextIcon
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#2457D6]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#182230]">
                        {resume.fileName}
                      </p>
                      <p className="mt-0.5 tabular-nums text-xs text-[#475569]">
                        {formatFileSize(resume.sizeBytes)} &middot; Uploaded{" "}
                        {formatShortDate(resume.uploadedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={downloadingResume}
                      onClick={handleDownloadResume}
                    >
                      <ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" />
                      <span>Download</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setConfirmDeleteResume(true)}
                    >
                      <TrashIcon className="h-4 w-4" aria-hidden="true" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={DocumentTextIcon}
                  title="No resume uploaded"
                  description="Upload a PDF or DOCX resume (up to 5 MB) to strengthen your applications."
                />
              )}

              <div>
                <input
                  ref={fileInputRef}
                  id="resume-file-input"
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleResumeSelected}
                  className="sr-only"
                />
                <Button
                  variant="secondary"
                  loading={uploadingResume}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full"
                >
                  <ArrowUpTrayIcon className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {uploadingResume
                      ? "Uploading resume..."
                      : resume
                      ? "Replace resume (PDF / DOCX, max 5 MB)"
                      : "Upload resume (PDF / DOCX, max 5 MB)"}
                  </span>
                </Button>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#182230]">
                Platform-Assessed Skills
              </h2>
              <Badge tone="neutral" className="tabular-nums">
                {verifiedSkills.length}
              </Badge>
            </CardHeader>
            <CardBody>
              {verifiedSkills.length === 0 ? (
                <EmptyState
                  title="No platform-assessed skills yet"
                  description="Complete a learning roadmap and pass a server-graded assessment (80% threshold) to earn verified skill badges."
                  action={
                    <Link
                      to="/learning"
                      className="inline-flex min-h-9 items-center rounded-[6px] bg-[#2457D6] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D46B0]"
                    >
                      Open Learning &amp; Tests
                    </Link>
                  }
                />
              ) : (
                <ul className="divide-y divide-[#E2E8F0]">
                  {verifiedSkills.map((item, idx) => {
                    const maxScore = item.maxScore || 100;
                    const percentage =
                      typeof item.percentage === "number"
                        ? item.percentage
                        : Math.round(((item.score || 0) / maxScore) * 100);
                    const statusKey =
                      item.verificationStatus || "platform_assessed";

                    return (
                      <li key={`${item.skill}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#182230]">
                              {item.skill}
                            </p>
                            <p className="mt-0.5 tabular-nums text-xs text-[#475569]">
                              Score: {item.score ?? 0} / {maxScore} ({percentage}%)
                              {item.version ? ` · ${item.version}` : ""}
                              {item.verifiedAt
                                ? ` · ${formatShortDate(item.verifiedAt)}`
                                : ""}
                            </p>
                          </div>
                          <StatusPill status={statusKey} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteResume}
        onClose={() => !deletingResume && setConfirmDeleteResume(false)}
        onConfirm={handleDeleteResume}
        loading={deletingResume}
        tone="danger"
        title="Delete uploaded resume?"
        description="Your stored PDF/DOCX file will be permanently removed from your student profile."
        confirmLabel="Delete resume"
        cancelLabel="Cancel"
      />
    </div>
  );
}
