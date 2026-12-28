const topicArtwork = {
  oncology: "oncology",
  "cancer-immunotherapy": "oncology",
  "computational-oncology": "oncology",
  "cardiovascular-medicine": "cardiovascular",
  neuroscience: "neuroscience",
  "mental-health": "neuroscience",
  immunology: "immunology",
  "infectious-diseases": "microbiology",
  microbiology: "microbiology",
  parasitology: "microbiology",
  "endocrinology-diabetes": "molecular",
  biochemistry: "molecular",
  biotechnology: "molecular",
  "forensic-medicine": "clinical",
  toxicology: "molecular",
  virology: "microbiology",
  pathology: "clinical",
  "stem-cells": "molecular",
  biophysics: "molecular",
  "respiratory-medicine": "clinical",
  "renal-medicine": "clinical",
  haematology: "clinical",
  gastroenterology: "clinical",
  biostatistics: "data",
  surgery: "clinical",
  dermatology: "clinical",
  ophthalmology: "clinical",
  dentistry: "clinical",
  musculoskeletal: "clinical",
  "translational-research": "clinical",
  "molecular-cell-biology": "molecular",
  biomarkers: "molecular",
  pharmacology: "molecular",
  genomics: "genomics",
  epidemiology: "population",
  "public-health": "population",
  "health-services-research": "population",
  "medical-imaging": "imaging",
  bioinformatics: "data",
  "health-informatics": "data",
  "biomedical-engineering": "engineering",
  "clinical-trials": "clinical",
  "rare-diseases": "clinical",
  nursing: "clinical",
  pediatrics: "clinical",
  "allied-health": "clinical",
  "reproductive-health": "clinical",
  rehabilitation: "clinical",
} as const;

const methodArtwork = {
  "clinical-trial-design": "clinical",
  "machine-learning": "data",
  biostatistics: "data",
  "genome-sequencing": "genomics",
  "spatial-transcriptomics": "genomics",
  "medical-image-analysis": "imaging",
  "single-cell-analysis": "molecular",
  "health-economic-evaluation": "population",
} as const;

export type PositionArtwork = typeof topicArtwork[keyof typeof topicArtwork] | "general";

const namedFields: readonly (readonly [PositionArtwork, RegExp])[] = [
  ["oncology", /\b(oncolog\w*|cancer\w*|tumou?rs?|leuk[ae]emia|lymphoma|melanoma|carcinoma|sarcoma|krebs)\b/i],
  ["cardiovascular", /\b(cardiolog\w*|cardiovascular|cardiac|heart failure|electrophysiology|vascular medicine|hypertension|kardiolog\w*)\b/i],
  ["neuroscience", /\b(neuroscien\w*|neurolog\w*|neurobiolog\w*|psychiatr\w*|mental health|dementia|alzheimer|parkinson|brain research)\b/i],
  ["immunology", /\b(immunolog\w*|immune system|autoimmun\w*|antibod\w*|allergy|allergolog\w*)\b/i],
  ["microbiology", /\b(infectious disease\w*|microbiolog\w*|virolog\w*|bacteriolog\w*|parasitolog\w*|microbiom\w*|antimicrobial\w*|mycolog\w*)\b/i],
  ["imaging", /\b(imaging|radiolog\w*|neuroimaging|radiograph\w*|mri|sonograph\w*|tomograph\w*)\b/i],
  ["genomics", /\b(genom\w*|transcriptom\w*|epigenet\w*|genetics|g[eé]n[eé]ti\w*)\b/i],
  ["data", /\b(biostatistic\w*|bioinformatic\w*|health informatic\w*|data scien\w*|statistical scientist|computational biology|machine learning|artificial intelligence|AI)\b/i],
  ["population", /\b(epidemiolog\w*|public health|population health|global health|health policy|health economics|sant[eé] publique)\b/i],
  ["engineering", /\b(biomedical engineer\w*|bioengineer\w*|medical devic\w*|biomechanic\w*|prosthe\w*|medical robotic\w*)\b/i],
  ["molecular", /\b(cell biolog\w*|molecular\w*|biochem\w*|endocrin\w*|diabet\w*|metabol\w*|proteom\w*|pharmacolog\w*|drug discover\w*)\b/i],
  ["clinical", /\b(clinical|clinicien\w*|klinisch\w*|patient care|nurs\w*|pediatr\w*|paediatr\w*|physiotherap\w*|hospital pharmacist|ophthalmolog\w*|optometr\w*|nephrolog\w*|urolog\w*|pulmonolog\w*|respiratory medicine|gastroenterolog\w*|dermatolog\w*|orthop[ae]ed\w*|dentistry|otolaryngolog\w*|obstetric\w*|gyn[ae]ecolog\w*|rheumatolog\w*|palliative care|intensive care|occupational therap\w*|lab(?:oratory)?|research technician|histotechnolog\w*)\b/i],
];

function artworkForSlugs(slugs: readonly string[], lookup: Readonly<Record<string, PositionArtwork>>) {
  return [...new Set(slugs.filter(slug => Object.hasOwn(lookup, slug)).map(slug => lookup[slug]))];
}

export function positionIllustration(
  title: string,
  topics: readonly string[] = [],
  methods: readonly string[] = [],
): PositionArtwork {
  const text = title.normalize("NFKC");
  const explicit = namedFields.find(([, pattern]) => pattern.test(text))?.[0];
  if (explicit && explicit !== "clinical") return explicit;

  const fromTopics = artworkForSlugs(topics, topicArtwork);
  const specialty = fromTopics.filter(artwork => artwork !== "clinical");
  if (specialty.length === 1) return specialty[0];
  if (specialty.length > 1) return explicit ?? "general";

  const fromMethods = artworkForSlugs(methods, methodArtwork);
  if (fromMethods.length === 1) return fromMethods[0];
  return explicit ?? fromTopics[0] ?? "general";
}
