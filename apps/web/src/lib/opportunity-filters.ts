export const asiaOpportunityCountries = ["SG", "JP", "KR", "CN", "TW", "HK"] as const;
export const featuredCountries = ["US", "CA", "GB", "CH", "NL", "BE", "DE", "FR", "AT", "DK", "SE", "IT", "FI", ...asiaOpportunityCountries] as const;

const excludedAsianScanCountries = new Set("AF AM AZ BH BD BT BN KH GE IN ID IR IQ IL JO KZ KW KG LA LB MO MY MV MN MM NP KP OM PK PS PH QA RU SA LK SY TJ TH TL TR TM AE UZ VN YE".split(" "));

export function opportunityScanIncludes(country?: string | null) {
  return !country || !excludedAsianScanCountries.has(country.toUpperCase());
}

export const opportunityRegions = {
  EUROPE: { label: "Europe", countries: "AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO SM RS SK SI ES SE CH TR UA GB VA".split(" ") },
  ASIA: { label: "Asia", countries: asiaOpportunityCountries },
  US_CA: { label: "US & Canada", countries: ["US", "CA"] },
} as const;

export function opportunityRegion(value: string | null) {
  return value && Object.hasOwn(opportunityRegions, value) ? value as keyof typeof opportunityRegions : undefined;
}

export const subjectGroups = [
  { label: "Biological sciences", subjects: [
    ["biochemistry", "Biochemistry"],
    ["biophysics", "Biophysics"],
    ["biotechnology", "Biotechnology"],
    ["genomics", "Genomics"],
    ["immunology", "Immunology"],
    ["microbiology", "Microbiology and bacteriology"],
    ["molecular-cell-biology", "Molecular and cell biology"],
    ["neuroscience", "Neuroscience"],
    ["parasitology", "Parasitology"],
    ["stem-cells", "Stem cells & regenerative medicine"],
    ["virology", "Virology"],
  ] },
  { label: "Health sciences", subjects: [
    ["oncology", "Cancer & oncology"],
    ["cancer-immunotherapy", "Cancer immunotherapy"],
    ["cardiovascular-medicine", "Cardiovascular medicine"],
    ["clinical-trials", "Clinical trials"],
    ["dentistry", "Dentistry & oral health"],
    ["dermatology", "Dermatology"],
    ["endocrinology-diabetes", "Endocrinology and diabetes"],
    ["forensic-medicine", "Forensic medicine & pathology"],
    ["gastroenterology", "Gastroenterology & hepatology"],
    ["haematology", "Haematology"],
    ["infectious-diseases", "Infectious diseases"],
    ["mental-health", "Mental health"],
    ["musculoskeletal", "Musculoskeletal medicine"],
    ["renal-medicine", "Nephrology"],
    ["ophthalmology", "Ophthalmology"],
    ["pathology", "Pathology"],
    ["pediatrics", "Pediatrics"],
    ["pharmacology", "Pharmacology"],
    ["rare-diseases", "Rare diseases"],
    ["reproductive-health", "Reproductive health"],
    ["respiratory-medicine", "Respiratory medicine"],
    ["surgery", "Surgery"],
    ["toxicology", "Toxicology"],
    ["translational-research", "Translational research"],
  ] },
  { label: "Biomedical engineering & technology", subjects: [
    ["biomarkers", "Biomarkers"],
    ["biomedical-engineering", "Biomedical engineering"],
    ["medical-imaging", "Medical imaging"],
  ] },
  { label: "Computational sciences", subjects: [
    ["machine-learning", "AI & machine learning"],
    ["bioinformatics", "Bioinformatics"],
    ["biostatistics", "Biostatistics"],
    ["computational-oncology", "Computational oncology"],
    ["health-informatics", "Health informatics"],
  ] },
  { label: "Population health & care", subjects: [
    ["allied-health", "Allied health"],
    ["epidemiology", "Epidemiology"],
    ["health-services-research", "Health services research"],
    ["nursing", "Nursing"],
    ["public-health", "Public health"],
    ["rehabilitation", "Rehabilitation"],
  ] },
] as const;

export const opportunitySubjects: ReadonlyArray<readonly [string, string]> = subjectGroups.flatMap(
  ({ subjects }): ReadonlyArray<readonly [string, string]> => subjects,
);

export const positionRoles = {
  "tenure-track": { label: "Tenure-track", terms: ["tenure-track", "tenure track"] },
  "group-leader": { label: "Group leader", terms: ["group leader", "head of research group", "research group head", "lab head"] },
  "assistant-professor": { label: "Assistant professor", terms: ["assistant professor", "maître de conférences"] },
  "associate-professor": { label: "Associate professor", terms: ["associate professor", "professeur associé"] },
  "full-professor": { label: "Full professor", terms: ["full professor", "professor of", "professorship", "professeur des universités"] },
  "research-assistant": { label: "Research assistant", terms: ["research assistant", "assistant de recherche", "research technician"] },
  "research-associate": { label: "Research associate", terms: ["research associate", "research officer", "wissenschaftlicher mitarbeiter"] },
  "senior-scientist": { label: "Senior scientist", terms: ["senior scientist", "senior research scientist", "staff scientist", "principal scientist"] },
  "senior-postdoc": { label: "Senior postdoc", terms: ["senior postdoc", "senior postdoctoral", "senior research fellow"] },
  "postdoc-fellow": { label: "Postdoctoral fellow", terms: ["postdoctoral fellow", "post-doctoral fellow", "postdoc fellow"] },
} as const;

export function positionRole(value: string | null) {
  return value && Object.hasOwn(positionRoles, value) ? value as keyof typeof positionRoles : undefined;
}

export function positionRoleLabel(title: string) {
  const text = title.toLowerCase();
  return Object.values(positionRoles).find(role =>
    role.terms.some(term => new RegExp("(^|[^\\p{L}])" + term + "($|[^\\p{L}])", "u").test(text))
  )?.label;
}

export function deadlineClosingSoon(deadline?: string | null, precision?: string, now = Date.now()) {
  if (!deadline || !["exact", "date-only"].includes(precision ?? "")) return false;
  const gap = Date.parse(deadline) - now;
  return gap >= 0 && gap <= 7 * 86_400_000;
}
