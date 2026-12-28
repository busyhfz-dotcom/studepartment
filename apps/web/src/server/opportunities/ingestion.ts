import { topicSlugsFor } from "./sources/classify";
import { createHash } from "node:crypto";
import { getDb, type Prisma } from "@studepartment/db";
import { findInstitutionMark, normalizeInstitutionName, publicInstitutionLogo } from "@/lib/institution-mark";
import { activeOpportunityWhere, OPPORTUNITY_REMOVAL_GRACE_MS } from "./countries";

export type OpportunityIngestionSource = {
  type: "INSTITUTIONAL_CAREERS" | "FUNDER" | "LAB_WEBSITE" | "RESEARCH_NETWORK" | "MANUAL" | "IMPORT";
  name: string;
  verified: boolean;
};

export type OpportunityIngestionRecord = {
  /** A search hit whose details could not be refreshed must not replace a full listing. */
  summaryOnly?: boolean;
  preserveDescription?: boolean;
  sourceRecordId: string;
  sourceUrl: string;
  applicationUrl?: string | null;
  type: "MASTERS_SCHOLARSHIP" | "PHD_SCHOLARSHIP" | "MD_SCHOLARSHIP" | "PHD" | "POSTDOC" | "FELLOWSHIP" | "GRANT" | "COLLABORATION" | "RESEARCH_ASSISTANTSHIP";
  title: string;
  description?: string | null;
  organization: {
    name: string;
    type: "UNIVERSITY" | "HOSPITAL" | "LABORATORY" | "RESEARCH_INSTITUTE" | "COMPANY" | "FOUNDATION";
    countryCode?: string | null;
    website?: string | null;
  };
  city?: string | null;
  countryCode?: string | null;
  deadline?: string | null;
  deadlineTimezone?: string | null;
  publishedAt?: string | null;
  topicSlugs?: string[];
  methodSlugs?: string[];
  eligibleCareerStages?: string[];
  eligibleCountryCodes?: string[];
  status?: "ACTIVE" | "CLOSED";
  metadata?: Record<string, unknown>;
};

export type OpportunityIngestionBatch = {
  source: OpportunityIngestionSource;
  completeSnapshot?: boolean;
  /**
   * With a complete snapshot, only listings last seen before this time are
   * marked stale, so a source that briefly omits a listing does not hide it.
   */
  staleBefore?: Date;
  records: OpportunityIngestionRecord[];
};

function normalizeText(value: string) {
  return value.trim().toLocaleLowerCase("en").normalize("NFKC").replace(/\s+/g, " ");
}

function normalizeSlug(value: string) {
  return normalizeText(value).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
}

function sourceKey(source: OpportunityIngestionSource, recordId: string) {
  return [source.type, normalizeSlug(source.name), recordId.trim()].join(":");
}

function parseDate(value?: string | null) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function normalizeDeadline(raw?: string | null) {
  const value = raw?.trim() ?? "";
  const lower = value.toLocaleLowerCase("en");

  if (!value) return { deadline: null as Date | null, raw: null as string | null, precision: "UNKNOWN" as const };
  if (/rolling|ongoing|open until filled|until filled/.test(lower)) {
    return { deadline: null, raw: value, precision: "ROLLING" as const };
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { deadline: new Date(`${value}T23:59:59.999Z`), raw: value, precision: "DATE_ONLY" as const };
  }
  if (/^\d{4}-\d{2}$/.test(value)) {
    const [year, month] = value.split("-").map(Number);
    return {
      deadline: new Date(Date.UTC(year, month, 0, 23, 59, 59, 999)),
      raw: value,
      precision: "MONTH_ONLY" as const,
    };
  }

  const parsed = parseDate(value);
  return parsed
    ? { deadline: parsed, raw: value, precision: "EXACT" as const }
    : { deadline: null, raw: value, precision: "UNKNOWN" as const };
}

function fingerprint(record: OpportunityIngestionRecord) {
  return createHash("sha256").update(JSON.stringify({
    sourceRecordId: record.sourceRecordId,
    sourceUrl: record.sourceUrl,
    applicationUrl: record.applicationUrl ?? null,
    type: record.type,
    title: record.title,
    description: record.description ?? null,
    organization: record.organization,
    city: record.city ?? null,
    countryCode: record.countryCode ?? null,
    deadline: record.deadline ?? null,
    deadlineTimezone: record.deadlineTimezone ?? null,
    publishedAt: record.publishedAt ?? null,
    topicSlugs: [...(record.topicSlugs ?? [])].sort(),
    methodSlugs: [...(record.methodSlugs ?? [])].sort(),
    eligibleCareerStages: [...(record.eligibleCareerStages ?? [])].sort(),
    eligibleCountryCodes: [...(record.eligibleCountryCodes ?? [])].sort(),
    status: record.status ?? "ACTIVE",
  })).digest("hex");
}

/** Listing links are rendered as anchors, so only plain web addresses are stored. */
function webUrl(value: string | null | undefined, removeTracking = true) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    if (url.username || url.password || (url.protocol !== "https:" && url.protocol !== "http:")) return null;
    if (removeTracking) {
      for (const name of [...url.searchParams.keys()]) {
        if (/^(?:utm_.*|gclid|gbraid|wbraid|fbclid|msclkid)$/i.test(name)) url.searchParams.delete(name);
      }
    }
    // Keep meaningful query strings and fragments, including EU Funding & Tenders topic routes.
    return url.toString();
  } catch {
    return null;
  }
}

export async function ingestOpportunityBatch(batch: OpportunityIngestionBatch) {
  const db = getDb();
  const observedAt = new Date();
  const seenRecordIds = new Set<string>();
  const missingInstitutionMarks = new Map<string, { name: string; website: string | null }>();
  let created = 0;
  let updated = 0;
  let unchanged = 0;
  let duplicatesSkipped = 0;

  for (const received of batch.records) {
    // A feed is outside our control: drop a record whose source link is not a web address
    // (for example javascript: or data:) rather than publishing it as a clickable link.
    const sourceUrl = webUrl(received.sourceUrl);
    if (!sourceUrl) continue;
    const record = { ...received, sourceUrl, applicationUrl: webUrl(received.applicationUrl, false),
      topicSlugs: Array.from(new Set([...(received.topicSlugs ?? []), ...topicSlugsFor(received.title)])),
    };
    const recordId = record.sourceRecordId.trim();
    seenRecordIds.add(recordId);
    const key = sourceKey(batch.source, recordId);
    const reportedDeadline = normalizeDeadline(record.deadline);
    const publishedAt = parseDate(record.publishedAt);
    const normalizedOrganizationName = normalizeText(record.organization.name);
    const countryCode = (record.countryCode ?? record.organization.countryCode ?? "").toUpperCase().slice(0, 2) || null;
    const eligibleCareerStages = Array.from(new Set((record.eligibleCareerStages ?? []).map(normalizeSlug).filter(Boolean))).slice(0, 16);
    const eligibleCountryCodes = Array.from(new Set((record.eligibleCountryCodes ?? []).map((value) => value.toUpperCase().slice(0, 2)).filter(Boolean))).slice(0, 32);
    const newOrganization = await db.$transaction(async (tx) => {
      const existing = await tx.opportunity.findUnique({
        where: { sourceKey: key },
        select: {
          id: true,
          status: true,
          deadline: true,
          description: Boolean(record.preserveDescription),
          deadlineRaw: true,
          deadlinePrecision: true,
          deadlineTimezone: true,
          provenance: {
            orderBy: [{ observedAt: "desc" }, { id: "desc" }],
            take: 1,
            select: { id: true, contentFingerprint: true },
          },
        },
      });
      if (record.preserveDescription && existing?.description) {
        record.description = existing.description;
        record.topicSlugs = Array.from(new Set([...record.topicSlugs, ...topicSlugsFor(existing.description)]));
      }
      // A partial feed response can omit the deadline while still listing the
      // opportunity. Keep the previous date until the source replaces it.
      const preserveDeadline = reportedDeadline.precision === "UNKNOWN" && existing?.deadline;
      const deadline = preserveDeadline ? {
        deadline: existing.deadline,
        raw: existing.deadlineRaw,
        precision: existing.deadlinePrecision,
        timezone: existing.deadlineTimezone,
      } : { ...reportedDeadline, timezone: record.deadlineTimezone?.trim() || null };
      const derivedStatus = record.status === "CLOSED"
        ? "CLOSED"
        : deadline.deadline && deadline.deadline.getTime() < observedAt.getTime()
          ? "EXPIRED"
          : "ACTIVE";
      if (existing && record.summaryOnly) {
        await tx.opportunity.update({
          where: { id: existing.id },
          data: { lastSeenAt: observedAt, status: derivedStatus,
            ...(preserveDeadline ? {} : { deadline: deadline.deadline, deadlineRaw: deadline.raw,
              deadlinePrecision: deadline.precision, deadlineTimezone: deadline.timezone }) },
        });
        unchanged += 1;
        return;
      }
      const contentFingerprint = fingerprint(record);
      const latest = existing?.provenance[0];
      if (existing && existing.status === derivedStatus && latest?.contentFingerprint === contentFingerprint) {
        // Keep observations and funding status fresh without rebuilding identical topics,
        // methods, organisation associations or the listing itself on every poll.
        await tx.opportunity.update({
          where: { id: existing.id },
          data: { lastSeenAt: observedAt, lastVerifiedAt: batch.source.verified ? observedAt : undefined },
        });
        await tx.opportunityProvenance.update({
          where: { id: latest.id },
          data: {
            observedAt,
            status: batch.source.verified ? "VERIFIED" : "ASSERTED",
            metadata: record.metadata ? record.metadata as Prisma.InputJsonValue : undefined,
          },
        });
        unchanged += 1;
        return;
      }
      if (!existing) {
        // Serialize first inserts with the same canonical link and category across source leases.
        const identity = [record.type, sourceUrl].join(":");
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${identity}, 0))::text AS locked`;
        const url = new URL(sourceUrl);
        const alternatives = !url.search && !url.hash
          ? [{ sourceUrl }, { sourceUrl: { startsWith: sourceUrl + "?" } }]
          : [{ sourceUrl }];
        const candidates = await tx.opportunity.findMany({
          where: { ...activeOpportunityWhere(observedAt), type: record.type, sourceKey: { not: key }, AND: [{ OR: alternatives }] },
          select: { sourceUrl: true, title: true },
        });
        if (candidates.some((item) => webUrl(item.sourceUrl) === sourceUrl
          && normalizeText(item.title) === normalizeText(record.title))) {
          duplicatesSkipped += 1;
          return;
        }
      }

      const organizationCountry = record.organization.countryCode?.toUpperCase().slice(0, 2) || null;
      let organization = await tx.organization.findFirst({
        where: {
          normalizedName: normalizedOrganizationName,
          ...(organizationCountry
            ? { OR: [{ countryCode: organizationCountry }, { countryCode: null }] }
            : {}),
        },
        orderBy: { verified: "desc" },
      });

      if (!organization) {
        organization = await tx.organization.create({
          data: {
            name: record.organization.name.trim(),
            normalizedName: normalizedOrganizationName,
            type: record.organization.type,
            countryCode: organizationCountry,
            website: record.organization.website ?? null,
          },
        });
      }

      const opportunity = await tx.opportunity.upsert({
        where: { sourceKey: key },
        create: {
          organizationId: organization.id,
          type: record.type,
          status: derivedStatus,
          title: record.title.trim(),
          description: record.description?.trim() || null,
          city: record.city?.trim() || null,
          countryCode,
          applicationUrl: record.applicationUrl ?? null,
          deadline: deadline.deadline,
          deadlineRaw: deadline.raw,
          deadlinePrecision: deadline.precision,
          deadlineTimezone: deadline.timezone,
          sourceType: batch.source.type,
          sourceName: batch.source.name.trim(),
          sourceRecordId: recordId,
          sourceKey: key,
          sourceUrl: record.sourceUrl,
          publishedAt,
          lastVerifiedAt: batch.source.verified ? observedAt : null,
          eligibleCareerStages,
          eligibleCountryCodes,
        },
        update: {
          organizationId: organization.id,
          type: record.type,
          status: derivedStatus,
          title: record.title.trim(),
          description: record.description?.trim() || null,
          city: record.city?.trim() || null,
          countryCode,
          applicationUrl: record.applicationUrl ?? null,
          deadline: deadline.deadline,
          deadlineRaw: deadline.raw,
          deadlinePrecision: deadline.precision,
          deadlineTimezone: deadline.timezone,
          sourceUrl: record.sourceUrl,
          publishedAt: publishedAt ?? undefined,
          lastSeenAt: observedAt,
          lastVerifiedAt: batch.source.verified ? observedAt : undefined,
          eligibleCareerStages,
          eligibleCountryCodes,
        },
      });

      const topicSlugs = Array.from(new Set((record.topicSlugs ?? []).map(normalizeSlug).filter(Boolean)));
      const methodSlugs = Array.from(new Set((record.methodSlugs ?? []).map(normalizeSlug).filter(Boolean)));

      const [topics, methods] = await Promise.all([
        topicSlugs.length ? tx.researchTopic.findMany({ where: { slug: { in: topicSlugs } }, select: { id: true } }) : [],
        methodSlugs.length ? tx.researchMethod.findMany({ where: { slug: { in: methodSlugs } }, select: { id: true } }) : [],
      ]);

      await Promise.all([
        tx.opportunityTopic.deleteMany({ where: { opportunityId: opportunity.id } }),
        tx.opportunityMethod.deleteMany({ where: { opportunityId: opportunity.id } }),
      ]);
      if (topics.length) {
        await tx.opportunityTopic.createMany({
          data: topics.map((topic) => ({ opportunityId: opportunity.id, topicId: topic.id })),
          skipDuplicates: true,
        });
      }
      if (methods.length) {
        await tx.opportunityMethod.createMany({
          data: methods.map((method) => ({ opportunityId: opportunity.id, methodId: method.id })),
          skipDuplicates: true,
        });
      }

      await tx.opportunityProvenance.upsert({
        where: {
          opportunityId_contentFingerprint: {
            opportunityId: opportunity.id,
            contentFingerprint,
          },
        },
        create: {
          opportunityId: opportunity.id,
          sourceType: batch.source.type,
          sourceName: batch.source.name.trim(),
          sourceRecordId: recordId,
          sourceUrl: record.sourceUrl,
          contentFingerprint,
          status: batch.source.verified ? "VERIFIED" : "ASSERTED",
          observedAt,
          publishedAt,
          metadata: record.metadata ? record.metadata as Prisma.InputJsonValue : undefined,
        },
        update: {
          observedAt,
          sourceUrl: record.sourceUrl,
          status: batch.source.verified ? "VERIFIED" : "ASSERTED",
          metadata: record.metadata ? record.metadata as Prisma.InputJsonValue : undefined,
        },
      });

      if (existing) {
        updated += 1;
        return;
      }
      created += 1;
      return organization;
    });
    if (newOrganization && !findInstitutionMark(newOrganization.name, newOrganization.website, publicInstitutionLogo(newOrganization))) {
      const { name, website } = newOrganization;
      missingInstitutionMarks.set(normalizeInstitutionName(name), { name, website: webUrl(website) });
    }
  }

  let markedStale = 0;
  if (batch.completeSnapshot) {
    const staleBefore = new Date(Math.min(
      observedAt.getTime() - OPPORTUNITY_REMOVAL_GRACE_MS,
      batch.staleBefore?.getTime() ?? Infinity,
    ));
    const result = await db.opportunity.updateMany({
      where: {
        sourceType: batch.source.type,
        sourceName: batch.source.name.trim(),
        sourceRecordId: { notIn: Array.from(seenRecordIds) },
        status: "ACTIVE",
        OR: [{ deadline: null }, { deadline: { lt: observedAt } }],
        lastSeenAt: { lt: staleBefore },
      },
      data: { status: "STALE" },
    });
    markedStale = result.count;
  }

  return {
    observedAt: observedAt.toISOString(),
    received: batch.records.length,
    created,
    updated,
    unchanged,
    duplicatesSkipped,
    markedStale,
    missingInstitutionMarks: [...missingInstitutionMarks.values()],
  };
}
