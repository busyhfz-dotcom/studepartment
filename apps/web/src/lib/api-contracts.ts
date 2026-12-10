export type ApiSuccess<T> = {
  success: true;
  data: T;
};

export type ApiError = {
  success: false;
  error: {
    code: string;
    message: string;
  };
};

export type DiscoveryAvailability = "open" | "selective" | "quiet" | "closed";
export type DiscoveryRetrievalMode = "structured-lexical" | "hybrid";

export type ResearcherDiscoveryQuery = {
  text: string;
  topicSlugs: string[];
  methodSlugs: string[];
  countryCodes: string[];
  careerStages: string[];
  availability: DiscoveryAvailability[];
  limit: number;
};

export type DiscoveryScoreBreakdown = {
  text: number;
  topics: number;
  methods: number;
  geography: number;
  availability: number;
  trust: number;
  semantic?: number;
};

export type ResearcherDiscoveryResult = {
  id: string;
  fullName: string;
  headline: string;
  institution: string;
  location: string;
  careerStage: string;
  researchInterests: string[];
  methods: string[];
  alignment: "strong" | "relevant" | "complementary";
  reasons: string[];
  availability: DiscoveryAvailability;
  confidence: "high" | "medium" | "low";
  verifiedSignals: string[];
  score: number;
  scoreBreakdown: DiscoveryScoreBreakdown;
  /** Only present for a signed-in viewer: their own relationship to this researcher. */
  viewerRelation?: ResearcherViewerRelation;
};

export type ResearcherViewerRelation =
  | { kind: "self" }
  | { kind: "connected"; conversationId: string }
  | { kind: "pending"; direction: "sent" | "received" };

export type ResearcherDiscoveryResponse = {
  query: ResearcherDiscoveryQuery;
  results: ResearcherDiscoveryResult[];
  totalConsidered: number;
  cappedAt: number;
  retrievalMode?: DiscoveryRetrievalMode;
};

export type InstitutionalEntityType = "laboratory" | "institution";
export type InstitutionalOrganizationType =
  | "university"
  | "hospital"
  | "laboratory"
  | "research-institute"
  | "company"
  | "foundation";

export type InstitutionalDiscoveryQuery = {
  entityType: InstitutionalEntityType;
  text: string;
  topicSlugs: string[];
  methodSlugs: string[];
  countryCodes: string[];
  organizationTypes: InstitutionalOrganizationType[];
  limit: number;
};

export type InstitutionalDiscoveryScoreBreakdown = {
  text: number;
  topics: number;
  methods: number;
  geography: number;
  activity: number;
  trust: number;
  semantic?: number;
};

export type InstitutionalDiscoveryResult = {
  id: string;
  entityType: InstitutionalEntityType;
  name: string;
  organizationName?: string;
  organizationType: InstitutionalOrganizationType;
  description: string;
  location: string;
  countryCode: string;
  website?: string | null;
  logoUrl?: string | null;
  verified: boolean;
  activeResearcherCount: number;
  labCount: number;
  researchInterests: string[];
  methods: string[];
  confidence: "high" | "medium" | "low";
  reasons: string[];
  score: number;
  scoreBreakdown: InstitutionalDiscoveryScoreBreakdown;
};

export type InstitutionalDiscoveryResponse = {
  query: InstitutionalDiscoveryQuery;
  results: InstitutionalDiscoveryResult[];
  totalConsidered: number;
  cappedAt: number;
  retrievalMode: DiscoveryRetrievalMode;
};

export type CollaborationGoalValue =
  | "research-collaboration"
  | "mentorship"
  | "student-supervision"
  | "clinical-project"
  | "grant-partnership"
  | "position-opportunities";

export type ProfileCompleteness = {
  percent: number;
  completed: number;
  total: number;
  dimensions: Array<{
    key: string;
    label: string;
    complete: boolean;
  }>;
  note: "Guidance only — not a reputation or researcher ranking score.";
};

export type OrganizationOption = {
  id: string;
  name: string;
  type: string;
  countryCode: string | null;
  verified: boolean;
};

export type AccountKindValue = "individual" | "institution";
export type IndividualProfileRole = "student" | "researcher" | "professor";

export type ProfileTimelineEntry = {
  title: string;
  organization?: string | null;
  period?: string | null;
  description?: string | null;
  url?: string | null;
};

export type ProfileProjectEntry = {
  title: string;
  role?: string | null;
  status?: string | null;
  description?: string | null;
  url?: string | null;
};

export type ProfileRecognitionEntry = {
  title: string;
  issuer?: string | null;
  year?: string | null;
  description?: string | null;
  url?: string | null;
};

export type ProfileLanguageEntry = {
  name: string;
  proficiency?: string | null;
};

export type ProfileLinks = {
  website?: string | null;
  cv?: string | null;
  linkedin?: string | null;
  researchGate?: string | null;
  googleScholar?: string | null;
  github?: string | null;
};

export type CareerPreferences = {
  targetRoles?: string[];
  targetCountries?: string[];
  opportunityTypes?: string[];
  remotePreference?: string | null;
  relocation?: string | null;
};

export type IndividualProfileDetails = {
  unlistedInstitution?: string | null;
  degreeProgram?: string | null;
  graduationYear?: string | null;
  thesisTopic?: string | null;
  supervisorName?: string | null;
  academicTitle?: string | null;
  department?: string | null;
  currentProject?: string | null;
  yearsExperience?: string | null;
  labName?: string | null;
  supervisionStatus?: string | null;
  skills?: string[];
  orcidKeywords?: string[];
  languages?: ProfileLanguageEntry[];
  experience?: ProfileTimelineEntry[];
  education?: ProfileTimelineEntry[];
  projects?: ProfileProjectEntry[];
  awards?: ProfileRecognitionEntry[];
  grants?: ProfileRecognitionEntry[];
  memberships?: string[];
  teaching?: string[];
  peerReview?: string[];
  links?: ProfileLinks;
  careerPreferences?: CareerPreferences;
};

export type OrganizationProfileDetails = {
  primaryFocus?: string | null;
  services?: string | null;
  facilities?: string | null;
  accreditations?: string | null;
  capacity?: string | null;
  fundingAreas?: string | null;
  departments?: string | null;
  researchPrograms?: string | null;
  notableProjects?: string | null;
  partnerships?: string | null;
  careers?: string | null;
  researcherServices?: string | null;
  dataResources?: string | null;
  ethicsGovernance?: string | null;
};

export type OrganizationProfileResponse = {
  id: string;
  name: string;
  type: InstitutionalOrganizationType;
  countryCode?: string | null;
  website?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  contactEmail?: string | null;
  sizeLabel?: string | null;
  profileDetails?: OrganizationProfileDetails;
  verified: boolean;
  claimedAt?: string | null;
  activeOpportunityCount: number;
  affiliatedResearcherCount: number;
};

export type OrganizationCreateInput = {
  name: string;
  type: InstitutionalOrganizationType;
  countryCode?: string | null;
  website?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  contactEmail?: string | null;
  sizeLabel?: string | null;
  profileDetails?: OrganizationProfileDetails;
};

export type OrganizationUpdateInput = {
  name?: string;
  type?: InstitutionalOrganizationType;
  countryCode?: string | null;
  website?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  contactEmail?: string | null;
  sizeLabel?: string | null;
  profileDetails?: OrganizationProfileDetails;
};

export type ProfileResponse = {
  id: string;
  fullName: string;
  headline: string;
  imageUrl?: string | null;
  institution: string;
  organizationId?: string | null;
  careerStage: string;
  availability: DiscoveryAvailability;
  researchInterests: string[];
  methods: string[];
  collaborationGoals: string[];
  verification: Array<{ label: string; verified: boolean }>;
  bio?: string | null;
  city?: string | null;
  countryCode?: string | null;
  location?: string;
  orcid?: string | null;
  profilePublic?: boolean;
  topicSlugs?: string[];
  methodSlugs?: string[];
  accountRole: IndividualProfileRole;
  profileDetails?: IndividualProfileDetails;
  completeness?: ProfileCompleteness;
};

export type ProfileUpdateInput = {
  fullName?: string;
  headline?: string | null;
  imageUrl?: string | null;
  bio?: string | null;
  city?: string | null;
  countryCode?: string | null;
  careerStage?: string | null;
  organizationId?: string | null;
  orcid?: string | null;
  profilePublic?: boolean;
  availability?: ProfileResponse["availability"];
  collaborationGoals?: CollaborationGoalValue[];
  topicSlugs?: string[];
  methodSlugs?: string[];
  accountRole?: IndividualProfileRole;
  profileDetails?: IndividualProfileDetails;
};

export type OpportunityTypeValue =
  | "masters-scholarship"
  | "phd-scholarship"
  | "md-scholarship"
  | "phd"
  | "postdoc"
  | "fellowship"
  | "grant"
  | "collaboration"
  | "research-assistantship";

export type OpportunityFreshness = "fresh" | "aging" | "stale";
export type OpportunityDeadlinePrecision = "exact" | "date-only" | "month-only" | "rolling" | "unknown";
export type OpportunitySourceTypeValue =
  | "institutional-careers"
  | "funder"
  | "lab-website"
  | "research-network"
  | "manual"
  | "import";

export type OpportunityQuery = {
  audience?: 'md-phd';
  region?: keyof typeof import("./opportunity-filters").opportunityRegions;
  role?: keyof typeof import("./opportunity-filters").positionRoles;
  id?: string;
  text: string;
  types: OpportunityTypeValue[];
  topicSlugs: string[];
  methodSlugs: string[];
  countryCodes: string[];
  deadlineWithinDays: number | null;
  includeStale: boolean;
  limit: number;
  page?: number;
  sort?: OpportunitySort;
  funder?: string;
  sourceRecordId?: string;
  eligibilityCountry?: string;
  /** Keep opportunities open to this career stage (or with no published stage limit). */
  careerStage?: OpportunityCareerStage;
};

export type OpportunitySort = "newest" | "deadline";

export type OpportunityPagination = {
  page: number;
  pageSize: number;
  totalPages: number;
};

/** Career stages aligned with the EU R1–R4 researcher profiles. */
export type OpportunityCareerStage = "student" | "phd" | "postdoc" | "early-career-researcher" | "faculty";

export type OpportunityResult = {
  views?: number;
  saves?: number;
  saved?: boolean;
  closed?: boolean;
  publishedEligibility?: string;
  competition?: { label: string; rate: number; basis: string; url: string };
  grant?: {
    status: 'Open' | 'Upcoming' | 'Check source' | 'Closed';
    agency: string;
    region: string;
    regionContext: string;
    awardMin?: string;
    awardMax?: string;
    currency?: string;
    awardBasis?: "indicative";
    awardSource?: string;
    awardNote?: string;
  };
  id: string;
  type: OpportunityTypeValue;
  title: string;
  description?: string;
  organization: string;
  organizationWebsite?: string | null;
  organizationLogoUrl?: string | null;
  location: string;
  countryCode?: string;
  deadline?: string;
  deadlinePrecision: OpportunityDeadlinePrecision;
  sourceUrl: string;
  applicationUrl?: string;
  source: {
    type: OpportunitySourceTypeValue;
    name: string;
    recordId: string;
  };
  lastVerifiedAt: string;
  freshness: OpportunityFreshness;
  relevance: "strong" | "relevant" | "exploratory";
  relevanceScore: number;
  eligibility: "likely" | "review" | "unlikely";
  reasons: string[];
  eligibilityReasons: string[];
  gaps: string[];
  researchInterests: string[];
  methods: string[];
};

export type OpportunityIntelligenceResponse = {
  query: OpportunityQuery;
  results: OpportunityResult[];
  totalConsidered: number;
  /** Listings matching the filters, before the result limit. */
  totalMatching: number;
  cappedAt: number;
  pagination?: OpportunityPagination;
  personalized: boolean;
  profileContext: {
    careerStage?: string;
    countryCode?: string;
    topicSlugs: string[];
    methodSlugs: string[];
  } | null;
};

export type IntroductionPurpose =
  | "research-discussion"
  | "collaboration"
  | "mentorship"
  | "position-inquiry"
  | "grant-partnership"
  | "clinical-project";

export type ScientificIntroductionPreview = {
  sender: {
    id: string;
    fullName: string;
    headline: string;
    institution: string;
    verified: boolean;
  };
  receiver: {
    id: string;
    fullName: string;
    headline: string;
    institution: string;
    availability: DiscoveryAvailability;
  };
  purpose: IntroductionPurpose;
  relevance: "strong" | "relevant" | "weak";
  reasons: string[];
  requestAllowed: boolean;
  blockReason?: string;
  guardrails: string[];
};

export type CreateIntroductionInput = {
  receiverId: string;
  purpose: IntroductionPurpose;
  context: string;
  attachmentIds?: string[];
};

export type IntroductionRequestStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "withdrawn"
  | "expired"
  | "archived";

export type IntroductionRequestRecord = {
  id: string;
  direction: "incoming" | "outgoing";
  status: IntroductionRequestStatus;
  purpose: IntroductionPurpose;
  context: string;
  attachments?: Array<{ id: string; name: string; url: string }>;
  createdAt: string;
  expiresAt?: string;
  respondedAt?: string;
  counterpart: {
    id: string;
    fullName: string;
    headline: string;
    institution: string;
    verified: boolean;
  };
};

export type IntroductionListResponse = {
  box: "inbox" | "outbox";
  requests: IntroductionRequestRecord[];
};

export type IntroductionAction = "accept" | "decline" | "withdraw";

export type IntroductionPolicyResponse = {
  allowIntroductions: boolean;
  requireVerifiedSender: boolean;
  allowedPurposes: IntroductionPurpose[];
  cooldownDays: number;
  maxInboundPerDay: number;
};


export type PublicationEvidenceLevelValue =
  | "manual-asserted"
  | "orcid-asserted"
  | "pubmed-corroborated";

export type PublicationRecord = {
  id: string;
  title: string;
  journal?: string;
  publicationDate?: string;
  publicationType?: string;
  doi?: string;
  pmid?: string;
  pmcid?: string;
  sourceUrl?: string;
  authorNames: string[];
  evidenceLevel: PublicationEvidenceLevelValue;
  evidenceSources: Array<"ORCID" | "PubMed" | "Manual">;
  lastObservedAt: string;
};

export type PublicationListResponse = {
  publications: PublicationRecord[];
  total: number;
  orcid?: string;
  orcidVerified: boolean;
};

export type PublicationSyncResult = {
  orcid: string;
  observedAt: string;
  orcidWorksSeen: number;
  publicationsCreated: number;
  publicationsUpdated: number;
  relationshipsCreated: number;
  pubmedCorroborated: number;
  orcidOnly: number;
  staleRelationships: number;
  warnings: string[];
};


export type ScientificGraphNodeType =
  | "researcher"
  | "publication"
  | "topic"
  | "method"
  | "laboratory"
  | "institution"
  | "opportunity";

export type ScientificGraphEdgeType =
  | "affiliated-with"
  | "researches"
  | "uses-method"
  | "authored"
  | "member-of"
  | "part-of"
  | "offers"
  | "focuses-on"
  | "uses-method-in-opportunity";

export type ScientificGraphEvidence = {
  level: "verified" | "corroborated" | "source-backed" | "asserted";
  source: string;
  detail?: string;
};

export type ScientificGraphNode = {
  id: string;
  entityId: string;
  type: ScientificGraphNodeType;
  label: string;
  subtitle?: string;
  href?: string;
  evidence: ScientificGraphEvidence;
  metadata: Record<string, string | number | boolean | null>;
};

export type ScientificGraphEdge = {
  id: string;
  source: string;
  target: string;
  type: ScientificGraphEdgeType;
  label: string;
  evidence: ScientificGraphEvidence;
};

export type ScientificGraphNeighborhoodResponse = {
  researcherId: string;
  generatedAt: string;
  nodes: ScientificGraphNode[];
  edges: ScientificGraphEdge[];
  counts: Record<ScientificGraphNodeType, number>;
  truncated: boolean;
  limits: {
    nodes: number;
    edges: number;
    publications: number;
    opportunities: number;
  };
};


export type SavedOpportunityRecord = {
  id: string;
  opportunityId: string;
  deadlineAlert: boolean;
  alertLeadDays: number;
  notes?: string;
  applicationStage: "saved" | "preparing" | "applied" | "interview" | "decision" | "closed";
  savedAt: string;
  opportunity: {
    title: string;
    type: OpportunityTypeValue;
    organization: string;
    sourceUrl: string;
    applicationUrl?: string;
    deadline?: string;
    deadlinePrecision: OpportunityDeadlinePrecision;
    freshness: OpportunityFreshness;
    status: "active" | "closed" | "expired" | "stale";
  };
};

export type SavedOpportunityListResponse = {
  saved: SavedOpportunityRecord[];
  total: number;
  dueSoon: number;
};

export type SaveOpportunityInput = {
  opportunityId: string;
  deadlineAlert?: boolean;
  alertLeadDays?: number;
  notes?: string | null;
};


export type ResearchAssistantTarget = {
  type: "institution" | "researcher" | "opportunity";
  id: string;
};

export type ResearchAssistantRequest = {
  question: string;
  allowExternalAI?: boolean;
  target?: ResearchAssistantTarget;
};

export type ResearchAssistantCitation = {
  id: string;
  type: "identity" | "researcher" | "institution" | "laboratory" | "opportunity" | "publication";
  label: string;
  detail: string;
  href?: string;
  opportunityId?: string;
  evidence: "verified" | "corroborated" | "source-backed" | "asserted";
};

export type ResearchAssistantResponse = {
  mode?: "ai-analysis" | "evidence-review";
  answer: string;
  citations: ResearchAssistantCitation[];
  referencedCitationIds: string[];
  model: string;
  generatedAt: string;
  target?: ResearchAssistantTarget;
  limitations: string[];
};

export type InstitutionFitSnapshot = {
  organizationId: string;
  organizationName: string;
  sharedTopics: string[];
  sharedMethods: string[];
  matchingOpportunityCount: number;
  reasons: string[];
  gaps: string[];
};


export type FeedbackEntityTypeValue = "researcher" | "laboratory" | "institution" | "opportunity";
export type FeedbackSignalValue =
  | "relevant"
  | "not-relevant"
  | "already-know"
  | "wrong-career-stage"
  | "wrong-field"
  | "not-available";

export type FeedbackInput = {
  entityType: FeedbackEntityTypeValue;
  entityId: string;
  signal: FeedbackSignalValue;
};

export type FeedbackRecord = FeedbackInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

export type FeedbackListResponse = {
  feedback: FeedbackRecord[];
};

export type DigestFrequencyValue = "weekly" | "off";

export type NotificationPreferencesResponse = {
  emailVerified?: boolean;
  verificationAvailable?: boolean;
  digestFrequency: DigestFrequencyValue;
  lastDigestSentAt: string | null;
  deliveryAvailable?: boolean;
};

export type NotificationPreferencesUpdateInput = {
  digestFrequency: DigestFrequencyValue;
};

export type AccountActivitySummary = {
  feedbackSubmitted: number;
  opportunitiesSaved: number;
  introductionsSent: number;
  assistantQueries: number;
  profileUpdates: number;
  since?: string;
};
