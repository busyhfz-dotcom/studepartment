import type { getDb } from "../src/client";
import { cancerResearchCenters } from "./seed-data/cancer-research-centers";

type Db = ReturnType<typeof getDb>;

// Organizations that already exist under a fixed id elsewhere in the seed data
// (or from earlier seed runs) — reuse those ids so we upsert instead of duplicating.
const ORG_ID_OVERRIDES: Record<string, string> = {
  "University of Oxford": "org-oxford",
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function orgId(university: string) {
  return ORG_ID_OVERRIDES[university] ?? `org-${slugify(university)}`;
}

function labId(university: string, center: string) {
  return `lab-${slugify(`${university}-${center}`)}`.slice(0, 190);
}

export async function seedCancerResearchCenters(db: Db) {
  const organizations = new Map<string, { name: string; countryCode: string; website: string }>();
  for (const entry of cancerResearchCenters) {
    const id = orgId(entry.university);
    if (!organizations.has(id)) {
      organizations.set(id, {
        name: entry.university,
        countryCode: entry.countryCode,
        website: entry.universityWebsite,
      });
    }
  }

  const laboratories = cancerResearchCenters.map(entry => ({
    id: labId(entry.university, entry.center),
    organizationId: orgId(entry.university),
    name: entry.center,
    website: entry.centerWebsite,
    description: [
      entry.qsRank ? `QS World University Ranking: ${entry.qsRank}` : null,
      `Source list phase: ${entry.phase}`,
      entry.director ? `Leadership: ${entry.director}` : null,
    ].filter(Boolean).join(" · "),
  }));
  const [presentOrganizations, presentLabs] = await Promise.all([
    db.organization.findMany({
      where: { id: { in: [...organizations.keys()] } },
      select: { id: true, website: true, countryCode: true },
    }),
    db.laboratory.findMany({
      where: { id: { in: laboratories.map(lab => lab.id) } },
      select: { id: true, name: true, website: true, description: true },
    }),
  ]);
  const organizationById = new Map(presentOrganizations.map(org => [org.id, org]));
  const labById = new Map(presentLabs.map(lab => [lab.id, lab]));

  for (const [id, org] of organizations) {
    const present = organizationById.get(id);
    if (present?.website === org.website && present.countryCode === org.countryCode) continue;
    await db.organization.upsert({
      where: { id },
      update: {
        website: org.website,
        countryCode: org.countryCode,
      },
      create: {
        id,
        name: org.name,
        normalizedName: org.name.toLocaleLowerCase("en"),
        type: "UNIVERSITY",
        countryCode: org.countryCode,
        website: org.website,
        verified: true,
        description: "Cancer research center data sourced from QS World University Rankings 2026 cross-reference (Sep 2026).",
      },
    });
  }

  for (const { id, organizationId, ...fields } of laboratories) {
    const present = labById.get(id);
    if (present?.name === fields.name && present.website === fields.website && present.description === fields.description) continue;
    await db.laboratory.upsert({
      where: { id },
      update: fields,
      create: {
        id,
        organizationId,
        ...fields,
        verified: true,
      },
    });
  }

  return {
    organizations: organizations.size,
    laboratories: cancerResearchCenters.length,
  };
}
