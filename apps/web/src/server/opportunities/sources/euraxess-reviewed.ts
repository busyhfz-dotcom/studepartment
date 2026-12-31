import type { OpportunityIngestionRecord } from "../ingestion";
import { methodSlugsFor, topicSlugsFor } from "./classify";

// Public, individually reviewed EURAXESS records. Never mirror full advert text.
// Their numeric IDs also identify the live records when indexing resumes.
const notices = [
  {
    "id": "484706",
    "title": "PhD position in lipid peroxidation and immune dysfunction in sepsis",
    "type": "PHD",
    "employer": "University of Groningen",
    "employerType": "UNIVERSITY",
    "countryCode": "NL",
    "publishedAt": "2026-12-03",
    "deadline": "2027-01-11T23:00:00Z"
  },
  {
    "id": "484707",
    "title": "PhD position in immunometabolism and immune dysfunction in sepsis",
    "type": "PHD",
    "employer": "University of Groningen",
    "employerType": "UNIVERSITY",
    "countryCode": "NL",
    "publishedAt": "2026-12-03",
    "deadline": "2027-01-11T23:00:00Z"
  },
  {
    "id": "488422",
    "title": "PhD Candidate – Ribosome Dynamics and Cell Fate (Silva Lab)",
    "type": "PHD",
    "employer": "University Medical Center Utrecht",
    "employerType": "HOSPITAL",
    "countryCode": "NL",
    "publishedAt": "2026-12-18",
    "deadline": "2027-01-07T22:59:00Z"
  },
  {
    "id": "488765",
    "title": "PhD candidate 'single cell and spatial transcriptomics in virology'",
    "type": "PHD",
    "employer": "Radboud University Medical Center",
    "employerType": "HOSPITAL",
    "countryCode": "NL",
    "publishedAt": "2026-12-19",
    "deadline": "2027-01-23T23:00:00Z"
  },
  {
    "id": "485086",
    "title": "Computational PhD student for predictive biomarker development in breast cancer",
    "type": "PHD",
    "employer": "University of Amsterdam",
    "employerType": "UNIVERSITY",
    "countryCode": "NL",
    "publishedAt": "2026-12-04",
    "deadline": "2027-01-05T22:59:00Z"
  },
  {
    "id": "484317",
    "title": "PhD position in oxidative stress and mitochondrial failure in sepsis",
    "type": "PHD",
    "employer": "University Medical Center Groningen",
    "employerType": "HOSPITAL",
    "countryCode": "NL",
    "publishedAt": "2026-12-02",
    "deadline": "2027-01-12T23:00:00Z"
  },
  {
    "id": "484314",
    "title": "PhD position in PET/CT imaging of infection and inflammation in ICU patients",
    "type": "PHD",
    "employer": "University Medical Center Groningen",
    "employerType": "HOSPITAL",
    "countryCode": "NL",
    "publishedAt": "2026-12-02",
    "deadline": "2027-01-12T23:00:00Z"
  },
  {
    "id": "487351",
    "title": "PhD Student (f/m/d) in Drug Development / Molecular Oncology",
    "type": "PHD",
    "employer": "Universität Würzburg",
    "employerType": "UNIVERSITY",
    "countryCode": "DE",
    "publishedAt": "2026-12-14",
    "deadline": "2027-01-31T23:59:00+01:00"
  },
  {
    "id": "485311",
    "title": "Doctoral position at the Goethe University Frankfurt as part of the ProofReading Doctoral Network",
    "type": "PHD",
    "employer": "Goethe University Frankfurt",
    "employerType": "UNIVERSITY",
    "countryCode": "DE",
    "publishedAt": "2026-12-04",
    "deadline": "2027-02-28T23:59:00+01:00"
  },
  {
    "id": "485325",
    "title": "Doctoral position at Bruker Daltonics as part of the ProofReading Doctoral Network",
    "type": "PHD",
    "employer": "Bruker Daltonics GmbH & Co. KG",
    "employerType": "COMPANY",
    "countryCode": "DE",
    "publishedAt": "2026-12-04",
    "deadline": "2027-02-28T23:59:00+01:00"
  },
  {
    "id": "485322",
    "title": "Doctoral position at the University of Milan as part of the ProofReading Doctoral Network",
    "type": "PHD",
    "employer": "University of Milan",
    "employerType": "UNIVERSITY",
    "countryCode": "IT",
    "publishedAt": "2026-12-04",
    "deadline": "2027-02-28T23:59:00+01:00"
  },
  {
    "id": "487036",
    "title": "Fully Funded PhD Positions – International Max Planck Research School (IMPRS) “From Molecules to Organisms”",
    "type": "PHD",
    "employer": "Max Planck Society / University of Tuebingen",
    "employerType": "RESEARCH_INSTITUTE",
    "countryCode": "DE",
    "publishedAt": "2026-12-11",
    "deadline": "2027-01-18T23:59:00+01:00"
  },
  {
    "id": "485308",
    "title": "Doctoral position at the Philipps-Universität Marburg as part of the ProofReading Doctoral Network",
    "type": "PHD",
    "employer": "Philipps-Universität Marburg",
    "employerType": "UNIVERSITY",
    "countryCode": "DE",
    "publishedAt": "2026-12-04",
    "deadline": "2027-02-28T23:59:00+01:00"
  },
  {
    "id": "484888",
    "title": "PhD Position in Bioscience Engineering: Chemistry and Bioprocess Technology",
    "type": "PHD",
    "employer": "Bio Base Europe Pilot Plant",
    "employerType": "RESEARCH_INSTITUTE",
    "countryCode": "BE",
    "publishedAt": "2026-12-03",
    "deadline": "2027-01-08T00:00:00+01:00"
  },
  {
    "id": "485244",
    "title": "Research assistance activities in the field of structural, functional, and computational biochemistry",
    "type": "RESEARCH_ASSISTANTSHIP",
    "employer": "Sapienza University of Rome",
    "employerType": "UNIVERSITY",
    "countryCode": "IT",
    "publishedAt": "2026-12-04",
    "deadline": "2027-01-04T23:59:00Z"
  },
  {
    "id": "488917",
    "title": "Doctoral fellow - Department of Translational Physiology, Infectiology and Public Health",
    "type": "PHD",
    "employer": "Ghent University",
    "employerType": "UNIVERSITY",
    "countryCode": "BE",
    "publishedAt": "2026-12-19",
    "deadline": "2027-06-01T21:59:00Z"
  },
  {
    "id": "486702",
    "title": "Postdoc position at Center for Neuroplasticity and Pain (CNAP)",
    "type": "POSTDOC",
    "employer": "Aalborg University",
    "employerType": "UNIVERSITY",
    "countryCode": "DK",
    "publishedAt": "2026-12-11",
    "deadline": "2027-01-11T22:59:00Z"
  },
  {
    "id": "487306",
    "title": "Molecular Cell Physiologist — Ion Channels & Electrophysiology",
    "type": "POSTDOC",
    "employer": "Synaptica",
    "employerType": "COMPANY",
    "countryCode": "NL",
    "publishedAt": "2026-12-14",
    "deadline": "2027-01-22T17:00:00+01:00"
  },
  {
    "id": "487762",
    "title": "Unravelling intracellular lipid trafficking in Alzheimer’s disease astrocytes.",
    "type": "PHD",
    "employer": "Amsterdam UMC",
    "employerType": "HOSPITAL",
    "countryCode": "NL",
    "publishedAt": "2026-12-16",
    "deadline": "2027-01-08T22:59:00Z"
  },
  {
    "id": "490571",
    "title": "Data scientist | Novel data & AI tools to accelerate the clinical development of novel therapies for rare diseases",
    "type": "RESEARCH_ASSISTANTSHIP",
    "employer": "Radboud University Medical Center",
    "employerType": "HOSPITAL",
    "countryCode": "NL",
    "publishedAt": "2026-12-29",
    "deadline": "2027-01-09T23:00:00Z"
  },
  {
    "id": "490189",
    "title": "Postdoctoral Position in Computational Oncogenomics",
    "type": "POSTDOC",
    "employer": "Istituto Italiano di Tecnologia",
    "employerType": "RESEARCH_INSTITUTE",
    "countryCode": "IT",
    "publishedAt": "2026-12-24",
    "deadline": "2027-01-15T00:00:00Z"
  },
  {
    "id": "488916",
    "title": "Permanent full-time scientific position - Care biomed - Field: genome editing – experimental models",
    "type": "RESEARCH_ASSISTANTSHIP",
    "employer": "University of Liège",
    "employerType": "UNIVERSITY",
    "countryCode": "BE",
    "publishedAt": "2026-12-19",
    "deadline": "2027-01-15T22:59:00Z"
  },
  {
    "id": "489476",
    "title": "Scientific Staff Member for Study Coordination - Clinical Trial (30648)",
    "type": "RESEARCH_ASSISTANTSHIP",
    "employer": "Ghent University",
    "employerType": "UNIVERSITY",
    "countryCode": "BE",
    "publishedAt": "2026-12-22",
    "deadline": "2027-01-04T22:59:00Z"
  },
  {
    "id": "487099",
    "title": "Impact of New Plasma Biomarkers on the Diagnosis and Prognosis of Neurodegenerative Diseases",
    "type": "RESEARCH_ASSISTANTSHIP",
    "employer": "Università degli Studi di Perugia",
    "employerType": "UNIVERSITY",
    "countryCode": "IT",
    "publishedAt": "2026-12-12",
    "deadline": "2027-01-11T23:59:00Z"
  },
  {
    "id": "489291",
    "title": "Postdoctoral Fellowship in Pancreatic Islet Physiology and Pathophysiology at UCLouvain, Brussels, Belgium",
    "type": "POSTDOC",
    "employer": "UCLouvain",
    "employerType": "UNIVERSITY",
    "countryCode": "BE",
    "publishedAt": "2026-12-21",
    "deadline": "2027-02-28T12:00:00+01:00"
  },
  {
    "id": "486071",
    "title": "Post-doctoral researcher neuroimmunology and gut-brain axis research",
    "type": "POSTDOC",
    "employer": "University of Antwerp",
    "employerType": "UNIVERSITY",
    "countryCode": "BE",
    "publishedAt": "2026-12-09",
    "deadline": "2027-01-11T22:59:00Z"
  },
  {
    "id": "483996",
    "title": "PhD Position on Defining Clinical Scenarios and Workflows for Trustworthy Healthcare Digital Twins supported by AI-agents",
    "type": "PHD",
    "employer": "KU Leuven",
    "employerType": "UNIVERSITY",
    "countryCode": "BE",
    "publishedAt": "2026-12-01",
    "deadline": "2027-01-08T23:59:00Z"
  },
  {
    "id": "488533",
    "title": "Doctoral candidate in non-invasive nuclear imaging of immune cell dynamics",
    "type": "PHD",
    "employer": "Vrije Universiteit Brussel",
    "employerType": "UNIVERSITY",
    "countryCode": "BE",
    "publishedAt": "2026-12-18",
    "deadline": "2027-02-15T22:59:00Z"
  },
  {
    "id": "487687",
    "title": "Postdoctoral Researcher in 3D Bioengineering, Tumour Models and Radiobiology",
    "type": "POSTDOC",
    "employer": "BioTis Inserm U1026",
    "employerType": "RESEARCH_INSTITUTE",
    "countryCode": "FR",
    "publishedAt": "2026-12-15",
    "deadline": "2027-02-01T23:00:00+01:00"
  },
  {
    "id": "484768",
    "title": "Postdoctoral position (M/F) - Molecular modelling of histidine phosphorylation in erythroid transcription factors",
    "type": "POSTDOC",
    "employer": "CNRS",
    "employerType": "RESEARCH_INSTITUTE",
    "countryCode": "FR",
    "publishedAt": "2026-12-03",
    "deadline": "2027-03-03T00:00:00Z"
  },
  {
    "id": "484478",
    "title": "Research engineer – Simultaneous smFRET and AFM force spectroscopy on membrane proteins",
    "type": "RESEARCH_ASSISTANTSHIP",
    "employer": "CNRS INSERM",
    "employerType": "RESEARCH_INSTITUTE",
    "countryCode": "FR",
    "publishedAt": "2026-12-02",
    "deadline": "2027-01-31T12:00:00+01:00"
  },
  {
    "id": "485989",
    "title": "Postdoctoral scholarship in neural-immune interactions",
    "type": "POSTDOC",
    "employer": "Uppsala University",
    "employerType": "UNIVERSITY",
    "countryCode": "SE",
    "publishedAt": "2026-12-08",
    "deadline": "2027-01-31T00:00:00+01:00"
  }
] as const;

export function reviewedJobs(now: Date): OpportunityIngestionRecord[] {
  return notices.flatMap(({ id, employer, employerType, ...job }) => {
    if (Date.parse(job.deadline) < now.getTime() || Date.parse(job.publishedAt) > now.getTime()) return [];
    const sourceUrl = "https://euraxess.ec.europa.eu/jobs/" + id;
    return [{
      ...job, sourceRecordId: id, sourceUrl, applicationUrl: sourceUrl,
      organization: {name: employer, type: employerType, countryCode: job.countryCode},
      topicSlugs: topicSlugsFor(job.title), methodSlugs: methodSlugsFor(job.title),
      metadata: {sourceVerification: "editorial", sourceReviewedOn: "2026-12-30"},
    }];
  });
}
