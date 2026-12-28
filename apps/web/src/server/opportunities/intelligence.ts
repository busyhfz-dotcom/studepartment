import { buildKeywordIndex, type KeywordIndex } from "@/lib/title-keywords";
import { opportunityRegions, positionRoles } from "@/lib/opportunity-filters";
import { publicInstitutionLogo } from "@/lib/institution-mark";
import { publishedFacts } from "./published-facts";
import { visibleOpportunityWhere } from "./countries";
import { getDb, type Prisma } from "@studepartment/db";
import type {
  OpportunityFreshness,
  OpportunityIntelligenceResponse,
  OpportunityQuery,
  OpportunityResult,
  OpportunityTypeValue,
} from "@/lib/api-contracts";
import { getCurrentUser, type CurrentUser } from "@/server/auth/current-user";
import { createPublicOpportunityCache } from "./public-cache";
import { suppressedFeedbackIds } from "@/server/feedback/private-feedback";
import { opportunityPagination } from "@/lib/opportunity-pagination";
import { searchTerms } from "./search-terms";
import { careerStageFilterSlugs } from "./career-stage";
import { mdPhdAudienceWhere } from './audience';
import { grantDetails } from './grant-details';
import { getTopInterestTopicSlugs, recordSearchAndUpdateInterest } from "@/server/personalization/interest-signals";

const typeToDb = {
  "masters-scholarship": "MASTERS_SCHOLARSHIP",
  "phd-scholarship": "PHD_SCHOLARSHIP",
  "md-scholarship": "MD_SCHOLARSHIP",
  phd: "PHD",
  postdoc: "POSTDOC",
  fellowship: "FELLOWSHIP",
  grant: "GRANT",
  collaboration: "COLLABORATION",
  "research-assistantship": "RESEARCH_ASSISTANTSHIP",
} as const;

const typeFromDb = {
  MASTERS_SCHOLARSHIP: "masters-scholarship",
  PHD_SCHOLARSHIP: "phd-scholarship",
  MD_SCHOLARSHIP: "md-scholarship",
  PHD: "phd",
  POSTDOC: "postdoc",
  FELLOWSHIP: "fellowship",
  GRANT: "grant",
  COLLABORATION: "collaboration",
  RESEARCH_ASSISTANTSHIP: "research-assistantship",
} as const satisfies Record<string, OpportunityTypeValue>;

const sourceTypeFromDb = {
  INSTITUTIONAL_CAREERS: "institutional-careers",
  FUNDER: "funder",
  LAB_WEBSITE: "lab-website",
  RESEARCH_NETWORK: "research-network",
  MANUAL: "manual",
  IMPORT: "import",
} as const;

const deadlinePrecisionFromDb = {
  EXACT: "exact",
  DATE_ONLY: "date-only",
  MONTH_ONLY: "month-only",
  ROLLING: "rolling",
  UNKNOWN: "unknown",
} as const;

type ProfileContext = {
  careerStage?: string;
  countryCode?: string;
  topicSlugs: string[];
  methodSlugs: string[];
};

function normalize(value: string) {
  return value.toLocaleLowerCase("en").normalize("NFKC");
}

function slugify(value: string) {
  return normalize(value).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
}

function tokenize(value: string) {
  return Array.from(new Set(
    normalize(value).split(/[^\p{L}\p{N}]+/u).map((token) => token.trim()).filter((token) => token.length >= 2),
  )).slice(0, 20);
}

function overlap(requested: string[], available: string[]) {
  if (!requested.length) return 0.5;
  const set = new Set(available.map(normalize));
  return requested.filter((item) => set.has(normalize(item))).length / requested.length;
}

function round(value: number) {
  return Math.round(Math.max(0, Math.min(1, value)) * 1000) / 1000;
}

function freshness(lastVerifiedAt: Date | null, lastSeenAt: Date): OpportunityFreshness {
  const reference = lastVerifiedAt ?? lastSeenAt;
  const days = Math.max(0, (Date.now() - reference.getTime()) / 86_400_000);
  if (days <= 7) return "fresh";
  if (days <= 30) return "aging";
  return "stale";
}

function careerAliases(value: string) {
  const slug = slugify(value);
  const aliases = new Set([slug]);
  if (slug.includes("professor") || slug.includes("faculty")) {
    aliases.add("faculty");
    aliases.add("professor");
  }
  if (slug.includes("postdoc")) aliases.add("postdoc");
  if (slug.includes("phd") || slug.includes("doctoral")) {
    aliases.add("phd");
    aliases.add("phd-student");
    aliases.add("doctoral-researcher");
  }
  if (slug.includes("early-career")) aliases.add("early-career-researcher");
  if (slug.includes("student")) aliases.add("student");
  return aliases;
}

function evaluateEligibility(
  eligibleCareerStages: string[],
  eligibleCountryCodes: string[],
  profile: ProfileContext | null,
) {
  const reasons: string[] = [];
  const gaps: string[] = [];
  let explicitRules = 0;
  let failed = false;
  let unresolved = false;

  if (eligibleCareerStages.length) {
    explicitRules += 1;
    if (!profile?.careerStage) {
      unresolved = true;
      gaps.push("Career-stage eligibility is published, but your scientific identity does not include a career stage.");
    } else {
      const aliases = careerAliases(profile.careerStage);
      const pass = eligibleCareerStages.some((stage) => aliases.has(slugify(stage)));
      if (pass) reasons.push("Career stage matches the published eligibility criteria.");
      else {
        failed = true;
        reasons.push("Career stage does not match the published eligibility criteria.");
      }
    }
  }

  if (eligibleCountryCodes.length) {
    explicitRules += 1;
    if (!profile?.countryCode) {
      unresolved = true;
      gaps.push("Geographic eligibility is published, but your scientific identity does not include a country.");
    } else {
      const pass = eligibleCountryCodes.includes(profile.countryCode.toUpperCase());
      if (pass) reasons.push("Country matches the published eligibility criteria.");
      else {
        failed = true;
        reasons.push("Country does not match the published eligibility criteria.");
      }
    }
  }

  if (!explicitRules) {
    return {
      status: "review" as const,
      reasons: ["The source does not publish enough structured eligibility criteria for an automatic determination."],
      gaps: ["Review the official eligibility requirements before investing application time."],
    };
  }
  if (failed) return { status: "unlikely" as const, reasons, gaps };
  if (unresolved) return { status: "review" as const, reasons, gaps };
  return { status: "likely" as const, reasons, gaps };
}

async function currentProfileContext(userId: string): Promise<ProfileContext | null> {
  const profile = await getDb().researcherProfile.findUnique({
    where: { userId },
    select: {
      careerStage: true,
      countryCode: true,
      topics: { select: { topic: { select: { slug: true } } } },
      methods: { select: { method: { select: { slug: true } } } },
    },
  });

  if (!profile) return null;
  return {
    careerStage: profile.careerStage ?? undefined,
    countryCode: profile.countryCode ?? undefined,
    topicSlugs: profile.topics.map(({ topic }) => topic.slug),
    methodSlugs: profile.methods.map(({ method }) => method.slug),
  };
}

function fixtureResponse(query: OpportunityQuery): OpportunityIntelligenceResponse {
  const now = new Date();
  const deadline = new Date(now.getTime() + 45 * 86_400_000);
  return {
    query,
    totalConsidered: 1,
    totalMatching: 1,
    cappedAt: query.limit,
    ...(query.page !== undefined ? { pagination: opportunityPagination(1, query.page, query.limit) } : {}),
    personalized: false,
    profileContext: null,
    results: [{
      id: "demo-opportunity",
      type: "postdoc",
      title: "Demo Postdoctoral Researcher · Translational Oncology",
      description: "Demonstration record used only when DATABASE_URL is not configured.",
      organization: "Provenant Demo Research Institute",
      location: "DE",
      countryCode: "DE",
      deadline: deadline.toISOString(),
      deadlinePrecision: "date-only",
      sourceUrl: "https://example.org/demo-opportunity",
      source: { type: "manual", name: "Provenant demo", recordId: "demo-opportunity" },
      lastVerifiedAt: now.toISOString(),
      freshness: "fresh",
      relevance: "exploratory",
      relevanceScore: 0.5,
      eligibility: "review",
      reasons: ["Demo scientific opportunity record."],
      eligibilityReasons: ["Eligibility is intentionally not inferred from demo data."],
      gaps: ["Connect a database and ingest canonical opportunity sources."],
      researchInterests: ["Oncology"],
      methods: ["Translational research"],
    }],
  };
}

const publicFirstPage = createPublicOpportunityCache<OpportunityIntelligenceResponse>(24);

async function searchInterestTopics(userId: string, query: OpportunityQuery) {
  if (query.text.trim() && (query.page === undefined || query.page === 1)) {
    await recordSearchAndUpdateInterest(userId, query.text, "opportunities");
  }
  return getTopInterestTopicSlugs(userId);
}

export async function discoverOpportunities(query: OpportunityQuery): Promise<OpportunityIntelligenceResponse> {
  if (!process.env.DATABASE_URL) return fixtureResponse(query);

  const currentUser = await getCurrentUser();
  if (!currentUser && query.page === 1 && !query.id && !query.text && !query.includeStale) {
    return publicFirstPage(JSON.stringify(query), () => loadOpportunities(query, null));
  }
  return loadOpportunities(query, currentUser);
}

function opportunityFilters(query: OpportunityQuery, hidden: string[], now: Date) {
  const where: Prisma.OpportunityWhereInput = {
    ...visibleOpportunityWhere(now, query.includeStale),
    ...(query.id ? { id: query.id } : {}),
  };
  if (query.types.length) where.type = { in: query.types.map((type) => typeToDb[type]) };
  if (query.countryCodes.length) where.countryCode = { in: query.countryCodes };
  if (query.funder) where.organization = { name: { contains: query.funder, mode: "insensitive" } };
  if (query.sourceRecordId) where.sourceRecordId = { contains: query.sourceRecordId, mode: "insensitive" };
  if (query.eligibilityCountry) where.eligibleCountryCodes = { has: query.eligibilityCountry };
  if (hidden.length) where.id = { notIn: hidden };
  if (query.topicSlugs.length) {
    where.topics = { some: { topic: { slug: { in: query.topicSlugs } } } };
  }
  if (query.methodSlugs.length) {
    where.methods = { some: { method: { slug: { in: query.methodSlugs } } } };
  }
  if (query.careerStage) {
    // Opportunities that publish no career-stage limit stay visible to everyone.
    where.AND = [{
      OR: [
        { eligibleCareerStages: { isEmpty: true } },
        { eligibleCareerStages: { hasSome: careerStageFilterSlugs(query.careerStage) } },
      ],
    }];
  }
  if (query.deadlineWithinDays) {
    where.deadline = {
      gte: now,
      lte: new Date(now.getTime() + query.deadlineWithinDays * 86_400_000),
    };
  }

  if(query.audience==='md-phd') {
    where.AND=[...(Array.isArray(where.AND)?where.AND:where.AND?[where.AND]:[]),mdPhdAudienceWhere()];
  }

  const extraFilters: Prisma.OpportunityWhereInput[] = [];
  if (query.region) {
    const region = opportunityRegions[query.region];
    extraFilters.push({ OR: [
      { countryCode: { in: [...region.countries] } },
      { countryCode: null, provenance: { some: { metadata: { path: ["fundingRegion"], equals: region.label } } } },
    ] });
  }
  if (query.role) extraFilters.push({ OR: positionRoles[query.role].terms.map(term => ({title:{contains:term,mode:"insensitive"}})) });
  if (extraFilters.length) where.AND = [...(Array.isArray(where.AND) ? where.AND : []), ...extraFilters];

  return where;
}

// Build once per filter selection, separate from paginated results and search history.
const publicKeywords = createPublicOpportunityCache<KeywordIndex>(12);
export async function opportunityKeywords(query: OpportunityQuery): Promise<KeywordIndex> {
  const { text: _text, id: _id, ...rest } = query;
  const scope = { ...rest, text: "", includeStale: false, page: 1 };
  if (!process.env.DATABASE_URL) return buildKeywordIndex(fixtureResponse(scope).results.map(row => row.title));
  const user = await getCurrentUser();
  const hidden = user ? await suppressedFeedbackIds(user.id, "opportunity") : [];
  const load = async () => {
    const rows = await getDb().opportunity.findMany({
      where: opportunityFilters(scope, hidden, new Date()), select: { title: true },
    });
    return buildKeywordIndex(rows.map(row => row.title));
  };
  return hidden.length ? load() : publicKeywords(JSON.stringify(scope), load);
}

async function loadOpportunities(query: OpportunityQuery, currentUser: CurrentUser | null): Promise<OpportunityIntelligenceResponse> {
  const db = getDb();
  const profileLookup = currentUser ? currentProfileContext(currentUser.id) : Promise.resolve(null);
  const hiddenLookup = currentUser && query.page !== undefined && !query.id
    ? suppressedFeedbackIds(currentUser.id, "opportunity")
    : Promise.resolve([]);

  const [profile, hidden, interestTopicSlugs] = await Promise.all([
    profileLookup,
    hiddenLookup,
    currentUser ? searchInterestTopics(currentUser.id, query) : Promise.resolve([]),
  ]);

  const now = new Date();
  const where = opportunityFilters(query, hidden, now);

  // Every search term must appear somewhere in the listing, so a search over
  // thousands of listings returns the matching ones rather than the latest few.
  const terms = searchTerms(query.text);
  // PostgreSQL word boundaries prevent AI from matching "training" and "airway".
  const textFilters = await Promise.all(terms.map(async (term): Promise<Prisma.OpportunityWhereInput> => {
    if (term === "ai" || term === "md") {
      const phrase = term === "ai" ? "artificial intelligence" : "doctor of medicine";
      const pattern = "\\m" + term + "\\M";
      const ids = await db.$queryRaw<{ id: string }[]>`SELECT id FROM "Opportunity" WHERE title ~* ${pattern}`;
      return { OR: [
        { id: { in: ids.map(row => row.id) } },
        { title: { contains: phrase, mode: "insensitive" } },
        { topics: { some: { topic: { name: { contains: phrase, mode: "insensitive" } } } } },
      ] };
    }
    return {
    OR: [
      { title: { contains: term, mode: "insensitive" as const } },
      { description: { contains: term, mode: "insensitive" as const } },
      { city: { contains: term, mode: "insensitive" as const } },
      { organization: { name: { contains: term, mode: "insensitive" as const } } },
      { topics: { some: { topic: { name: { contains: term, mode: "insensitive" as const } } } } },
    ],
    };
  }));
  if (textFilters.length) {
    where.AND = [...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []), ...textFilters];
  }

  const publishedOrder: Prisma.OpportunityOrderByWithRelationInput[] = [
    { publishedAt: { sort: "desc", nulls: "last" } }, { firstSeenAt: "desc" }, { id: "asc" },
  ];
  const orderBy: Prisma.OpportunityOrderByWithRelationInput[] = query.sort === "deadline"
    ? [{ deadline: { sort: "asc", nulls: "last" } }, ...publishedOrder]
    : publishedOrder;
  const findRows = (take: number, skip?: number) => db.opportunity.findMany({
    where,
    take,
    skip,
    orderBy,
    include: {
      organization: true,
      _count: { select: { savedBy: true } },
      ...(currentUser ? { savedBy: { where: { userId: currentUser.id }, select: { userId: true }, take: 1 } } : {}),
      provenance: { orderBy: { observedAt: 'desc' }, take: 1, select: { metadata: true } },
      topics: { include: { topic: true }, orderBy: { weight: "desc" } },
      methods: { include: { method: true } },
    },
  });
  const requestedPage = query.page;
  const countRows = db.opportunity.count({ where });
  const [rows, totalMatching] = requestedPage !== undefined && requestedPage > 1
    ? await countRows.then(async total => {
      const { page, pageSize } = opportunityPagination(total, requestedPage, query.limit);
      return [await findRows(pageSize, (page - 1) * pageSize), total] as const;
    })
    : await Promise.all([
      findRows(requestedPage === 1 ? query.limit : Math.min(150, Math.max(50, query.limit * 8))),
      countRows,
    ]);
  const pagination = requestedPage !== undefined
    ? opportunityPagination(totalMatching, requestedPage, query.limit)
    : undefined;

  const requestedTopics = query.topicSlugs.length
    ? query.topicSlugs
    : Array.from(new Set([...(profile?.topicSlugs ?? []), ...interestTopicSlugs]));
  const requestedMethods = query.methodSlugs.length ? query.methodSlugs : profile?.methodSlugs ?? [];
  const behaviorMatchedTopics = new Set(interestTopicSlugs);
  const tokens = tokenize(query.text);

  const scored = rows.map((opportunity): OpportunityResult => {
    const topicSlugs = opportunity.topics.map(({ topic }) => topic.slug);
    const methodSlugs = opportunity.methods.map(({ method }) => method.slug);
    const searchable = normalize([
      opportunity.title,
      opportunity.description ?? "",
      opportunity.organization.name,
      opportunity.city ?? "",
      opportunity.countryCode ?? "",
      ...opportunity.topics.map(({ topic }) => topic.name),
      ...opportunity.methods.map(({ method }) => method.name),
    ].join(" "));

    const matchedTokens = tokens.filter((token) => searchable.includes(token));
    const textScore = tokens.length ? matchedTokens.length / tokens.length : 0.5;
    const topicScore = overlap(requestedTopics, topicSlugs);
    const methodScore = overlap(requestedMethods, methodSlugs);
    const relevanceScore = round(textScore * 0.30 + topicScore * 0.45 + methodScore * 0.25);
    const relevance: OpportunityResult["relevance"] = relevanceScore >= 0.72
      ? "strong"
      : relevanceScore >= 0.48
        ? "relevant"
        : "exploratory";

    const reasons: string[] = [];
    const matchedTopicNames = opportunity.topics
      .filter(({ topic }) => requestedTopics.includes(topic.slug))
      .map(({ topic }) => topic.name);
    const matchedMethodNames = opportunity.methods
      .filter(({ method }) => requestedMethods.includes(method.slug))
      .map(({ method }) => method.name);

    if (matchedTopicNames.length) reasons.push(`Research topic alignment: ${matchedTopicNames.slice(0, 3).join(", ")}`);
    if (matchedMethodNames.length) reasons.push(`Method alignment: ${matchedMethodNames.slice(0, 3).join(", ")}`);
    if (matchedTokens.length) reasons.push(`Search intent terms: ${matchedTokens.slice(0, 4).join(", ")}`);
    const behaviorMatchedNames = opportunity.topics
      .filter(({ topic }) => behaviorMatchedTopics.has(topic.slug) && !matchedTopicNames.includes(topic.name))
      .map(({ topic }) => topic.name);
    if (behaviorMatchedNames.length) reasons.push(`Based on your recent searches: ${behaviorMatchedNames.slice(0, 3).join(", ")}`);
    if (!reasons.length) reasons.push("Opportunity is within the current structured filters but has limited scientific-profile evidence.");

    const eligibility = evaluateEligibility(
      opportunity.eligibleCareerStages,
      opportunity.eligibleCountryCodes,
      profile,
    );

    const metadata = opportunity.provenance[0]?.metadata;
    const { publishedEligibility, competition, swiss } = publishedFacts(opportunity.sourceUrl, metadata, opportunity.eligibleCountryCodes);
    const grantMetadata = swiss ? { ...(metadata && typeof metadata === "object" ? metadata : {}), awardMax: 375000, awardCurrency: "CHF" } : metadata;
    const closed = Boolean(opportunity.deadline && opportunity.deadline < now);
    const grant = opportunity.type === "GRANT" ? grantDetails({
      sourceName: opportunity.sourceName, sourceRecordId: opportunity.sourceRecordId,
      sourceUrl: opportunity.sourceUrl, organization: opportunity.organization.name,
      description: opportunity.description, eligibleCountryCodes: opportunity.eligibleCountryCodes,
      metadata: grantMetadata,
    }) : undefined;
    return {
      id: opportunity.id,
      views: opportunity.viewCount,
      saves: opportunity._count.savedBy,
      saved: currentUser ? Boolean(opportunity.savedBy?.length) : false,
      publishedEligibility,
      competition,
      closed,
      ...(grant ? { grant: { ...grant, status: closed ? "Closed" : grant.status } } : {}),
      type: typeFromDb[opportunity.type],
      title: opportunity.title,
      description: opportunity.description ?? undefined,
      organization: opportunity.organization.name,
      organizationWebsite: opportunity.organization.website,
      organizationLogoUrl: publicInstitutionLogo(opportunity.organization),
      location: [opportunity.city, opportunity.countryCode].filter(Boolean).join(" · ") || "Location not published",
      countryCode: opportunity.countryCode ?? undefined,
      deadline: opportunity.deadline?.toISOString(),
      deadlinePrecision: deadlinePrecisionFromDb[opportunity.deadlinePrecision],
      sourceUrl: opportunity.sourceUrl,
      applicationUrl: opportunity.applicationUrl ?? undefined,
      source: {
        type: sourceTypeFromDb[opportunity.sourceType],
        name: opportunity.sourceName,
        recordId: opportunity.sourceRecordId,
      },
      lastVerifiedAt: (opportunity.lastVerifiedAt ?? opportunity.lastSeenAt).toISOString(),
      freshness: freshness(opportunity.lastVerifiedAt, opportunity.lastSeenAt),
      relevance,
      relevanceScore,
      eligibility: eligibility.status,
      reasons: reasons.slice(0, 4),
      eligibilityReasons: eligibility.reasons,
      gaps: eligibility.gaps,
      researchInterests: opportunity.topics.map(({ topic }) => topic.name),
      methods: opportunity.methods.map(({ method }) => method.name),
    };
  });

  if (!pagination) scored.sort((a, b) => {
    if (a.relevanceScore !== b.relevanceScore) return b.relevanceScore - a.relevanceScore;
    if (a.freshness !== b.freshness) {
      const order = { fresh: 0, aging: 1, stale: 2 } as const;
      return order[a.freshness] - order[b.freshness];
    }
    return (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999");
  });

  return {
    query,
    results: scored.slice(0, query.limit),
    totalConsidered: rows.length,
    totalMatching,
    cappedAt: query.limit,
    ...(pagination ? { pagination } : {}),
    personalized: Boolean(profile) || interestTopicSlugs.length > 0,
    profileContext: profile,
  };
}
