import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  SkeletonCard,
  StatusPill,
  Textarea,
  useToast,
} from "../../components/ui";
import apiClient, { extractApiError } from "../../lib/apiClient";
import { formatShortDate } from "./industryUtils";

function hydrateCompanyForm(profile) {
  return {
    companyName: profile?.companyName || "",
    industry: profile?.industry || "",
    location: profile?.location || "",
    website: profile?.website || "",
    bio: profile?.bio || "",
    contactName: profile?.contactName || "",
    contactEmail: profile?.contactEmail || "",
  };
}

export default function CompanyProfile() {
  const { addToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(() => hydrateCompanyForm(null));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await apiClient.get("/industry/profile");
      const fetched = data?.profile || data || null;
      setProfile(fetched);
      setForm(hydrateCompanyForm(fetched));
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setSaveError("");

    const payload = {
      companyName: form.companyName.trim(),
      industry: form.industry.trim(),
      location: form.location.trim(),
      website: form.website.trim(),
      bio: form.bio.trim(),
      contactName: form.contactName.trim(),
      contactEmail: form.contactEmail.trim(),
    };

    try {
      const { data } = await apiClient.put("/industry/profile", payload);
      const updated = data?.profile || data;
      setProfile(updated);
      setForm(hydrateCompanyForm(updated));
      addToast({
        title: "Company profile saved",
        description: "Your organization details have been updated.",
        tone: "success",
      });
    } catch (err) {
      const msg = extractApiError(err).message;
      setSaveError(msg);
      addToast({
        title: "Could not save company profile",
        description: msg,
        tone: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <SkeletonCard lines={6} />;
  }

  if (error) {
    return (
      <Card>
        <CardBody className="flex flex-col items-start gap-3">
          <h1 className="font-display text-xl font-bold text-[#182230]">
            Company Profile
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

  const verificationStatus = profile?.verificationStatus || "pending";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182230]">
              Company Profile
            </h1>
            <StatusPill status={verificationStatus} />
          </div>
          <p className="mt-1 text-sm text-[#475569]">
            Maintain accurate organization information for student candidates and
            platform verification.
          </p>
        </div>
        {profile?.verifiedAt ? (
          <p className="tabular-nums text-xs text-[#475569]">
            Verified on {formatShortDate(profile.verifiedAt)}
          </p>
        ) : null}
      </div>

      {profile?.verificationNotes ? (
        <Card>
          <CardBody>
            <h2 className="font-display text-sm font-semibold text-[#182230]">
              Verification Review Notes
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              {profile.verificationNotes}
            </p>
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <h2 className="font-display text-base font-semibold text-[#182230]">
            Organization Details
          </h2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSave} className="space-y-4">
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
                label="Company Name"
                required
                value={form.companyName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, companyName: e.target.value }))
                }
              />
              <Input
                label="Industry Sector"
                placeholder="e.g. Software Engineering, FinTech"
                value={form.industry}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, industry: e.target.value }))
                }
              />
              <Input
                label="Headquarters / Location"
                placeholder="e.g. Pune, Maharashtra"
                value={form.location}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, location: e.target.value }))
                }
              />
              <Input
                label="Company Website"
                type="url"
                placeholder="https://example.com"
                value={form.website}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, website: e.target.value }))
                }
              />
              <Input
                label="Primary Contact Name"
                value={form.contactName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, contactName: e.target.value }))
                }
              />
              <Input
                label="Primary Contact Email"
                type="email"
                value={form.contactEmail}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, contactEmail: e.target.value }))
                }
              />
            </div>

            <Textarea
              label="Company Bio"
              rows={4}
              placeholder="Describe your engineering team, products, and mentorship culture."
              value={form.bio}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, bio: e.target.value }))
              }
            />

            <div className="flex justify-end border-t border-[#E2E8F0] pt-4">
              <Button type="submit" loading={saving}>
                {saving ? "Saving..." : "Save Company Profile"}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
