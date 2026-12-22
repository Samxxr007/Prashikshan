import { useCallback, useEffect, useState } from "react";
import { ArrowDownTrayIcon, UsersIcon } from "@heroicons/react/24/outline";
import {
  Badge,
  Button,
  Card,
  CardBody,
  Dialog,
  EmptyState,
  Input,
  Pagination,
  SkeletonCard,
  StatusPill,
  useToast,
} from "../../components/ui";
import apiClient, { extractApiError } from "../../lib/apiClient";
import { downloadStudentResume, formatShortDate } from "./industryUtils";

export default function TalentDiscovery() {
  const { addToast } = useToast();
  const [query, setQuery] = useState("");
  const [skill, setSkill] = useState("");
  const [page, setPage] = useState(1);

  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [downloadingResume, setDownloadingResume] = useState(false);

  const loadTalent = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 12 };
      if (query.trim()) params.q = query.trim();
      if (skill.trim()) params.skill = skill.trim();

      const { data } = await apiClient.get("/industry/talent", { params });
      const list = Array.isArray(data?.items) ? data.items : [];
      setStudents(list);
      setPagination(
        data?.pagination || {
          page,
          limit: 12,
          total: list.length,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [page, query, skill]);

  useEffect(() => {
    loadTalent();
  }, [loadTalent]);

  async function handleInspect(studentId) {
    setDetailOpen(true);
    setDetailLoading(true);
    setSelectedStudent(null);
    try {
      const { data } = await apiClient.get(`/industry/talent/${studentId}`);
      setSelectedStudent(data?.student || data || null);
    } catch (err) {
      addToast({
        title: "Could not load candidate profile",
        description: extractApiError(err).message,
        tone: "error",
      });
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleDownloadResume(student) {
    const id = student?.userId || student?.id;
    if (!id) return;
    setDownloadingResume(true);
    try {
      await downloadStudentResume(
        id,
        student?.resume?.fileName || `${student?.name || "candidate"}-resume.pdf`
      );
    } catch (err) {
      addToast({
        title: "Resume download failed",
        description: extractApiError(err).message,
        tone: "error",
      });
    } finally {
      setDownloadingResume(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
          Talent Discovery
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Browse opt-in student profiles ranked by platform-assessed and
          self-reported technical skills.
        </p>
      </div>

      <Card>
        <CardBody>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input
              label="Search students"
              type="search"
              placeholder="Name, college, or course"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
            <Input
              label="Filter by skill"
              type="text"
              placeholder="e.g. React, Python"
              value={skill}
              onChange={(e) => {
                setSkill(e.target.value);
                setPage(1);
              }}
            />
            <div className="flex items-end">
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setSkill("");
                  setPage(1);
                }}
              >
                Reset filters
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
        </div>
      ) : error ? (
        <Card>
          <CardBody className="flex flex-col items-start gap-3">
            <p role="alert" className="text-sm text-[#B91C1C]">
              {error}
            </p>
            <Button variant="secondary" onClick={loadTalent}>
              Retry
            </Button>
          </CardBody>
        </Card>
      ) : students.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title="No opt-in student profiles found"
          description="Only students who set profile visibility to verified employers appear in Talent Discovery."
          action={
            query || skill ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setSkill("");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {students.map((student) => {
              const id = student.userId || student.id;
              const verified = Array.isArray(student.verifiedSkills)
                ? student.verifiedSkills
                : [];
              const selfSkills = Array.isArray(student.skills)
                ? student.skills
                : [];
              return (
                <Card key={id} className="flex flex-col">
                  <CardBody className="flex flex-1 flex-col justify-between gap-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#182230]">
                        {student.name || "Student Candidate"}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#475569]">
                        {student.college || "College unlisted"}
                        {student.course ? ` · ${student.course}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {student.emailHidden || !student.email
                          ? "Hidden by student privacy"
                          : student.email}
                      </p>

                      {verified.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {verified.slice(0, 3).map((v) => (
                            <Badge key={v.skill} tone="success">
                              {v.skill} ({v.percentage ?? v.score}%)
                            </Badge>
                          ))}
                        </div>
                      ) : null}

                      {selfSkills.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {selfSkills.slice(0, 4).map((s) => (
                            <Badge key={s} tone="neutral">
                              {s}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="border-t border-[#E2E8F0] pt-3">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={() => handleInspect(id)}
                      >
                        Inspect profile
                      </Button>
                    </div>
                  </CardBody>
                </Card>
              );
            })}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            onPageChange={setPage}
          />
        </div>
      )}

      <Dialog
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={selectedStudent?.name || "Candidate Profile"}
        description={
          selectedStudent
            ? `${selectedStudent.college || "Institution unlisted"}${
                selectedStudent.course ? ` · ${selectedStudent.course}` : ""
              }`
            : undefined
        }
        size="lg"
      >
        {detailLoading ? (
          <SkeletonCard lines={4} />
        ) : selectedStudent ? (
          <div className="space-y-4 text-sm">
            <div className="rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-[#475569]">Contact Email</span>
                <span className="font-semibold text-[#182230]">
                  {selectedStudent.emailHidden || !selectedStudent.email
                    ? "Hidden by student privacy"
                    : selectedStudent.email}
                </span>
              </div>
              {selectedStudent.graduationYear ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-[#475569]">
                    Graduation Year
                  </span>
                  <span className="tabular-nums font-semibold text-[#182230]">
                    {selectedStudent.graduationYear}
                  </span>
                </div>
              ) : null}
            </div>

            {selectedStudent.bio ? (
              <div>
                <h3 className="font-display text-xs font-semibold text-[#475569]">
                  Bio
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#182230]">
                  {selectedStudent.bio}
                </p>
              </div>
            ) : null}

            <div>
              <h3 className="font-display text-xs font-semibold text-[#475569]">
                Platform-Assessed Skills
              </h3>
              {Array.isArray(selectedStudent.verifiedSkills) &&
              selectedStudent.verifiedSkills.length > 0 ? (
                <ul className="mt-2 divide-y divide-[#E2E8F0] rounded-[6px] border border-[#E2E8F0] px-3">
                  {selectedStudent.verifiedSkills.map((v, idx) => (
                    <li
                      key={`${v.skill}-${idx}`}
                      className="flex items-center justify-between gap-2 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#182230]">
                          {v.skill}
                        </span>
                        <span className="ml-2 tabular-nums text-[#475569]">
                          {v.percentage ?? v.score}%
                          {v.verifiedAt
                            ? ` · ${formatShortDate(v.verifiedAt)}`
                            : ""}
                        </span>
                      </div>
                      <StatusPill
                        status={v.verificationStatus || "platform_assessed"}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-[#64748B]">
                  No platform-assessed credentials yet.
                </p>
              )}
            </div>

            <div>
              <h3 className="font-display text-xs font-semibold text-[#475569]">
                Self-Reported Skills
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Array.isArray(selectedStudent.skills) &&
                selectedStudent.skills.length > 0 ? (
                  selectedStudent.skills.map((s) => (
                    <Badge key={s} tone="neutral">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-[#64748B]">None listed</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
              {selectedStudent.resumeAccessible && selectedStudent.resume ? (
                <Button
                  variant="primary"
                  size="sm"
                  loading={downloadingResume}
                  onClick={() => handleDownloadResume(selectedStudent)}
                >
                  <ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Download Resume ({selectedStudent.resume.fileName || "PDF"})
                  </span>
                </Button>
              ) : (
                <span className="text-xs text-[#64748B]">
                  Resume restricted to applied opportunities or not uploaded.
                </span>
              )}
              <Button variant="secondary" size="sm" onClick={() => setDetailOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
