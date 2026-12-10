"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { IdentityAvatar } from "@/components/identity/identity-avatar";
import { ProfileImageUpload } from "@/components/identity/profile-image-upload";
import type { InstitutionalOrganizationType, OrganizationProfileDetails, OrganizationProfileResponse, OrganizationUpdateInput } from "@/lib/api-contracts";
import styles from "./organization-profile.module.css";

const organizationTypes: Array<[InstitutionalOrganizationType, string]> = [
  ["university", "University"],
  ["hospital", "Hospital"],
  ["laboratory", "Laboratory"],
  ["research-institute", "Research institute"],
  ["company", "Company"],
  ["foundation", "Foundation"],
];

const typeFields: Record<InstitutionalOrganizationType, Array<[keyof OrganizationProfileDetails, string, string]>> = {
  hospital: [["services", "Clinical services", "Oncology, pathology, imaging…"], ["accreditations", "Accreditations", "Clinical and research accreditations"], ["capacity", "Clinical / research capacity", "Beds, trials, research units…"]],
  laboratory: [["primaryFocus", "Research focus", "Core scientific focus"], ["facilities", "Facilities and instruments", "Sequencing, microscopy, biobank…"], ["services", "Research services", "Assays, analysis, sample processing…"]],
  university: [["primaryFocus", "Academic focus", "Primary disciplines and research areas"], ["facilities", "Research infrastructure", "Core facilities and platforms"]],
  "research-institute": [["primaryFocus", "Research programs", "Flagship programs and scientific focus"], ["facilities", "Research infrastructure", "Platforms, cohorts, core facilities…"]],
  company: [["primaryFocus", "Scientific focus", "Therapeutic area, technology, product…"], ["services", "Capabilities", "Research and development capabilities"]],
  foundation: [["fundingAreas", "Funding areas", "Diseases, methods, regions…"], ["services", "Programs", "Grants, fellowships, partnerships…"]],
};

const commonProfileFields: Array<[keyof OrganizationProfileDetails, string, string]> = [
  ["departments", "Departments and teams", "One department or team per line"],
  ["researchPrograms", "Research programs", "Flagship programs, cohorts and initiatives"],
  ["notableProjects", "Notable projects and outputs", "Key projects, trials, datasets and publications"],
  ["partnerships", "Partners and networks", "Consortia, universities, hospitals and industry partners"],
  ["careers", "Careers and training", "Graduate programs, fellowships, placements and open roles"],
  ["researcherServices", "Researcher support", "Grant office, mobility, visa, ethics and training support"],
  ["dataResources", "Data and shared resources", "Repositories, cohorts, biobanks and open infrastructure"],
  ["ethicsGovernance", "Ethics and governance", "Review boards, consent, data access and governance"],
];

export function OrganizationProfileEditor({ organization }: { organization: OrganizationProfileResponse }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [draft, setDraft] = useState<OrganizationUpdateInput>({
    name: organization.name,
    type: organization.type,
    logoUrl: organization.logoUrl ?? null,
    countryCode: organization.countryCode ?? null,
    website: organization.website ?? null,
    description: organization.description ?? null,
    contactEmail: organization.contactEmail ?? null,
    sizeLabel: organization.sizeLabel ?? null,
    profileDetails: organization.profileDetails ?? {},
  });

  function updateDetail(key: keyof OrganizationProfileDetails, value: string) {
    setDraft((current) => ({ ...current, profileDetails: { ...current.profileDetails, [key]: value || null } }));
  }

  async function save() {
    if (uploading || saving) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/v1/organization", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(draft),
      });
      const result = (await response.json()) as { success: boolean; error?: { message?: string } };
      if (!response.ok || !result.success) throw new Error(result.error?.message || "Could not save institutional profile.");
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save institutional profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={styles.editor}>
      <h2>Institutional details</h2>
      <p className={styles.editorLede}>
        These fields are entered by your organization&apos;s administrator and marked as self-reported until
        confirmed (for example by a verified domain email, a ROR/GRID match or manual review).
      </p>

      <div className={styles.logoEditor} id="organization-logo">
        <IdentityAvatar name={draft.name || organization.name} src={draft.logoUrl} website={organization.website} verified={organization.verified} kind="organization" size="large" />
        <ProfileImageUpload kind="organization" value={draft.logoUrl} onChange={(url) => setDraft((current) => ({ ...current, logoUrl: url }))} onBusyChange={setUploading} disabled={saving} />
      </div>

      <div className={styles.grid}>
        <label>
          <span>Organization name</span>
          <input value={draft.name ?? ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </label>
        <label>
          <span>Organization type</span>
          <select value={draft.type ?? organization.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as InstitutionalOrganizationType })}>
            {organizationTypes.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Country code</span>
          <input maxLength={2} value={draft.countryCode ?? ""} onChange={(e) => setDraft({ ...draft, countryCode: e.target.value.toUpperCase() || null })} />
        </label>
        <label>
          <span>Website</span>
          <input value={draft.website ?? ""} onChange={(e) => setDraft({ ...draft, website: e.target.value || null })} />
        </label>
        <label>
          <span>Contact email</span>
          <input type="email" value={draft.contactEmail ?? ""} onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value || null })} />
        </label>
        <label>
          <span>Organization size</span>
          <input value={draft.sizeLabel ?? ""} onChange={(e) => setDraft({ ...draft, sizeLabel: e.target.value || null })} placeholder="e.g. 251–1,000" />
        </label>
      </div>

      <div className={styles.specialized}>
        <h3>{organizationTypes.find(([value]) => value === (draft.type ?? organization.type))?.[1]} profile details</h3>
        <div className={styles.grid}>
          {typeFields[draft.type ?? organization.type].map(([key, label, placeholder]) => (
            <label key={key}><span>{label}</span><input value={draft.profileDetails?.[key] ?? ""} onChange={(event) => updateDetail(key, event.target.value)} placeholder={placeholder} /></label>
          ))}
        </div>
      </div>

      <div className={styles.specialized}>
        <h3>Complete institutional profile · free</h3>
        <p className={styles.editorLede}>The organization directory, programs, projects, partnerships, careers and researcher services are included for every institutional account.</p>
        <div className={styles.grid}>
          {commonProfileFields.map(([key, label, placeholder]) => (
            <label key={key}><span>{label}</span><textarea rows={3} maxLength={500} value={draft.profileDetails?.[key] ?? ""} onChange={(event) => updateDetail(key, event.target.value)} placeholder={placeholder} /></label>
          ))}
        </div>
      </div>

      <label className={styles.fullField}>
        <span>Description</span>
        <textarea
          rows={4}
          value={draft.description ?? ""}
          onChange={(e) => setDraft({ ...draft, description: e.target.value || null })}
        />
      </label>

      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      {saved && !error ? <p className={styles.success} role="status">Institutional profile saved.</p> : null}

      <footer className={styles.actions}>
        <button type="button" className="primaryButton" disabled={saving || uploading} onClick={save}>
          {saving ? "Saving…" : "Save institutional profile"}
        </button>
      </footer>
    </section>
  );
}
